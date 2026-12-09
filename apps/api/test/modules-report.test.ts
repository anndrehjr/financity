// Relatório da turma nos módulos, em banco isolado "fc_modules_report". Dados 100% fictícios.
import { before, after, describe, it } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import pg from "pg";

const ADMIN = process.env.PG_ADMIN_URL || "postgres://financity_dev:dev-local-only@127.0.0.1:54329/postgres";
process.env.DATABASE_URL = ADMIN.replace(/\/postgres$/, "/fc_modules_report");
process.env.GATEWAY_SECRET = "segredo-de-teste-do-gateway-com-mais-de-32-caracteres";
delete process.env.REQUIRE_SIGNATURE;

const { signRequest } = await import("@financity/gateway-sign");
const { app } = await import("../src/app.js");
const { migrate } = await import("../src/migrate.js");
const { seedContent } = await import("../src/lib/seed-content.js");
const { seedCulminancia } = await import("../src/lib/seed-culminancia.js");
const { createStudents } = await import("../src/lib/students.js");
const { closePool, one, q } = await import("../src/lib/db.js");
const { aggregate } = await import("../src/lib/modules-report.js");
const SECRET = process.env.GATEWAY_SECRET!;

let n = 0;
async function call(method: string, path: string, opts: { body?: unknown; cookie?: string } = {}) {
  const body = opts.body === undefined ? "" : JSON.stringify(opts.body);
  const headers: Record<string, string> = { ...signRequest({ secret: SECRET, method, pathAndQuery: path, ip: `10.71.${Math.floor(++n / 250)}.${n % 250}`, body }) };
  if (body) headers["content-type"] = "application/json";
  if (opts.cookie) headers.cookie = opts.cookie;
  const res = await app.request(path, { method, headers, body: body || undefined });
  const text = await res.text();
  let json: any = null; try { json = JSON.parse(text); } catch { /* não é JSON */ }
  return { status: res.status, json, text, headers: res.headers };
}
const cookieOf = (r: { headers: Headers }) => (r.headers.get("set-cookie") || "").split(";")[0];
const login = async (u: string, p: string) => cookieOf(await call("POST", "/api/auth/login", { body: { username: u, password: p } }));

describe("agregação (regra pura)", () => {
  const mods = [{ sort: 1, title: "A", max: 200 }, { sort: 2, title: "B", max: 200 }];
  const done = (p: number) => ({ status: "completed" as const, points: p });
  const part = (p: number) => ({ status: "in_progress" as const, points: p });
  const none = { status: null, points: null };
  const alunos = [
    { id: 1, name: "Ana", classId: 1, className: "T", cells: [done(180), done(160)] },
    { id: 2, name: "Bia", classId: 1, className: "T", cells: [done(100), part(40)] },
    { id: 3, name: "Caio", classId: 1, className: "T", cells: [part(20), none] },
    { id: 4, name: "Duda", classId: 1, className: "T", cells: [none, none] },
    { id: 5, name: "Eli", classId: 1, className: "T", cells: [done(180), done(160)] },
  ];
  it("módulo individual inclui quem iniciou; total só quem concluiu tudo", () => {
    const r = aggregate(alunos, mods);
    const m1 = r.modules[0];
    assert.deepEqual([m1.registered, m1.started, m1.completed, m1.inProgress, m1.notStarted], [5, 4, 3, 1, 1]);
    assert.equal(m1.avgPointsCompleted, 153.3);   // (180+100+180)/3
    assert.equal(m1.avgPointsStarted, 120);       // (180+100+20+180)/4 — inclui o em andamento
    assert.deepEqual(m1.students.map((s) => s.name), ["Ana", "Eli", "Bia", "Caio"], "concluídos antes, por pontos; em andamento no fim");
    assert.deepEqual([r.total.completedAll, r.total.startedAny, r.total.maxTotal], [2, 4, 400]);
    assert.deepEqual([r.total.avgPoints, r.total.avgPct], [340, 85]);
    assert.deepEqual(r.total.ranking.map((x) => [x.name, x.position, x.points, x.pct, x.classification?.label]), [["Ana", 1, 340, 85, "Consolidado"], ["Eli", 1, 340, 85, "Consolidado"]], "empate = mesma colocação");
  });
  it("sem módulos liberados não há total", () => {
    const r = aggregate(alunos.map((a) => ({ ...a, cells: [] })), []);
    assert.equal(r.total.completedAll, 0); assert.equal(r.total.avgPct, null);
  });
});

describe("relatório da turma nos módulos (API)", () => {
  let profA = "", profB = "";
  const ids: Record<string, number> = {};
  let asm: number[] = [];
  const tentativa = (sid: number, sort: number, status: string, pts: number) =>
    q("INSERT INTO attempts(student_id,assessment_id,map_id,status,total_points) SELECT $1,a.id,a.map_id,$3,$4 FROM assessments a WHERE a.id=$2", [sid, asm[sort - 1], status, pts]);
  const rel = async (qs = "", cookie = profA) => call("GET", `/api/admin/modules-report${qs ? `?${qs}` : ""}`, { cookie });
  const grupo = (j: any, nome: string) => j.groups.find((g: any) => g.className === nome);

  before(async () => {
    const c = new pg.Client(ADMIN); await c.connect();
    await c.query("DROP DATABASE IF EXISTS fc_modules_report WITH (FORCE)"); await c.query("CREATE DATABASE fc_modules_report"); await c.end();
    await migrate(); await seedContent(); await seedCulminancia(8);
    asm = (await q<{ id: number }>("SELECT id FROM assessments WHERE grade=8 AND status='available' ORDER BY sort")).map((x) => x.id);
    assert.equal(asm.length, 4);
    const ta = await one<{ id: number }>("INSERT INTO teachers(username,name,password_hash) VALUES($1,$2,$3) RETURNING id", ["prof.a", "Prof A", await bcrypt.hash("Senha-Forte-1!", 4)]);
    const tb = await one<{ id: number }>("INSERT INTO teachers(username,name,password_hash) VALUES($1,$2,$3) RETURNING id", ["prof.b", "Prof B", await bcrypt.hash("Senha-Forte-2!", 4)]);
    const nomes: [string, string][] = [["Ana Completa", "8 A"], ["Bia Meio", "8 A"], ["Caio Inicio", "8 A"], ["Duda Nada", "8 A"], ["Eli Anulada", "8 A"], ["Hugo Demo", "8 A"], ["Ines Inativa", "8 A"], ["Gui Completo", "8 B"]];
    const r = await createStudents(nomes.map(([nm, cl], i) => ({ name: nm, className: cl, pin: String(483921 + i * 1111).slice(0, 6) })), ta!.id);
    r.created.forEach((s: any, i: number) => { ids[nomes[i][0]] = s.id; });
    await createStudents([{ name: "Aluno Do Outro Professor", className: "8 C", pin: "902417" }], tb!.id);
    await q("UPDATE students SET is_demo=1 WHERE id=$1", [ids["Hugo Demo"]]);
    await q("UPDATE students SET active=0 WHERE id=$1", [ids["Ines Inativa"]]);
    for (const [s, p] of [[1, 230], [2, 200], [3, 220], [4, 210]]) await tentativa(ids["Ana Completa"], s, "completed", p);     // 860
    await tentativa(ids["Bia Meio"], 1, "completed", 150); await tentativa(ids["Bia Meio"], 2, "in_progress", 60);
    await tentativa(ids["Caio Inicio"], 1, "in_progress", 40);
    await tentativa(ids["Eli Anulada"], 1, "voided", 200); await tentativa(ids["Eli Anulada"], 1, "completed", 90);
    for (const s of [1, 2, 3, 4]) { await tentativa(ids["Hugo Demo"], s, "completed", 240); await tentativa(ids["Ines Inativa"], s, "completed", 240); }
    for (const [s, p] of [[1, 200], [2, 200], [3, 200], [4, 200]]) await tentativa(ids["Gui Completo"], s, "completed", p);      // 800
    profA = await login("prof.a", "Senha-Forte-1!"); profB = await login("prof.b", "Senha-Forte-2!");
  });
  after(async () => { await closePool(); });

  it("módulo individual: todos que iniciaram; demonstração, inativo e tentativa anulada não entram", async () => {
    const { status, json } = await rel("class=" + (await one<{ id: number }>("SELECT id FROM classes WHERE name='8 A'"))!.id);
    assert.equal(status, 200);
    assert.equal(json.serie, 8); assert.equal(json.modules.length, 4); assert.equal(json.geral, null);
    const g = json.groups[0];
    assert.equal(g.registered, 5, "Ana, Bia, Caio, Duda e Eli (sem a demonstração e sem a inativa)");
    const m1 = g.modules[0];
    assert.deepEqual([m1.started, m1.completed, m1.inProgress, m1.notStarted], [4, 3, 1, 1]);
    assert.equal(m1.students.some((s: any) => s.name === "Eli Anulada" && s.points === 90), true, "vale a tentativa nova, não a anulada");
    assert.equal(JSON.stringify(json).includes("Hugo Demo") || JSON.stringify(json).includes("Ines Inativa"), false);
    const m2 = g.modules[1];
    assert.deepEqual([m2.started, m2.completed, m2.inProgress], [2, 1, 1], "Bia em andamento entra no módulo 2");
  });

  it("total: só quem concluiu os 4 módulos; ranking com classificação", async () => {
    const { json } = await rel();
    const a = grupo(json, "8 A").total;
    assert.deepEqual([a.completedAll, a.startedAny, a.registered], [1, 4, 5]);
    assert.equal(a.ranking[0].name, "Ana Completa");
    assert.deepEqual([a.ranking[0].points, a.ranking[0].pct, a.ranking[0].position], [860, Math.round((860 / a.maxTotal) * 100), 1]);
    assert.deepEqual(a.perModule.map((x: any) => x.avgPoints), [230, 200, 220, 210]);
    assert.equal(grupo(json, "8 B").total.completedAll, 1);
  });

  it("análise por tema (dificuldade do módulo) e desempenho de cada aluno", async () => {
    const turmaA = (await one<{ id: number }>("SELECT id FROM classes WHERE name='8 A'"))!.id;
    const qs = await q<{ id: number; number: number; mx: number }>("SELECT q.id,q.number,q.max_points mx FROM questions q JOIN assessments a ON a.map_id=q.map_id WHERE a.id=$1 ORDER BY q.number LIMIT 2", [asm[0]]);
    const opt = async (qid: number, top: boolean) => (await one<{ id: number; points: number }>(`SELECT id,points FROM options WHERE question_id=$1 ORDER BY points ${top ? "DESC" : "ASC"} LIMIT 1`, [qid]))!;
    const dado: Record<string, number> = {};
    // Ana (concluída): melhor opção nas 2 questões. Bia (concluída no módulo 1): melhor na 1ª e pior na 2ª.
    for (const [aluno, escolhas] of [["Ana Completa", [true, true]], ["Bia Meio", [true, false]]] as [string, boolean[]][]) {
      const att = (await one<{ id: number }>("SELECT id FROM attempts WHERE student_id=$1 AND assessment_id=$2 AND status<>'voided'", [ids[aluno], asm[0]]))!;
      for (let i = 0; i < 2; i++) { const o = await opt(qs[i].id, escolhas[i]); dado[`${aluno}${i}`] = o.points; await q("INSERT INTO answers(attempt_id,question_id,option_id,points,display_pos) VALUES($1,$2,$3,$4,$5)", [att.id, qs[i].id, o.id, o.points, i + 1]); }
    }
    const { json } = await rel(`class=${turmaA}`);
    const an = json.groups[0].analysis[0];
    assert.equal(an.themes.length, 2);
    const esperado = (i: number) => Math.round(((dado[`Ana Completa${i}`] + dado[`Bia Meio${i}`]) / (2 * qs[i].mx)) * 1000) / 10;
    assert.deepEqual(an.themes.map((t: any) => [t.number, t.n, t.index]), [[qs[0].number, 2, esperado(0)], [qs[1].number, 2, esperado(1)]]);
    assert.equal(an.hardest.number, esperado(0) <= esperado(1) ? qs[0].number : qs[1].number, "o tema de menor desempenho é o apontado como mais difícil");
    assert.equal(typeof an.note, "string");
    assert.equal(json.modules[0].subject.length > 0, true, "cada módulo traz o assunto");
    const tab = json.groups[0].studentsTable;
    assert.deepEqual(tab.map((x: any) => x.name), ["Ana Completa", "Bia Meio", "Caio Inicio", "Duda Nada", "Eli Anulada"], "todos os alunos reais, em ordem alfabética");
    assert.equal(tab[0].completedAll, true); assert.equal(tab[1].completedAll, false); assert.equal(tab[1].pct, null);
    assert.equal(tab[3].modules.every((m: any) => m.status === null), true);
    const an2 = (await rel(`class=${turmaA}&anon=1`)).text;
    for (const nome of Object.keys(ids)) assert.equal(an2.includes(nome), false, nome);
  });

  it("várias turmas: um grupo por turma e o grupo geral somando todas", async () => {
    const { json } = await rel();
    assert.deepEqual(json.groups.map((g: any) => g.className), ["8 A", "8 B"]);
    assert.equal(json.geral.className, "Todas as turmas");
    assert.equal(json.geral.total.completedAll, 2);
    assert.equal(json.geral.total.registered, 6);
  });

  it("sem nomes: Aluno 1, 2, 3… feito no servidor, igual em todas as visões, sem nome real em lugar nenhum", async () => {
    const { json, text } = await rel("anon=1");
    assert.equal(json.anonymous, true);
    for (const nome of Object.keys(ids)) assert.equal(text.includes(nome), false, nome);
    assert.equal(/"name":"Aluno \d+"/.test(text), true);
    const g = grupo(json, "8 A");
    const nomeAna = g.total.ranking[0].name;
    assert.equal(g.modules[0].students.some((s: any) => s.name === nomeAna), true, "o mesmo aluno tem o mesmo número no módulo e no total");
    const idsReais = Object.values(ids);
    assert.equal(g.total.ranking[0].id <= 50 && !idsReais.includes(-1), true);
    const csv = await call("GET", "/api/admin/export?type=modulos&anon=1", { cookie: profA });
    assert.equal(csv.status, 200);
    for (const nome of Object.keys(ids)) assert.equal(csv.text.includes(nome), false, `csv: ${nome}`);
    assert.equal(csv.text.includes("Aluno 1"), true);
    const comNomes = await call("GET", "/api/admin/export?type=modulos", { cookie: profA });
    assert.equal(comNomes.text.includes("Ana Completa"), true);
    assert.equal(comNomes.text.includes("Hugo Demo"), false);
  });

  it("privacidade: outro professor não vê estes alunos nem pede a turma alheia; aluno e visitante não acessam", async () => {
    const b = await rel("", profB);
    assert.equal(b.status, 200);
    assert.equal(b.text.includes("Ana Completa"), false);
    const turmaA = (await one<{ id: number }>("SELECT id FROM classes WHERE name='8 A'"))!.id;
    assert.equal((await rel(`class=${turmaA}`, profB)).status, 404);
    const aluno = await login("ana.completa", "483921");
    assert.equal((await rel("", aluno)).status, 403);
    assert.equal((await call("GET", "/api/admin/modules-report")).status, 401);
  });
});
