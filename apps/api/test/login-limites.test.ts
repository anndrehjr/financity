// Limite de tentativas de login, aparelho conhecido, desbloqueio pelo professor e troca de senha.
// Requer o PostgreSQL de desenvolvimento (npm run pg:dev). Banco isolado "fc_limites".
import { before, after, describe, it } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import pg from "pg";

const ADMIN = process.env.PG_ADMIN_URL || "postgres://financity_dev:dev-local-only@127.0.0.1:54329/postgres";
process.env.DATABASE_URL = ADMIN.replace(/\/postgres$/, "/fc_limites");
process.env.GATEWAY_SECRET = "segredo-de-teste-do-gateway-com-mais-de-32-caracteres";
delete process.env.REQUIRE_SIGNATURE;

const { signRequest } = await import("@financity/gateway-sign");
const { app } = await import("../src/app.js");
const { migrate } = await import("../src/migrate.js");
const { seedContent } = await import("../src/lib/seed-content.js");
const { closePool, q } = await import("../src/lib/db.js");

let n = 0; const base = Date.now();
async function call(method: string, path: string, opts: { body?: unknown; cookie?: string; ip?: string } = {}) {
  const body = opts.body === undefined ? "" : JSON.stringify(opts.body);
  const headers: Record<string, string> = { ...signRequest({ secret: process.env.GATEWAY_SECRET!, method, pathAndQuery: path, ip: opts.ip ?? "10.0.0.1", body, ts: base + (n++ - 300) }) };
  if (body) headers["content-type"] = "application/json";
  if (opts.cookie) headers.cookie = opts.cookie;
  const res = await app.request(path, { method, headers, body: body || undefined });
  const text = await res.text();
  let json: any = null; try { json = JSON.parse(text); } catch { /* não é JSON */ }
  return { status: res.status, json, cookies: res.headers.getSetCookie().map((x) => x.split(";")[0]) };
}
const login = (password: string, ip: string, cookie?: string, username = "aluno.alvo") => call("POST", "/api/auth/login", { body: { username, password }, ip, cookie });
const PIN = "483921", ERRADO = "111222", SENHA = "Senha-Forte-1!";

describe("limites de login", () => {
  let prof = "", id = 0;
  before(async () => {
    const c = new pg.Client(ADMIN); await c.connect();
    await c.query("DROP DATABASE IF EXISTS fc_limites WITH (FORCE)"); await c.query("CREATE DATABASE fc_limites"); await c.end();
    await migrate(); await seedContent();
    await q("INSERT INTO teachers(username,name,password_hash) VALUES('prof','prof',$1)", [await bcrypt.hash(SENHA, 4)]);
    prof = (await login(SENHA, "10.5.5.5", undefined, "prof")).cookies.find((x) => x.startsWith("fc_session="))!;
    const r = await call("POST", "/api/admin/students", { cookie: prof, body: { rows: [{ name: "Aluno Alvo", className: "8º A", pin: PIN }] } });
    id = r.json.created[0].id;
  });
  after(async () => { await closePool(); });

  it("40 tentativas simultâneas: só 5 chegam a conferir o PIN", async () => {
    await q("DELETE FROM login_attempts");
    const rs = await Promise.all(Array.from({ length: 40 }, () => login(ERRADO, "10.0.0.2")));
    assert.equal(rs.filter((r) => r.status === 401).length, 5);
    assert.equal(rs.filter((r) => r.status === 429).length, 35);
  });
  it("simultâneas de IPs diferentes contra a mesma conta: no máximo 10", async () => {
    await q("DELETE FROM login_attempts");
    const rs = await Promise.all(Array.from({ length: 40 }, (_, i) => login(ERRADO, `10.2.0.${i}`)));
    assert.equal(rs.filter((r) => r.status === 401).length, 10);
  });
  it("colega errando não bloqueia o aluno no aparelho dele", async () => {
    await q("DELETE FROM login_attempts");
    const ok = await login(PIN, "10.0.0.3");
    assert.equal(ok.status, 200);
    const dev = ok.cookies.find((x) => x.startsWith("fc_dev_"))!;
    for (let i = 0; i < 12; i++) await login(ERRADO, i < 6 ? "10.0.0.3" : "10.0.0.4");
    assert.equal((await login(PIN, "10.0.0.6")).status, 429, "aparelho desconhecido continua bloqueado");
    assert.equal((await login(PIN, "10.0.0.3", dev)).status, 200, "aparelho conhecido entra, mesmo no IP da escola");
  });
  it("cookie de aparelho forjado não escapa do bloqueio", async () => {
    const nome = (await login(PIN, "10.0.0.6")).status; assert.equal(nome, 429);
    const { createHash } = await import("node:crypto");
    const falso = `fc_dev_${createHash("sha256").update("aluno.alvo").digest("hex").slice(0, 16)}=${"a".repeat(24)}.${"b".repeat(64)}`;
    assert.equal((await login(PIN, "10.0.0.6", falso)).status, 429);
  });
  it("aparelho conhecido também tem limite de 5", async () => {
    await q("DELETE FROM login_attempts");
    const dev = (await login(PIN, "10.0.0.7")).cookies.find((x) => x.startsWith("fc_dev_"))!;
    const rs = await Promise.all(Array.from({ length: 20 }, () => login(ERRADO, "10.0.0.7", dev)));
    assert.equal(rs.filter((r) => r.status === 401).length, 5);
  });
  it("professor desbloqueia o aluno", async () => {
    await q("DELETE FROM login_attempts");
    for (let i = 0; i < 6; i++) await login(ERRADO, "10.0.0.8");
    assert.equal((await login(PIN, "10.0.0.8")).status, 429);
    assert.equal((await call("PATCH", `/api/admin/students/${id}`, { body: { action: "unlock" } })).status, 401, "sem sessão não desbloqueia");
    assert.equal((await call("PATCH", `/api/admin/students/${id}`, { cookie: prof, body: { action: "unlock" } })).status, 200);
    assert.equal((await login(PIN, "10.0.0.8")).status, 200);
  });
  it("acertos não consomem o limite do IP da escola", async () => {
    await q("DELETE FROM login_attempts");
    for (let i = 0; i < 5; i++) assert.equal((await login(PIN, "10.0.0.9")).status, 200);
    const r = await q<{ fails: number }>("SELECT fails FROM login_attempts WHERE key='ip:10.0.0.9'");
    assert.equal(r[0].fails, 0);
  });
  it("trocar a senha do professor encerra as outras sessões e mantém a atual", async () => {
    await q("DELETE FROM login_attempts");
    const outra = (await login(SENHA, "10.0.1.1", undefined, "prof")).cookies.find((x) => x.startsWith("fc_session="))!;
    assert.equal((await call("GET", "/api/admin/classes", { cookie: outra })).status, 200);
    assert.equal((await call("PUT", "/api/admin/settings", { cookie: prof, body: { currentPassword: SENHA, newPassword: "Outra-Senha-9!" } })).status, 200);
    assert.equal((await call("GET", "/api/admin/classes", { cookie: outra })).status, 401);
    assert.equal((await call("GET", "/api/admin/classes", { cookie: prof })).status, 200);
  });
});
