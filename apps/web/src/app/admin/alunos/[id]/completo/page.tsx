"use client";
import Link from "next/link";
import { use, useEffect } from "react";
import { ErrorBox, Spinner, fmt, useApi } from "@/components/ui";
import "./folha.css";

type Resultado = "acerto" | "parcial" | "erro" | "sem_resposta";
type Questao = { number: number; title: string; theme: string; scenario: string; prompt: string; kind: "choice" | "multi" | "order"; answer: string[]; points: number | null; max: number; result: Resultado };
type Quadrante = {
  number: number; title: string; subtitle: string; status: "completed" | "in_progress" | "not_started";
  teacherGrade: { pct: number; note: string; date: string } | null;
  total: number; answered: number; correct: number; partial: number; wrong: number; blank: number;
  points: number; max: number; deducted: number; pct: number | null; level: string | null; strengths: string[]; retake: string[]; questions: Questao[];
};
type R = {
  header: { schoolName: string; schoolLines: string[]; logoLeft: string; logoRight: string; teacherName: string };
  student: { id: number; name: string; className: string; grade: number; demo: boolean };
  issuedAt: string; content: { title: string; topics: string[] }[]; skills: string[];
  totals: { total: number; answered: number; correct: number; partial: number; wrong: number; blank: number; points: number; max: number; deducted: number; pct: number | null; grade: number | null; teacher: boolean; complete: boolean };
  quadrants: Quadrante[];
};

const RESULTADO: Record<Resultado, { nome: string; sigla: string }> = {
  acerto: { nome: "Acerto", sigla: "A" }, parcial: { nome: "Parcial", sigla: "P" }, erro: { nome: "Erro", sigla: "E" }, sem_resposta: { nome: "Sem resposta", sigla: "–" },
};
const SITUACAO = { completed: "Concluído", in_progress: "Em andamento", not_started: "Não iniciado" };
const decimal = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const n = (v: number, um: string, varios: string) => <><b>{v}</b> {v === 1 ? um : varios}</>;
const dataBR = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error, loading, reload } = useApi<R>(`/api/admin/students/${id}/full-report`);
  // o nome sugerido pelo navegador para o PDF é o título da página
  useEffect(() => {
    if (!data) return;
    const antes = document.title;
    document.title = `Relatório - ${data.student.name}`;
    return () => { document.title = antes; };
  }, [data]);

  const voltar = <Link href={`/admin/alunos/${id}`} className="btn btn-ghost btn-sm">← Voltar ao estudante</Link>;
  if (loading && !data) return <Spinner />;
  if (error) return <div className="space-y-3"><div className="no-print">{voltar}</div><ErrorBox message={error} onRetry={reload} /></div>;
  if (!data) return null;
  const { header: h, student: s, totals: t } = data;

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center gap-2">
        {voltar}
        <button className="btn btn-primary btn-sm" onClick={() => window.print()}>Imprimir / salvar PDF</button>
        <span className="text-xs">Na janela de impressão, escolha “Salvar como PDF”, papel A4.</span>
      </div>
      {!t.complete && !t.teacher && <p className="no-print rounded-2xl border-2 border-amber-300 bg-amber-50 p-3 text-sm font-semibold text-amber-900">Atividade incompleta: {t.answered} de {t.total} questões respondidas. Questão sem resposta conta zero na nota.</p>}

      <article className="folha">
        {/* na impressão: moldura em todas as páginas; o cabeçalho e o rodapé vazios da tabela guardam o respiro em cada quebra */}
        <div className="moldura" aria-hidden="true" />
        <table className="paginas" role="presentation"><thead aria-hidden="true"><tr><td><div className="respiro" /></td></tr></thead><tfoot aria-hidden="true"><tr><td><div className="respiro" /></td></tr></tfoot><tbody><tr><td>
        <header>
          <div className="topo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {h.logoLeft ? <img src={h.logoLeft} alt="Brasão do Estado de São Paulo" /> : <span />}
            <div className="escola">
              <strong>{h.schoolName || "Escola (configure em Configurações)"}</strong>
              {h.schoolLines.map((l) => <div key={l}>{l}</div>)}
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {h.logoRight ? <img src={h.logoRight} alt="Logotipo da escola" /> : <span />}
          </div>
          <div className="campos">
            <div className="linha">
              <span className="estica"><b>Estudante:</b><span className="preenchido">{s.name}</span></span>
              <span><b>Nº</b> <span className="preenchido vazio">&nbsp;</span></span>
            </div>
            <div className="linha">
              <span><b>Turma:</b> {s.grade}º Ano</span>
              <span><b>Professor:</b> {h.teacherName || "—"}</span>
              <span><b>Data:</b> <span className="preenchido">{dataBR(data.issuedAt)}</span></span>
            </div>
            <div className="linha">
              <b>Atividade Avaliativa - Educação financeira</b>
              <span><b>Nota{t.teacher ? " (lançada pelo professor)" : !t.complete && t.grade !== null ? " (parcial)" : ""}:</b> <span className="preenchido nota">{t.grade === null ? "—" : decimal(t.grade)}</span></span>
            </div>
            <div><b>Conteúdo:</b> {data.content.map((c) => `${c.title} (${c.topics.join(", ")})`).join("; ")}.</div>
            <div><b>Habilidades/Competências:</b> {data.skills.length ? `${data.skills.join(". ")}.` : "Não registradas nas questões."}</div>
          </div>
          {s.demo && <p className="miudo"><b>DADOS DE DEMONSTRAÇÃO (fictícios)</b></p>}
        </header>

        <div className="resumo">
          <span><b>{t.answered}/{t.total}</b> respondidas</span>
          <span>{n(t.correct, "acerto", "acertos")}</span>
          <span>{n(t.partial, "parcial", "parciais")}</span>
          <span>{n(t.wrong, "erro", "erros")}</span>
          <span><b>{t.blank}</b> sem resposta</span>
          <span><b>{t.points}/{t.max}</b> pontos</span>
          <span><b>{fmt(t.pct, "%")}</b> de aproveitamento</span>
        </div>
        <p className="miudo">Nota de 0 a 10 = aproveitamento nas {t.total} questões dividido por 10 (exemplo: 92% = 9,2). Acerto vale a pontuação total da questão; parcial, parte dela; erro e sem resposta, zero.
          {t.teacher && " Nos quadrantes marcados com nota lançada pelo professor, vale o percentual lançado; ele não representa respostas dadas pelo estudante no sistema."}
          {t.deducted > 0 && ` O total inclui desconto de ${t.deducted} ponto(s) por ocorrência de integridade.`}</p>

        <section>
          <h2>Síntese por quadrante</h2>
          <div className="quadrantes">
            {data.quadrants.map((q) => (
              <div key={q.number} className="quadrante">
                <h3>Quadrante {q.number} — {q.title}</h3>
                <p><b>Cenário:</b> {q.subtitle}</p>
                {q.teacherGrade && <p><b>Nota lançada pelo professor: {q.teacherGrade.pct}%</b> em {dataBR(q.teacherGrade.date)}{q.teacherGrade.note ? `. ${q.teacherGrade.note}` : "."}</p>}
                <p>{n(q.correct, "acerto", "acertos")} · {n(q.partial, "parcial", "parciais")} · {n(q.wrong, "erro", "erros")} · <b>{q.blank}</b> sem resposta</p>
                <p><b>{q.points}/{q.max}</b> pontos{q.pct === null ? "" : ` (${q.pct}%)`} · {SITUACAO[q.status]}{q.level ? ` · Domínio: ${q.level}` : ""}</p>
                <ul className="mapa" aria-label={`Resultado das questões do quadrante ${q.number}`}>
                  {q.questions.map((x) => <li key={x.number} data-r={x.result} aria-label={`Questão ${x.number}: ${RESULTADO[x.result].nome}`}>{x.number} {RESULTADO[x.result].sigla}</li>)}
                </ul>
                {q.answered === 0 ? <p>Sem respostas neste quadrante.</p> : (<>
                  <p><b>Demonstrou:</b> {q.strengths.length ? `${q.strengths.join("; ")}.` : "nenhum ponto com 80% ou mais."}</p>
                  <p><b>Retomar:</b> {q.retake.length ? `${q.retake.join("; ")}.` : "nenhuma questão respondida abaixo de 60%."}</p>
                </>)}
              </div>
            ))}
          </div>
          <p className="miudo">A = acerto · P = parcial · E = erro · – = sem resposta. A síntese descreve apenas esta atividade e deve ser combinada com outras observações do professor.</p>
        </section>

        {data.quadrants.map((q) => (
          <section key={q.number}>
            <h2>Quadrante {q.number} — {q.title}</h2>
            {q.questions.map((x) => (
              <div key={x.number} className="questao">
                <div className="cab">
                  <h3>{x.number}. {x.title} <span style={{ fontWeight: 400 }}>({x.theme})</span></h3>
                  <span className="selo" data-r={x.result}>{RESULTADO[x.result].nome}{x.points === null ? "" : ` · ${x.points}/${x.max}`}</span>
                </div>
                <p><b>Cenário:</b> {x.scenario} {x.prompt}</p>
                {x.answer.length === 0 ? <p><b>Resposta do estudante:</b> não respondida.</p>
                  : x.kind === "choice" ? <p><b>Resposta do estudante:</b> {x.answer[0]}</p>
                    : (<div><b>Resposta do estudante{x.kind === "order" ? " (ordem escolhida)" : " (itens marcados)"}:</b>
                      {x.kind === "order" ? <ol>{x.answer.map((a) => <li key={a}>{a}</li>)}</ol> : <ul>{x.answer.map((a) => <li key={a}>{a}</li>)}</ul>}</div>)}
              </div>
            ))}
          </section>
        ))}
        </td></tr></tbody></table>
      </article>
    </div>
  );
}
