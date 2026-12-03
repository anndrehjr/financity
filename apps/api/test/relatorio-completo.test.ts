// Relatório individual completo (todos os temas da série) em banco isolado "fc_relatorio". Dados 100% fictícios.
import { before, after, describe, it } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import pg from "pg";

const ADMIN = process.env.PG_ADMIN_URL || "postgres://financity_dev:dev-local-only@127.0.0.1:54329/postgres";
process.env.DATABASE_URL = ADMIN.replace(/\/postgres$/, "/fc_relatorio");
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
const { classificar, habilidadesDe, notaDecimal } = await import("../src/lib/full-report.js");
const { closePool, one, q, setSetting } = await import("../src/lib/db.js");
const SECRET = process.env.GATEWAY_SECRET!;

let n = 0;
async function call(method: string, path: string, opts: { body?: unknown; cookie?: string } = {}) {
  const body = opts.body === undefined ? "" : JSON.stringify(opts.body);
  const headers: Record<string, string> = { ...signRequest({ secret: SECRET, method, pathAndQuery: path, ip: `10.40.${Math.floor(++n / 250)}.${n % 250}`, body }) };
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

describe("relatório individual completo", () => {
  let prof: string, outro: string;
  const alunos: Record<string, { id: number; username: string; cookie: string }> = {};
  const temas = async (grade: number) => (await q<{ id: number }>("SELECT id FROM assessments WHERE grade=$1 AND status='available' ORDER BY sort", [grade])).map((x) => x.id);
  const relatorio = async (id: number, cookie = prof) => call("GET", `/api/admin/students/${id}/full-report`, { cookie });

  before(async () => {
    const c = new pg.Client(ADMIN); await c.connect();
    await c.query("DROP DATABASE IF EXISTS fc_relatorio WITH (FORCE)"); await c.query("CREATE DATABASE fc_relatorio"); await c.end();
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

  it("nota é o percentual em escala de 0 a 10 com uma casa (92% -> 9,2)", () => {
    assert.equal(notaDecimal(92, 100), 9.2);
    assert.equal(notaDecimal(883, 960), 9.2);
    assert.equal(notaDecimal(960, 960), 10);
    assert.equal(notaDecimal(0, 960), 0);
    assert.deepEqual([classificar(30, 30), classificar(20, 30), classificar(0, 30), classificar(null, 30)], ["acerto", "parcial", "erro", "sem_resposta"]);
  });

  it("habilidades saem só do que está registrado nas questões, sem repetição", () => {
    assert.deepEqual(habilidadesDe(["EF07MA02 (aula 10); Tema transversal: Educação Financeira", "EF07MA02 (aulas 6–9); Tema transversal: Educação Financeira", "EF08MA04; competência geral 2", "Competências gerais 7 e 10", null]),
      ["Habilidades da BNCC: EF07MA02 e EF08MA04", "Competências gerais da BNCC: 2, 7 e 10", "Tema transversal: Educação Financeira"]);
  });

  it("7º ano completo: 4 quadrantes de 8, 32 questões em ordem, respostas, acertos e nota", async () => {
    const a = alunos.completo;
    let i = 0;
    for (const id of await temas(7)) {
      assert.equal((await call("POST", `/api/game/${id}/start`, { cookie: a.cookie })).status, 200);
      for (let k = 0; k < 8; k++) await responder(a.cookie, id, ++i > 3); // as 3 primeiras erradas
    }
    const r = await relatorio(a.id);
    assert.equal(r.status, 200, r.text);
    const d = r.json;
    assert.equal(d.student.grade, 7);
    assert.deepEqual(d.quadrants.map((x: any) => x.questions.length), [8, 8, 8, 8]);
    assert.deepEqual(d.quadrants.flatMap((x: any) => x.questions.map((y: any) => y.number)), Array.from({ length: 32 }, (_, k) => k + 1));
    assert.deepEqual(d.content.map((x: any) => x.title), SERIE_7.map((x) => x.title));
    assert.deepEqual([d.totals.answered, d.totals.correct, d.totals.wrong, d.totals.blank, d.totals.points, d.totals.max], [32, 29, 3, 0, 870, 960]);
    assert.equal(d.totals.pct, 91); assert.equal(d.totals.grade, 9.1); assert.equal(d.totals.complete, true);
    assert.ok(d.quadrants.every((x: any) => x.questions.every((y: any) => y.answer.length >= 1 && y.scenario && y.answer[0] !== "Detalhe da resposta não registrado.")));
    const ordem = d.quadrants[0].questions.find((y: any) => y.kind === "order");
    assert.equal(ordem.answer.length, 4);
    assert.ok(d.skills[0].includes("EF07MA02") && !d.skills.join(" ").includes("EF08"));
  });

  it("8º ano parcial: sem resposta aparece como tal, usa só os 4 temas atuais e a nota é parcial", async () => {
    const a = alunos.parcial;
    const [primeiro] = await temas(8);
    await call("POST", `/api/game/${primeiro}/start`, { cookie: a.cookie });
    await responder(a.cookie, primeiro, true); await responder(a.cookie, primeiro, false);
    const d = (await relatorio(a.id)).json;
    assert.equal(d.student.grade, 8);
    assert.equal(d.totals.total, 32);
    assert.deepEqual([d.totals.answered, d.totals.correct, d.totals.wrong, d.totals.blank, d.totals.complete], [2, 1, 1, 30, false]);
    assert.equal(d.totals.grade, 0.3);
    assert.deepEqual(d.quadrants.map((x: any) => x.status), ["in_progress", "not_started", "not_started", "not_started"]);
    assert.deepEqual(d.quadrants[1].questions[0].answer, []);
    assert.equal(d.quadrants[1].pct, null);
    assert.ok(d.skills.join(" ").includes("EF08MA04"));
  });

  it("sem nenhuma resposta não inventa nota; tentativa anulada não conta; regra antiga usa o máximo antigo", async () => {
    let d = (await relatorio(alunos.nada.id)).json;
    assert.deepEqual([d.totals.grade, d.totals.pct, d.totals.blank], [null, null, 32]);
    await q("UPDATE attempts SET status='voided' WHERE student_id=$1", [alunos.parcial.id]);
    d = (await relatorio(alunos.parcial.id)).json;
    assert.deepEqual([d.totals.answered, d.totals.points, d.totals.grade], [0, 0, null]);
    await q("UPDATE attempts SET scoring=1 WHERE student_id=$1", [alunos.completo.id]);
    d = (await relatorio(alunos.completo.id)).json;
    const legado = (await one<{ s: number }>("SELECT SUM(COALESCE(legacy_max_points,max_points))::int s FROM questions WHERE map_id IN (SELECT map_id FROM assessments WHERE grade=7 AND status='available')"))!.s;
    assert.equal(d.totals.max, legado);
  });

  it("cabeçalho vem das configurações", async () => {
    await setSetting("school_name", "Escola Fictícia"); await setSetting("teacher_name", "Docente Fictício"); await setSetting("report_school_lines", "Rua A, 1\nCidade – UF");
    const d = (await relatorio(alunos.nada.id)).json;
    assert.deepEqual([d.header.schoolName, d.header.teacherName, d.header.schoolLines], ["Escola Fictícia", "Docente Fictício", ["Rua A, 1", "Cidade – UF"]]);
  });

  it("acesso: só o professor da turma", async () => {
    assert.equal((await call("GET", `/api/admin/students/${alunos.completo.id}/full-report`)).status, 401);
    assert.ok([401, 403].includes((await relatorio(alunos.completo.id, alunos.completo.cookie)).status));
    assert.equal((await relatorio(alunos.completo.id, outro)).status, 404);
    assert.equal((await relatorio(999999)).status, 404);
  });
});
