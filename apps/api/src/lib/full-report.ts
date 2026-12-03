// Relatório individual completo: todos os temas disponíveis da série do aluno numa única folha de avaliação.
// Só leitura. Respeita a regra de pontuação da PRÓPRIA tentativa (scoring 1 = valores antigos, 2 = padronizado)
// e o total da tentativa (que já considera desconto de integridade, quando houver).
import { getSetting, one, q } from "./db.js";
import { HttpError } from "./auth.js";
import { dominio, type Kind } from "./grading.js";
import { assertTeacherStudent } from "./scope.js";
import { activeGrades } from "./teacher-grades.js";

export type Resultado = "acerto" | "parcial" | "erro" | "sem_resposta";

export const classificar = (pontos: number | null, max: number): Resultado =>
  pontos === null ? "sem_resposta" : pontos >= max ? "acerto" : pontos <= 0 ? "erro" : "parcial";

/** Nota de 0 a 10 com uma casa, a partir do percentual inteiro (meio para cima): 92% -> 9,2. */
export const notaDecimal = (pontos: number, max: number): number => (max > 0 ? Math.round((pontos * 100) / max) / 10 : 0);

const TRANSVERSAL = /^Tema transversal:\s*/i;
const unicos = (v: string[]) => [...new Set(v)].sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true }));
const lista = (v: string[]) => (v.length < 2 ? v.join("") : `${v.slice(0, -1).join(", ")} e ${v[v.length - 1]}`);

/** Reúne as habilidades registradas nas questões (campo bncc), sem repetir e sem acrescentar nada que não esteja lá. */
export function habilidadesDe(campos: (string | null)[]): string[] {
  const codigos: string[] = [], gerais: string[] = [], transversais: string[] = [], outras: string[] = [];
  for (const campo of campos) {
    for (const parte of (campo ?? "").split(";").map((p) => p.trim()).filter(Boolean)) {
      const codigo = /^(EF\d{2}[A-Z]{2}\d{2})\b/.exec(parte)?.[1];
      if (codigo) codigos.push(codigo);
      else if (/^compet[eê]ncias? gera(l|is)/i.test(parte)) gerais.push(...(parte.match(/\d+/g) ?? []));
      else if (TRANSVERSAL.test(parte)) transversais.push(parte.replace(TRANSVERSAL, ""));
      else outras.push(parte);
    }
  }
  const out: string[] = [];
  if (codigos.length) out.push(`Habilidades da BNCC: ${lista(unicos(codigos))}`);
  if (gerais.length) out.push(`Competências gerais da BNCC: ${lista(unicos(gerais))}`);
  out.push(...unicos(outras));
  if (transversais.length) out.push(`Tema transversal: ${lista(unicos(transversais))}`);
  return out;
}

type Tema = { assessment_id: number; map_id: number; sort: number; title: string; subtitle: string; topics: string[] };
type Tentativa = { id: number; assessment_id: number; status: string; total_points: number; scoring: number; completed_at: Date | null };
type Questao = { id: number; map_id: number; number: number; title: string; theme: string; scenario: string; prompt: string; strength: string; retake: string; kind: Kind; max_points: number; legacy_max_points: number | null; bncc: string | null };
type Opcao = { id: number; question_id: number; text: string };
type Resposta = { attempt_id: number; question_id: number; option_id: number; points: number; response: { optionId?: number; optionIds?: number[]; order?: number[] } | null };

/** Texto do que o aluno marcou. Ordenação volta na ordem escolhida; sem o detalhe gravado, avisa em vez de adivinhar. */
function marcou(kind: Kind, r: Resposta, textoDe: Map<number, string>): string[] {
  const ids = kind === "order" ? r.response?.order : kind === "multi" ? r.response?.optionIds : [r.response?.optionId ?? r.option_id];
  const textos = (ids ?? []).map((id) => textoDe.get(id)).filter((t): t is string => !!t);
  return textos.length ? textos : ["Detalhe da resposta não registrado."];
}

export async function fullStudentReport(teacherId: number, studentId: number) {
  await assertTeacherStudent(teacherId, studentId);
  const s = (await one<{ id: number; full_name: string; is_demo: number; class_name: string; grade: number | null }>(
    "SELECT s.id,s.full_name,s.is_demo,c.name class_name,c.grade FROM students s JOIN classes c ON c.id=s.class_id WHERE s.id=$1", [studentId]))!;
  if (s.grade === null) throw new HttpError(400, "A turma deste estudante não tem série definida.");

  const temas = await q<Tema>(
    `SELECT a.id assessment_id,a.map_id,a.sort,m.title,m.subtitle,m.topics FROM assessments a JOIN maps m ON m.id=a.map_id
      WHERE a.grade=$1 AND a.status='available' AND EXISTS (SELECT 1 FROM questions x WHERE x.map_id=a.map_id) ORDER BY a.sort`, [s.grade]);
  if (!temas.length) throw new HttpError(404, "Não há atividades disponíveis para a série deste estudante.");

  const mapIds = temas.map((t) => t.map_id);
  const tentativas = await q<Tentativa>(
    "SELECT id,assessment_id,status,total_points,scoring,completed_at FROM attempts WHERE student_id=$1 AND status<>'voided' AND assessment_id = ANY($2::int[])",
    [studentId, temas.map((t) => t.assessment_id)]);
  const questoes = await q<Questao>(
    "SELECT id,map_id,number,title,theme,scenario,prompt,strength,retake,kind,max_points,legacy_max_points,bncc FROM questions WHERE map_id = ANY($1::int[]) ORDER BY map_id,number", [mapIds]);
  const opcoes = await q<Opcao>("SELECT id,question_id,text FROM options WHERE question_id = ANY($1::int[])", [questoes.map((x) => x.id)]);
  const respostas = tentativas.length ? await q<Resposta>(
    "SELECT attempt_id,question_id,option_id,points,response FROM answers WHERE attempt_id = ANY($1::int[])", [tentativas.map((a) => a.id)]) : [];
  const textoDe = new Map(opcoes.map((o) => [o.id, o.text]));
  const lancadas = await activeGrades(studentId);

  let numero = 0;
  const quadrantes = temas.map((t, i) => {
    const tentativa = tentativas.find((a) => a.assessment_id === t.assessment_id);
    const itens = questoes.filter((x) => x.map_id === t.map_id).map((x) => {
      const r = tentativa ? respostas.find((a) => a.attempt_id === tentativa.id && a.question_id === x.id) : undefined;
      const max = tentativa?.scoring === 1 ? x.legacy_max_points ?? x.max_points : x.max_points;
      return {
        number: ++numero, title: x.title, theme: x.theme, scenario: x.scenario, prompt: x.prompt, kind: x.kind,
        answer: r ? marcou(x.kind, r, textoDe) : [], points: r ? r.points : null, max,
        result: classificar(r ? r.points : null, max), strength: x.strength, retake: x.retake,
      };
    });
    const contar = (res: Resultado) => itens.filter((x) => x.result === res).length;
    const max = itens.reduce((a, x) => a + x.max, 0);
    const somado = itens.reduce((a, x) => a + (x.points ?? 0), 0);
    const points = tentativa ? tentativa.total_points : 0;
    const answered = itens.length - contar("sem_resposta");
    const pct = max ? Math.round((points * 100) / max) : 0;
    return {
      number: i + 1, title: t.title, subtitle: t.subtitle, topics: t.topics,
      status: tentativa ? (tentativa.status === "completed" ? "completed" : "in_progress") : "not_started",
      completedAt: tentativa?.completed_at ?? null,
      teacherGrade: ((g) => (g ? { pct: g.pct, note: g.note, date: g.created_at } : null))(lancadas.find((g) => g.assessment_id === t.assessment_id)),
      total: itens.length, answered, correct: contar("acerto"), partial: contar("parcial"), wrong: contar("erro"), blank: contar("sem_resposta"),
      points, max, deducted: Math.max(0, somado - points), pct: answered ? pct : null, level: answered ? dominio(pct).label : null,
      strengths: unicos(itens.filter((x) => x.points !== null && x.points / x.max >= 0.8).map((x) => x.strength)),
      retake: unicos(itens.filter((x) => x.points !== null && x.points / x.max < 0.6).map((x) => x.retake)),
      questions: itens,
    };
  });

  const soma = (k: "total" | "answered" | "correct" | "partial" | "wrong" | "blank" | "points" | "max" | "deducted") => quadrantes.reduce((a, x) => a + x[k], 0);
  const points = soma("points"), max = soma("max"), answered = soma("answered"), total = soma("total");
  // nota final quando há lançamento do professor: nos temas lançados vale o percentual dele; nos demais, os pontos do aluno
  const comLancamento = quadrantes.some((x) => x.teacherGrade);
  const efetivos = quadrantes.reduce((a, x) => a + (x.teacherGrade ? (x.teacherGrade.pct * x.max) / 100 : x.points), 0);
  return {
    header: {
      schoolName: await getSetting("school_name", ""),
      schoolLines: (await getSetting("report_school_lines", "")).split("\n").map((l) => l.trim()).filter(Boolean),
      logoLeft: await getSetting("report_logo_left", ""), logoRight: await getSetting("report_logo_right", ""),
      teacherName: (await getSetting("teacher_name", "")) || ((await one<{ name: string }>("SELECT name FROM teachers WHERE id=$1", [teacherId]))?.name ?? ""),
    },
    student: { id: s.id, name: s.full_name, className: s.class_name, grade: s.grade, demo: !!s.is_demo },
    issuedAt: new Date().toISOString(),
    content: temas.map((t) => ({ title: t.title, topics: t.topics })),
    skills: habilidadesDe(questoes.map((x) => x.bncc)),
    totals: {
      total, answered, correct: soma("correct"), partial: soma("partial"), wrong: soma("wrong"), blank: soma("blank"), points, max, deducted: soma("deducted"),
      pct: answered ? Math.round((points * 100) / max) : null,
      grade: comLancamento ? notaDecimal(efetivos, max) : answered ? notaDecimal(points, max) : null,
      teacher: comLancamento,
      complete: answered === total && quadrantes.every((x) => x.status === "completed"),
    },
    quadrants: quadrantes,
  };
}
