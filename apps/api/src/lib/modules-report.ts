// Relatório da turma nos módulos (mapas): visão por módulo e visão total. Só alunos REAIS e ativos (nunca demonstração).
// Regras: no módulo, entram todos que iniciaram; no total, só quem concluiu TODOS os módulos liberados da série.
import { getSetting, one, q } from "./db.js";
import { assertTeacherClass } from "./scope.js";
import { HttpError } from "./auth.js";
import { dominio } from "./grading.js";

export type ModuleCol = { sort: number; title: string; max: number };
export type Cell = { status: "completed" | "in_progress" | null; points: number | null };
export type StudentInput = { id: number; name: string; classId: number | null; className: string | null; cells: Cell[] };

const round1 = (n: number) => Math.round(n * 10) / 10;
/** Ordem alfabética com número natural (Aluno 2 antes de Aluno 10). */
const byName = (a: string, b: string) => a.localeCompare(b, "pt-BR", { numeric: true });
const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);

/** Posição com empate (1º, 2º, 2º, 4º): o tempo nunca é critério. */
function position<T extends { points: number }>(sorted: T[]): (T & { position: number })[] {
  let last = -1, pos = 0;
  return sorted.map((s, i) => { if (s.points !== last) { pos = i + 1; last = s.points; } return { ...s, position: pos }; });
}

export function aggregate(students: StudentInput[], modules: ModuleCol[]) {
  const perModule = modules.map((m, i) => {
    const started = students.filter((s) => s.cells[i].status !== null);
    const done = started.filter((s) => s.cells[i].status === "completed");
    const ptsDone = done.map((s) => s.cells[i].points ?? 0);
    const ptsStarted = started.map((s) => s.cells[i].points ?? 0);
    const pct = (p: number | null) => (p === null || m.max <= 0 ? null : round1((p / m.max) * 100));
    return {
      sort: m.sort, title: m.title, max: m.max,
      registered: students.length, started: started.length, completed: done.length, inProgress: started.length - done.length, notStarted: students.length - started.length,
      avgPointsCompleted: avg(ptsDone) === null ? null : round1(avg(ptsDone)!), avgPctCompleted: pct(avg(ptsDone)),
      avgPointsStarted: avg(ptsStarted) === null ? null : round1(avg(ptsStarted)!), avgPctStarted: pct(avg(ptsStarted)),
      students: started
        .map((s) => ({ id: s.id, name: s.name, className: s.className, status: s.cells[i].status as "completed" | "in_progress", points: s.cells[i].points ?? 0, pct: pct(s.cells[i].points ?? 0) }))
        .sort((a, b) => (a.status === b.status ? 0 : a.status === "completed" ? -1 : 1) || b.points - a.points || byName(a.name, b.name)),
    };
  });

  const maxTotal = modules.reduce((s, m) => s + m.max, 0);
  const all = modules.length > 0 ? students.filter((s) => s.cells.every((c) => c.status === "completed")) : [];
  const ranked = position(all
    .map((s) => ({ id: s.id, name: s.name, className: s.className, perModule: s.cells.map((c) => c.points ?? 0), points: s.cells.reduce((t, c) => t + (c.points ?? 0), 0) }))
    .sort((a, b) => b.points - a.points || byName(a.name, b.name)))
    .map((r) => { const pct = maxTotal > 0 ? Math.round((r.points / maxTotal) * 100) : null; return { ...r, pct, classification: pct === null ? null : dominio(pct) }; });
  const meanTotal = avg(ranked.map((r) => r.points));
  const total = {
    registered: students.length, completedAll: ranked.length, startedAny: students.filter((s) => s.cells.some((c) => c.status !== null)).length,
    maxTotal, avgPoints: meanTotal === null ? null : round1(meanTotal), avgPct: meanTotal === null || maxTotal <= 0 ? null : round1((meanTotal / maxTotal) * 100),
    perModule: modules.map((m, i) => { const a = avg(ranked.map((r) => r.perModule[i])); return { sort: m.sort, avgPoints: a === null ? null : round1(a), avgPct: a === null || m.max <= 0 ? null : round1((a / m.max) * 100) }; }),
    ranking: ranked,
  };
  return { registered: students.length, modules: perModule, total };
}

export type AnswerRow = { cid: number | null; sort: number; number: number; theme: string; points: number; mx: number };

/** Dificuldade por tema (questão) dentro de cada módulo: desempenho = pontos obtidos / pontos possíveis das respostas dadas. */
export function themeAnalysis(rows: AnswerRow[], modules: ModuleCol[]) {
  return modules.map((m) => {
    const byQ = new Map<number, AnswerRow[]>();
    for (const r of rows.filter((x) => x.sort === m.sort)) byQ.set(r.number, [...(byQ.get(r.number) ?? []), r]);
    const themes = [...byQ.entries()].sort((a, b) => a[0] - b[0]).map(([number, rs]) => {
      const possible = rs.reduce((t, r) => t + r.mx, 0);
      return { number, theme: rs[0].theme, n: rs.length, index: possible > 0 ? round1((rs.reduce((t, r) => t + r.points, 0) / possible) * 100) : null,
        excellent: rs.filter((r) => r.points === r.mx).length, inadequate: rs.filter((r) => r.points === 0).length };
    });
    const ranked = themes.filter((t) => t.index !== null).sort((a, b) => a.index! - b.index! || a.number - b.number);
    const hardest = ranked[0] ?? null, easiest = ranked.length > 1 ? ranked[ranked.length - 1] : null;
    const idx = themes.filter((t) => t.index !== null).map((t) => t.index!);
    const overall = avg(idx) === null ? null : round1(avg(idx)!);
    const note = !hardest ? "Ainda sem respostas neste módulo."
      : hardest.index! >= 70 ? `Sem dificuldade relevante: o tema mais difícil (${hardest.theme}) teve ${hardest.index}% de desempenho.`
      : `Maior dificuldade: ${hardest.theme} (${hardest.index}% de desempenho, ${hardest.inadequate} de ${hardest.n} respostas com 0 ponto).`;
    return { sort: m.sort, overall, themes, hardest, easiest, note };
  });
}

/** Desempenho de cada aluno: situação e % em cada módulo; total só para quem concluiu todos. Ordem alfabética. */
export function studentRows(students: StudentInput[], cols: ModuleCol[]) {
  const maxTotal = cols.reduce((t, m) => t + m.max, 0);
  return [...students].sort((a, b) => byName(a.name, b.name)).map((s) => {
    const all = cols.length > 0 && s.cells.every((c) => c.status === "completed");
    const pts = s.cells.reduce((t, c) => t + (c.points ?? 0), 0);
    const pct = all && maxTotal > 0 ? Math.round((pts / maxTotal) * 100) : null;
    return { id: s.id, name: s.name, className: s.className, completedAll: all, points: all ? pts : null, pct, classification: pct === null ? null : dominio(pct),
      modules: s.cells.map((c, i) => ({ sort: cols[i].sort, status: c.status, points: c.points, pct: c.points === null || cols[i].max <= 0 ? null : Math.round((c.points / cols[i].max) * 100) })) };
  });
}

type Raw = { sid: number; name: string; cid: number | null; cname: string | null; sort: number; status: string | null; points: number | null };

type Opts = { classId?: number | null; serie?: number | null; /** true: nomes viram Aluno 1, 2, 3… já no servidor */ anonymize?: boolean };

async function load(teacherId: number, o: Opts) {
  let serie: number | null = o.serie ?? null;
  const onlyClass = o.classId ?? null;
  if (onlyClass) {
    await assertTeacherClass(teacherId, onlyClass);
    serie = (await one<{ serie: number }>("SELECT s.serie FROM students s WHERE s.class_id=$1 AND s.is_demo=0 AND s.active=1 GROUP BY s.serie ORDER BY count(*) DESC LIMIT 1", [onlyClass]))?.serie ?? null;
  } else if (serie === null) {
    serie = (await one<{ serie: number }>(
      `SELECT MAX(s.serie) serie FROM students s JOIN classes c ON c.id=s.class_id
        WHERE s.class_id IN (SELECT class_id FROM teacher_classes WHERE teacher_id=$1) AND s.is_demo=0 AND s.active=1 AND c.is_demo=0
          AND EXISTS (SELECT 1 FROM assessments x WHERE x.grade=s.serie AND x.status='available')`, [teacherId]))?.serie ?? null;
  }
  if (serie === null) throw new HttpError(404, "Nenhum aluno real com módulos liberados para esta turma.");

  const modules = await q<ModuleCol & { aid: number }>(
    `SELECT asm.id aid, asm.sort, m.title, (SELECT COALESCE(SUM(max_points),0)::int FROM questions WHERE map_id=asm.map_id) max
       FROM assessments asm JOIN maps m ON m.id=asm.map_id
      WHERE asm.grade=$1 AND asm.status='available' AND EXISTS (SELECT 1 FROM questions x WHERE x.map_id=asm.map_id) ORDER BY asm.sort`, [serie]);

  const params: unknown[] = [teacherId, serie, modules.map((m) => m.aid)];
  const rows = await q<Raw>(
    `SELECT s.id sid, s.full_name name, c.id cid, c.name cname, asm.sort, att.status, att.total_points points
       FROM students s JOIN classes c ON c.id=s.class_id
       JOIN assessments asm ON asm.id = ANY($3::int[])
       LEFT JOIN attempts att ON att.student_id=s.id AND att.assessment_id=asm.id AND att.status<>'voided'
      WHERE s.class_id IN (SELECT class_id FROM teacher_classes WHERE teacher_id=$1)
        AND s.serie=$2 AND s.is_demo=0 AND c.is_demo=0 AND s.active=1${onlyClass ? " AND s.class_id=$4" : ""}
      ORDER BY c.name, s.full_name, asm.sort`, onlyClass ? [...params, onlyClass] : params);

  const byStudent = new Map<number, StudentInput>();
  for (const r of rows) {
    let s = byStudent.get(r.sid);
    if (!s) { s = { id: r.sid, name: r.name, classId: r.cid, className: r.cname, cells: modules.map(() => ({ status: null, points: null })) }; byStudent.set(r.sid, s); }
    const i = modules.findIndex((m) => m.sort === r.sort);
    if (i >= 0 && r.status) s.cells[i] = { status: r.status === "completed" ? "completed" : "in_progress", points: r.points ?? 0 };
  }
  let students = [...byStudent.values()];
  if (o.anonymize) {
    // numeração pela ordem de cadastro (não alfabética), igual em todas as visões do mesmo relatório; sem o id real
    const order = [...students].sort((a, b) => a.id - b.id);
    const alias = new Map(order.map((s, i) => [s.id, i + 1]));
    students = students.map((s) => ({ ...s, name: `Aluno ${alias.get(s.id)}`, id: alias.get(s.id)! }));
  }
  // respostas de tentativas válidas (concluídas e em andamento), por turma/módulo/questão — só números, sem nomes
  const answers = await q<AnswerRow>(
    `SELECT s.class_id cid, asm.sort, qu.number, qu.theme, an.points, qu.max_points mx
       FROM students s JOIN classes c ON c.id=s.class_id
       JOIN assessments asm ON asm.id = ANY($3::int[])
       JOIN attempts att ON att.student_id=s.id AND att.assessment_id=asm.id AND att.status<>'voided'
       JOIN answers an ON an.attempt_id=att.id JOIN questions qu ON qu.id=an.question_id
      WHERE s.class_id IN (SELECT class_id FROM teacher_classes WHERE teacher_id=$1)
        AND s.serie=$2 AND s.is_demo=0 AND c.is_demo=0 AND s.active=1${onlyClass ? " AND s.class_id=$4" : ""}`, onlyClass ? [...params, onlyClass] : params);
  const subjects = await q<{ sort: number; subtitle: string }>(
    "SELECT asm.sort, m.subtitle FROM assessments asm JOIN maps m ON m.id=asm.map_id WHERE asm.id = ANY($1::int[])", [modules.map((m) => m.aid)]);
  return { serie, students, answers, subjects, cols: modules.map(({ sort, title, max }) => ({ sort, title, max })) };
}

export async function classModulesReport(teacherId: number, o: Opts) {
  const { serie, students, cols, answers, subjects } = await load(teacherId, o);
  const subj = new Map(subjects.map((x) => [x.sort, x.subtitle]));
  const classes = [...new Map(students.map((s) => [s.classId, s.className ?? "Sem turma"])).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1]), "pt-BR"));
  const build = (sts: StudentInput[], rows: AnswerRow[]) => ({ ...aggregate(sts, cols), analysis: themeAnalysis(rows, cols), studentsTable: studentRows(sts, cols) });
  const groups = classes.map(([classId, className]) => ({ classId, className, ...build(students.filter((s) => s.classId === classId), answers.filter((a) => a.cid === classId)) }));
  const geral = classes.length > 1 ? { classId: null, className: "Todas as turmas", ...build(students, answers) } : null;

  return {
    title: `RELATÓRIO DA TURMA NOS MÓDULOS — EDUCAÇÃO FINANCEIRA — ${serie}º ANO`, serie, generatedAt: new Date().toISOString(),
    school: await getSetting("school_name", ""), teacher: await getSetting("teacher_name", ""),
    scope: "real" as const, anonymous: o.anonymize === true, modules: cols.map((m) => ({ ...m, subject: subj.get(m.sort) ?? "" })), groups, geral,
    rules: [
      "Somente alunos reais e ativos; dados de demonstração nunca entram.",
      "Em cada módulo, entram todos os alunos que já iniciaram (concluídos e em andamento).",
      "No total, entram somente os alunos que concluíram todos os módulos liberados; a soma usa apenas tentativas válidas (as anuladas não contam).",
    ],
  };
}

/** CSV: um aluno por linha, com o resultado em cada módulo e o total (o total só existe para quem concluiu todos). */
export async function modulesCsvRows(teacherId: number, o: Opts): Promise<(string | number)[][]> {
  const { cols, students } = await load(teacherId, o);
  const maxTotal = cols.reduce((t, m) => t + m.max, 0);
  const label = { completed: "Concluído", in_progress: "Em andamento" } as const;
  const head = ["Turma", "Aluno", ...cols.flatMap((m) => [`Mapa ${m.sort} — situação`, `Mapa ${m.sort} — pontos`]), "Concluiu todos os módulos", "Total de pontos", "Aproveitamento total (%)"];
  const body = [...students].sort((a, b) => byName(a.className ?? "", b.className ?? "") || byName(a.name, b.name)).map((s) => {
    const all = cols.length > 0 && s.cells.every((c) => c.status === "completed");
    const pts = s.cells.reduce((t, c) => t + (c.points ?? 0), 0);
    return [s.className ?? "", s.name, ...s.cells.flatMap((c) => [c.status ? label[c.status] : "Não iniciou", c.points ?? ""]), all ? "Sim" : "Não", all ? pts : "", all && maxTotal > 0 ? Math.round((pts / maxTotal) * 100) : ""];
  });
  return [head, ...body];
}
