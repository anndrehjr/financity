import crypto from "crypto";
import bcrypt from "bcryptjs";
import type { Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { config } from "../config.js";
import { one, q, type Q } from "./db.js";
import { presenceEnd, presenceEndStudent, presenceStart } from "./presence.js";

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export type Env = { Variables: { clientIp: string } };
export type C = Context<Env>;

const COOKIE = "fc_session";
const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

export const pinFingerprint = (pin: string) => crypto.createHmac("sha256", config.pinSecret).update("pin:" + pin).digest("hex");
export const hashPin = (pin: string) => bcrypt.hash(pin, 10);
export const isValidPin = (pin: unknown): pin is string => typeof pin === "string" && /^\d{6}$/.test(pin);
export const isStrongPassword = (p: string) => p.length >= 12 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p) && /[^A-Za-z0-9]/.test(p);

export type SessionUser = { role: "student" | "teacher"; id: number; name: string };

/**
 * Limite de tentativas de login, em janelas de 15 min:
 *  - aparelho já conhecido daquela conta: 5 por aparelho+usuário (não é afetado por erros feitos em outros aparelhos);
 *  - demais: 5 por IP+usuário, 10 por usuário (só contas existentes) e 80 por IP (uma escola inteira sai pelo mesmo IP).
 * A tentativa é contada ANTES de conferir a senha, numa única instrução atômica: pedidos simultâneos não furam o limite.
 * Um acerto devolve o que foi contado.
 */
const WINDOW = 15 * 60_000;
const IP_MAX = 80;
async function takeAttempt(key: string, max: number): Promise<boolean> {
  const r = await one<{ fails: number }>(
    `INSERT INTO login_attempts AS a(key,fails,window_start,locked_until) VALUES($1,1,$2::bigint,0)
     ON CONFLICT(key) DO UPDATE SET
       fails = CASE WHEN a.locked_until > $2::bigint THEN a.fails + 1
                    WHEN a.locked_until > 0 OR $2::bigint - a.window_start > $4::bigint THEN 1 ELSE a.fails + 1 END,
       window_start = CASE WHEN a.locked_until > $2::bigint THEN a.window_start
                    WHEN a.locked_until > 0 OR $2::bigint - a.window_start > $4::bigint THEN $2::bigint ELSE a.window_start END,
       locked_until = CASE WHEN a.locked_until > $2::bigint THEN a.locked_until
                    WHEN a.locked_until > 0 OR $2::bigint - a.window_start > $4::bigint THEN 0
                    WHEN a.fails + 1 >= $3::int THEN $2::bigint + $4::bigint ELSE 0 END
     RETURNING fails`, [key, Date.now(), max, WINDOW]);
  return r!.fails <= max;
}

/** Cookie "aparelho conhecido": vale só para a conta que entrou nele e deixa de valer quando o PIN/senha muda. */
const deviceCookie = (uname: string) => "fc_dev_" + sha(uname).slice(0, 16);
const deviceMac = (id: string, uname: string, credentialHash: string) =>
  crypto.createHmac("sha256", config.pinSecret).update(`device:${id}:${uname}:${credentialHash}`).digest("hex");
function knownDevice(c: C, uname: string, credentialHash: string | null): string | null {
  const [id, mac] = (getCookie(c, deviceCookie(uname)) || "").split(".");
  if (!credentialHash || !id || !mac || !/^[a-f0-9]{24}$/.test(id) || !/^[a-f0-9]{64}$/.test(mac)) return null;
  return crypto.timingSafeEqual(Buffer.from(mac, "hex"), Buffer.from(deviceMac(id, uname, credentialHash), "hex")) ? id : null;
}

/** Zera os bloqueios de login de uma conta (botão "Desbloquear" do professor). */
export async function clearLoginLocks(username: string) {
  await q("DELETE FROM login_attempts WHERE key = 'n:' || $1 OR ((key LIKE 'u:%' OR key LIKE 'd:%') AND split_part(key,'|',2) = $1)", [username]);
}

export const clientIp = (c: C): string => c.get("clientIp") || "local";

const INVALID_HASH = "$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinv";

export async function login(c: C, username: string, secretValue: string): Promise<SessionUser> {
  const ip = clientIp(c);
  const uname = String(username || "").trim().toLowerCase().slice(0, 80);
  const tooMany = () => new HttpError(429, "Muitas tentativas. Aguarde alguns minutos e tente de novo.");
  const invalid = () => new HttpError(401, "Usuário ou senha inválidos.");

  const t = await one<{ id: number; name: string; password_hash: string }>("SELECT id,name,password_hash FROM teachers WHERE username=$1", [uname]);
  const s = t ? undefined : await one<{ id: number; full_name: string; pin_hash: string; active: number }>("SELECT id,full_name,pin_hash,active FROM students WHERE username=$1", [uname]);
  const credentialHash = t?.password_hash ?? s?.pin_hash ?? null;
  const device = knownDevice(c, uname, credentialHash);
  const k1 = device ? `d:${device}|${uname}` : `u:${ip}|${uname}`, k2 = `ip:${ip}`, k3 = `n:${uname}`;
  if (!(await takeAttempt(k1, 5))) throw tooMany();
  if (!device) {
    if (!(await takeAttempt(k2, IP_MAX))) throw tooMany();
    if (credentialHash !== null && !(await takeAttempt(k3, 10))) throw tooMany();
  }
  if (!uname || typeof secretValue !== "string" || !secretValue || secretValue.length > 200) throw invalid();

  let user: SessionUser | null = null;
  if (t) {
    if (await bcrypt.compare(secretValue, t.password_hash)) user = { role: "teacher", id: t.id, name: t.name };
  } else {
    // sempre compara um hash para não revelar se o usuário existe pelo tempo de resposta
    const ok = await bcrypt.compare(secretValue, s?.pin_hash && s.pin_hash.startsWith("$2") ? s.pin_hash : INVALID_HASH);
    if (s && ok && isValidPin(secretValue)) {
      if (!s.active) throw new HttpError(403, "Este usuário está desativado. Fale com o professor.");
      user = { role: "student", id: s.id, name: s.full_name };
    }
  }
  if (!user) throw invalid();
  await q("DELETE FROM login_attempts WHERE key IN ($1,$2)", [k1, device ? k1 : k3]); // acerto em aparelho conhecido não desfaz o bloqueio da conta nos outros aparelhos
  if (!device) await q("UPDATE login_attempts SET fails = GREATEST(fails - 1, 0), locked_until = CASE WHEN fails - 1 < $2::int THEN 0 ELSE locked_until END WHERE key = $1", [k2, IP_MAX]);

  const token = crypto.randomBytes(32).toString("base64url");
  const ttl = user.role === "teacher" ? 4 * 3600_000 : 8 * 3600_000;
  await q("DELETE FROM sessions WHERE expires_at < $1", [Date.now()]);
  // minimização de dados: tentativas de login (que guardam IP) com mais de 24 h e sem bloqueio vigente não precisam ser mantidas
  await q("DELETE FROM login_attempts WHERE window_start < $1 AND locked_until < $2", [Date.now() - 24 * 3600_000, Date.now()]);
  await q("INSERT INTO sessions(token_hash,role,user_id,expires_at) VALUES($1,$2,$3,$4)", [sha(token), user.role, user.id, Date.now() + ttl]);
  if (user.role === "student") {
    // sessão única (opcional, configurável na tela Segurança): uma nova entrada encerra as anteriores do mesmo aluno
    try {
      const cfg = JSON.parse((await one<{ value: string }>("SELECT value FROM settings WHERE key='integrity_config'"))?.value || "{}");
      if (cfg.singleSession === true && cfg.enabled !== false) {
        await presenceEndStudent(user.id, "nova entrada em outro aparelho");
        await q("DELETE FROM sessions WHERE role='student' AND user_id=$1 AND token_hash<>$2", [user.id, sha(token)]);
      }
    } catch { /* configuração ilegível: mantém o comportamento padrão (várias sessões) */ }
    await presenceStart(user.id, sha(token)); // hora de entrada
  }
  setCookie(c, COOKIE, token, { httpOnly: true, sameSite: "Lax", secure: config.isProd, path: "/", maxAge: ttl / 1000 });
  const deviceId = device ?? crypto.randomBytes(12).toString("hex");
  setCookie(c, deviceCookie(uname), `${deviceId}.${deviceMac(deviceId, uname, credentialHash!)}`, { httpOnly: true, sameSite: "Lax", secure: config.isProd, path: "/", maxAge: 180 * 86400 });
  return user;
}

export async function logout(c: C) {
  const t = getCookie(c, COOKIE);
  if (t) { await presenceEnd(sha(t)); await q("DELETE FROM sessions WHERE token_hash=$1", [sha(t)]); } // hora de saída
  deleteCookie(c, COOKIE, { path: "/" });
}

export async function getSession(c: C): Promise<SessionUser | null> {
  const t = getCookie(c, COOKIE);
  if (!t) return null;
  const s = await one<{ role: string; user_id: number; expires_at: number }>("SELECT role,user_id,expires_at FROM sessions WHERE token_hash=$1", [sha(t)]);
  if (!s || s.expires_at < Date.now()) return null;
  if (s.role === "teacher") {
    const r = await one<{ id: number; name: string }>("SELECT id,name FROM teachers WHERE id=$1", [s.user_id]);
    return r ? { role: "teacher", id: r.id, name: r.name } : null;
  }
  const r = await one<{ id: number; full_name: string; active: number }>("SELECT id,full_name,active FROM students WHERE id=$1", [s.user_id]);
  return r && r.active ? { role: "student", id: r.id, name: r.full_name } : null;
}

export async function requireRole(c: C, role: "student" | "teacher"): Promise<SessionUser> {
  const s = await getSession(c);
  if (!s) throw new HttpError(401, "Sessão expirada. Entre novamente.");
  if (s.role !== role) throw new HttpError(403, "Acesso não permitido.");
  return s;
}

/** Identificador (hash) da sessão atual, para ligar a presença à sessão sem expor o token. */
export const currentTokenHash = (c: C): string | null => { const t = getCookie(c, COOKIE); return t ? sha(t) : null; };

export async function invalidateStudentSessions(studentId: number, c?: Q) {
  await presenceEndStudent(studentId, "conta desativada", c);
  await q("DELETE FROM sessions WHERE role='student' AND user_id=$1", [studentId], c);
}
