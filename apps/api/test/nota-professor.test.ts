// Nota lançada pelo professor, em banco isolado "fc_nota". Dados 100% fictícios.
import { before, after, describe, it } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import pg from "pg";

const ADMIN = process.env.PG_ADMIN_URL || "postgres://financity_dev:dev-local-only@127.0.0.1:54329/postgres";
process.env.DATABASE_URL = ADMIN.replace(/\/postgres$/, "/fc_nota");
process.env.GATEWAY_SECRET = "segredo-de-teste-do-gateway-com-mais-de-32-caracteres";
delete process.env.REQUIRE_SIGNATURE;
process.env.ANSWER_FLOOD_MAX = "1000";

const { signRequest } = await import("@financity/gateway-sign");
const { app } = await import("../src/app.js");
const { migrate } = await import("../src/migrate.js");
const { seedContent } = await import("../src/lib/seed-content.js");
const { seedCulminancia } = await import("../src/lib/seed-culminancia.js");
const { SERIE_7 } = await import("../src/content/serie7.js");
const { seedSerie } = await import("../src/lib/serie.js");
const { createStudents } = await import("../src/lib/students.js");
const { closePool, one, q, setSetting } = await import("../src/lib/db.js");
const SECRET = process.env.GATEWAY_SECRET!;

let n = 0;
async function call(method: string, path: string, opts: { body?: unknown; cookie?: string } = {}) {
  const body = opts.body === undefined ? "" : JSON.stringify(opts.body);
  const headers: Record<string, string> = { ...signRequest({ secret: SECRET, method, pathAndQuery: path, ip: `10.41.${Math.floor(++n / 250)}.${n % 250}`, body }) };
  if (body) headers["content-type"] = "application/json";
  if (opts.cookie) headers.cookie = opts.cookie;
  const res = await app.request(path, { method, headers, body: body || undefined });
  const text = await res.text();
  let json: any = null; try { json = JSON.parse(text); } catch { /* não é JSON */ }
  return { status: res.status, json, text, headers: res.headers };
}
const login = async (username: string, password: string) => ((await call("POST", "/api/auth/login", { body: { username, password } })).headers.get("set-cookie") || "").split(";")[0];

/** Responde a questão atual: certa (pontuação máxima) ou errada (zero). */
async function responder(cookie: string, assessmentId: number, certo: boolean) {
  const st = (await call("GET", `/api/game/${assessmentId}/state`, { cookie })).json;
  const qq = st.question;
  const opts = await q<{ id: number; points: number; is_correct: boolean; seq: number | null }>("SELECT id,points,is_correct,seq FROM options WHERE question_id=$1", [qq.id]);
  const body: Record<string, unknown> = { questionId: qq.id };
  if (qq.kind === "choice") body.optionId = opts.find((o) => (certo ? o.points === 30 : o.points === 0))!.id;
  if (qq.kind === "multi") body.optionIds = opts.filter((o) => o.is_correct === certo).map((o) => o.id);
  if (qq.kind === "order") { const ids = [...opts].sort((a, b) => a.seq! - b.seq!).map((o) => o.id); body.order = certo ? ids : ids.reverse(); }
  const r = await call("POST", `/api/game/${assessmentId}/answer`, { cookie, body });
  assert.equal(r.status, 200, r.text);
}

describe("nota lançada pelo professor", () => {
  let prof: string, outro: string;
  const alunos: Record<string, { id: number; username: string; cookie: string }> = {};
  const temas = async (grade: number) => (await q<{ id: number }>("SELECT id FROM assessments WHERE grade=$1 AND status='available' ORDER BY sort", [grade])).map((x) => x.id);
  const relatorio = async (id: number, cookie = prof) => call("GET", `/api/admin/students/${id}/full-report`, { cookie });

  before(async () => {
    const c = new pg.Client(ADMIN); await c.connect();
    await c.query("DROP DATABASE IF EXISTS fc_nota WITH (FORCE)"); await c.query("CREATE DATABASE fc_nota"); await c.end();
    await migrate(); await seedContent(); await seedCulminancia(8); await seedSerie(SERIE_7);
    const hash = await bcrypt.hash("Senha-Forte-1!", 4);
    const t = await one<{ id: number }>("INSERT INTO teachers(username,name,password_hash) VALUES('prof.r','Prof R',$1) RETURNING id", [hash]);
    await q("INSERT INTO teachers(username,name,password_hash) VALUES('prof.o','Prof O',$1)", [hash]);
    const r = await createStudents([
      { name: "Completo Sete", className: "7 ano", pin: "483921" }, { name: "Parcial Oito", className: "8 ano", pin: "594032" }, { name: "Nada Sete", className: "7 ano", pin: "605143" },
    ], t!.id);
    const pins = ["483921", "594032", "605143"];
    for (const [i, chave] of ["completo", "parcial", "nada"].entries()) alunos[chave] = { id: r.created[i].id, username: r.created[i].username, cookie: await login(r.created[i].username, pins[i]) };
    prof = await login("prof.r", "Senha-Forte-1!"); outro = await login("prof.o", "Senha-Forte-1!");
  });
  after(async () => { await closePool(); });

  const nota = (id: number, method = "GET", body?: unknown, cookie = prof) => call(method, `/api/admin/students/${id}/teacher-grade`, { cookie, body });
  const linha = async (id: number) => (await call("GET", "/api/admin/ranking?scope=real&serie=8", { cookie: prof })).json.rows.find((r: any) => r.id === id);

  it("só o professor da turma lança; valores inválidos são recusados", async () => {
    const id = alunos.parcial.id;
    assert.equal((await nota(id, "POST", { pct: 60 }, outro)).status, 404);
    assert.ok([401, 403].includes((await nota(id, "POST", { pct: 60 }, alunos.parcial.cookie)).status));
    for (const pct of [-1, 101, 60.5, "60"]) assert.equal((await nota(id, "POST", { pct })).status, 400);
  });

  it("60% aparece identificado, sem criar tentativa, resposta, pontos ou colocação", async () => {
    const id = alunos.parcial.id;
    const contar = async () => (await one<{ a: number; b: number }>("SELECT (SELECT COUNT(*)::int FROM attempts) a,(SELECT COUNT(*)::int FROM answers) b"))!;
    const antes = await contar();
    const r = await nota(id, "POST", { pct: 60, note: "avaliação em sala" });
    assert.equal(r.status, 200, r.text);
    const n = (await temas(8)).length;
    assert.equal(r.json.themes, n);
    assert.deepEqual(await contar(), antes);
    const l = await linha(id);
    assert.deepEqual([l.position, l.points, l.concluded, l.pct, l.teacherPct], [null, 0, 0, null, 60]);
    assert.ok(l.themes.every((t: any) => t.teacherPct === 60 && t.status === null));
    const rel = (await relatorio(id)).json;
    assert.deepEqual([rel.totals.grade, rel.totals.teacher, rel.totals.answered, rel.totals.points, rel.totals.complete], [6, true, 0, 0, false]);
    assert.ok(rel.quadrants.every((x: any) => x.teacherGrade.pct === 60 && x.questions.every((p: any) => p.result === "sem_resposta" && !p.answer.length)));
  });

  it("relançar substitui, tema concluído pelo aluno tem prioridade, desfazer guarda o histórico", async () => {
    const id = alunos.parcial.id;
    await nota(id, "POST", { pct: 70 });
    assert.equal((await linha(id)).teacherPct, 70);
    const [primeiro] = await temas(8);
    await call("GET", `/api/game/${primeiro}/state`, { cookie: alunos.parcial.cookie });
    await call("POST", `/api/game/${primeiro}/start`, { cookie: alunos.parcial.cookie });
    for (let i = 0; i < 20; i++) {
      const st = (await call("GET", `/api/game/${primeiro}/state`, { cookie: alunos.parcial.cookie })).json;
      if (!st.question) break;
      await responder(alunos.parcial.cookie, primeiro, true);
    }
    const l = await linha(id);
    assert.equal(l.concluded, 1);
    assert.equal(l.themes[0].teacherPct, null);
    const rel = (await relatorio(id)).json;
    assert.equal(rel.quadrants[0].teacherGrade, null);
    assert.equal(rel.quadrants[1].teacherGrade.pct, 70);
    assert.equal((await nota(id, "DELETE")).status, 200);
    assert.equal((await linha(id)).teacherPct, null);
    assert.equal((await relatorio(id)).json.totals.teacher, false);
    assert.equal((await nota(id, "DELETE")).status, 404);
    assert.ok((await q("SELECT 1 FROM teacher_grades WHERE student_id=$1", [id])).length > 0);
  });
});
