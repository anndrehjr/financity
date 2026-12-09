"use client";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { ErrorBox, Spinner, fmt, useApi } from "@/components/ui";
import { AXIS, BAR_RADIUS_H, BAR_RADIUS_V, SERIES, TOOLTIP } from "../../chartTheme";
import "../../reports-theme.css";
import RelatoriosAbas from "../Abas";
import { useNomePdf } from "@/lib/useNomePdf";

type Mod = { sort: number; title: string; max: number; subject: string };
type Theme = { number: number; theme: string; n: number; index: number | null; excellent: number; inadequate: number };
type Analysis = { sort: number; overall: number | null; themes: Theme[]; hardest: Theme | null; easiest: Theme | null; note: string };
type Agg = {
  registered: number;
  modules: { sort: number; title: string; max: number; registered: number; started: number; completed: number; inProgress: number; notStarted: number; avgPointsCompleted: number | null; avgPctCompleted: number | null; avgPointsStarted: number | null; avgPctStarted: number | null }[];
  total: { registered: number; completedAll: number; startedAny: number; maxTotal: number; avgPoints: number | null; avgPct: number | null;
    ranking: { id: number; name: string; perModule: number[]; points: number; pct: number | null; position: number; classification: { label: string } | null }[] };
  analysis: Analysis[];
  studentsTable: { id: number; name: string; completedAll: boolean; points: number | null; pct: number | null; classification: { label: string } | null; modules: { sort: number; status: "completed" | "in_progress" | null; points: number | null; pct: number | null }[] }[];
};
type R = { title: string; serie: number; generatedAt: string; school: string; teacher: string; anonymous: boolean; modules: Mod[]; groups: (Agg & { classId: number | null; className: string })[]; geral: (Agg & { className: string }) | null; rules: string[] };

const cor = (v: number | null) => (v === null ? "#94a3b8" : v >= 70 ? SERIES[0] : v >= 50 ? SERIES[2] : "#ef4444");
const Titulo = ({ t, s }: { t: string; s?: string }) => <div className="card-header !mb-2"><div><h3 className="card-title font-display text-lg font-extrabold">{t}</h3>{s && <p className="card-subtitle text-sm text-slate-600">{s}</p>}</div></div>;

function Turma({ b, mods }: { b: Agg & { className: string }; mods: Mod[] }) {
  const comparativo = mods.map((m, i) => ({ name: `Módulo ${m.sort}`, assunto: m.title, desempenho: b.analysis[i]?.overall ?? 0, tem: b.analysis[i]?.overall !== null }));
  const piorModulo = [...b.analysis].filter((a) => a.overall !== null).sort((x, y) => x.overall! - y.overall!)[0];
  const participacao = b.modules.map((m) => ({ name: `Módulo ${m.sort}`, Concluíram: m.completed, "Em andamento": m.inProgress, "Não iniciaram": m.notStarted }));
  return (
    <section className="space-y-4">
      <h2 className="font-display text-2xl font-extrabold">{b.className}</h2>

      <div className="card space-y-3">
        <Titulo t="Desempenho da turma em cada módulo" s="Média de aproveitamento nos temas de cada módulo (todos que responderam). Barra vermelha = abaixo de 50%." />
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={comparativo}><CartesianGrid vertical={false} /><XAxis dataKey="name" {...AXIS} /><YAxis domain={[0, 100]} unit="%" {...AXIS} /><Tooltip {...TOOLTIP} formatter={(v) => `${v}%`} />
            <Bar dataKey="desempenho" name="Desempenho" radius={BAR_RADIUS_V} isAnimationActive={false}>{comparativo.map((c, i) => <Cell key={i} fill={cor(c.tem ? c.desempenho : null)} />)}</Bar></BarChart>
        </ResponsiveContainer>
        <p className="text-sm">{piorModulo
          ? <>Módulo com mais dificuldade: <b>Módulo {piorModulo.sort} — {mods.find((m) => m.sort === piorModulo.sort)?.title}</b> ({piorModulo.overall}% de desempenho médio). {piorModulo.note}</>
          : "Ainda não há respostas suficientes para comparar os módulos."}</p>
      </div>

      <div className="card space-y-2">
        <Titulo t="Participação por módulo" s="Quantos alunos concluíram, estão em andamento ou ainda não iniciaram." />
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={participacao}><CartesianGrid vertical={false} /><XAxis dataKey="name" {...AXIS} /><YAxis allowDecimals={false} {...AXIS} /><Tooltip {...TOOLTIP} />
            <Bar dataKey="Concluíram" stackId="a" fill={SERIES[0]} isAnimationActive={false} /><Bar dataKey="Em andamento" stackId="a" fill={SERIES[2]} isAnimationActive={false} /><Bar dataKey="Não iniciaram" stackId="a" fill="#94a3b8" radius={BAR_RADIUS_V} isAnimationActive={false} /></BarChart>
        </ResponsiveContainer>
      </div>

      {mods.map((m, i) => {
        const a = b.analysis[i], mm = b.modules[i];
        return (
          <div key={m.sort} className="card space-y-3 break-inside-avoid">
            <Titulo t={`Módulo ${m.sort}: ${m.title}`} s={m.subject ? `Assunto: ${m.subject}` : undefined} />
            <p className="text-sm">Iniciaram <b>{mm.started}</b> de {mm.registered} alunos • concluíram {mm.completed} • em andamento {mm.inProgress} • não iniciaram {mm.notStarted}. Pontuação média: <b>{fmt(mm.avgPointsStarted)}/{m.max}</b> ({fmt(mm.avgPctStarted, "%")}).</p>
            {a.themes.length === 0 ? <p className="text-slate-600">Nenhum aluno respondeu a este módulo ainda.</p> : (
              <>
                <ResponsiveContainer width="100%" height={Math.max(160, a.themes.length * 38)}>
                  <BarChart data={a.themes.map((t) => ({ name: `Q${t.number} — ${t.theme}`, desempenho: t.index ?? 0, tem: t.index !== null }))} layout="vertical" margin={{ left: 8 }}>
                    <CartesianGrid horizontal={false} /><XAxis type="number" domain={[0, 100]} unit="%" {...AXIS} /><YAxis type="category" dataKey="name" width={190} {...AXIS} /><Tooltip {...TOOLTIP} formatter={(v) => `${v}%`} />
                    <Bar dataKey="desempenho" name="Desempenho" radius={BAR_RADIUS_H} isAnimationActive={false}>{a.themes.map((t, k) => <Cell key={k} fill={cor(t.index)} />)}</Bar>
                  </BarChart>
                </ResponsiveContainer>
                <p className="text-sm font-bold">{a.note}</p>
                {a.easiest && <p className="text-sm">Melhor desempenho: {a.easiest.theme} ({a.easiest.index}%).</p>}
                <div className="overflow-x-auto"><table className="w-full min-w-[460px] text-sm">
                  <thead><tr className="border-b text-left"><th className="th">Tema</th><th className="th">Respostas</th><th className="th">Desempenho</th><th className="th">Pontuação máxima</th><th className="th">Zero ponto</th></tr></thead>
                  <tbody>{a.themes.map((t) => <tr key={t.number} className="border-b last:border-0"><td className="td">Q{t.number} — {t.theme}</td><td className="td">{t.n}</td><td className="td">{fmt(t.index, "%")}</td><td className="td">{t.excellent}</td><td className="td">{t.inadequate}</td></tr>)}</tbody>
                </table></div>
              </>
            )}
          </div>
        );
      })}

      <div className="card space-y-3 break-inside-avoid">
        <Titulo t="Total — alunos que concluíram todos os módulos" />
        <p className="text-sm">Concluíram os {mods.length} módulos: <b>{b.total.completedAll}</b> de {b.total.registered} alunos ({b.total.startedAny} já iniciaram). Média: <b>{fmt(b.total.avgPoints)}/{b.total.maxTotal}</b> ({fmt(b.total.avgPct, "%")}).</p>
        {b.total.ranking.length === 0 ? <p className="text-slate-600">Ainda não há aluno com todos os módulos concluídos.</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-sm">
            <thead><tr className="border-b text-left"><th className="th">#</th><th className="th">Aluno</th>{mods.map((x) => <th key={x.sort} className="th">M{x.sort}</th>)}<th className="th">Total</th><th className="th">%</th><th className="th">Nível</th></tr></thead>
            <tbody>{b.total.ranking.map((r) => <tr key={r.id} className="border-b last:border-0"><td className="td">{r.position}º</td><td className="td">{r.name}</td>{r.perModule.map((p, k) => <td key={k} className="td">{p}</td>)}<td className="td font-bold">{r.points}</td><td className="td">{r.pct}%</td><td className="td">{r.classification?.label}</td></tr>)}</tbody>
          </table></div>
        )}
      </div>

      <div className="card space-y-3">
        <Titulo t="Desempenho de cada aluno" s="Todos os alunos da turma. Em cada módulo: situação e aproveitamento. O total só existe para quem concluiu todos." />
        <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-sm">
          <thead><tr className="border-b text-left"><th className="th">Aluno</th>{mods.map((x) => <th key={x.sort} className="th">Módulo {x.sort}</th>)}<th className="th">Total</th><th className="th">Nível</th></tr></thead>
          <tbody>{b.studentsTable.map((s) => (
            <tr key={s.id} className="border-b last:border-0"><td className="td font-bold">{s.name}</td>
              {s.modules.map((c) => <td key={c.sort} className="td">{c.status === null ? <span className="text-slate-500">Não iniciou</span> : <>{fmt(c.pct, "%")} {c.status === "in_progress" && <span className="text-xs text-amber-700">(em andamento)</span>}</>}</td>)}
              <td className="td font-bold">{s.completedAll ? `${s.points} (${s.pct}%)` : "—"}</td><td className="td">{s.classification?.label ?? "—"}</td></tr>
          ))}</tbody>
        </table></div>
      </div>
    </section>
  );
}

export default function Page() {
  const [cls, setCls] = useState(""); const [anon, setAnon] = useState(false);
  const { data: classes } = useApi<{ id: number; name: string; demo: number }[]>("/api/admin/classes");
  const q = `${cls ? `class=${cls}` : ""}${anon ? `${cls ? "&" : ""}anon=1` : ""}`;
  const { data, error, loading, reload } = useApi<R>(`/api/admin/modules-report${q ? `?${q}` : ""}`);
  const blocos = data ? (data.geral ? [data.geral, ...data.groups] : data.groups) : [];
  useNomePdf(data ? `Financity - Relatório por módulos - ${data.groups.length === 1 ? data.groups[0].className : "Todas as turmas"}${data.anonymous ? " (sem nomes)" : ""}` : "");
  return (
    <div className="rt space-y-5">
      <RelatoriosAbas />
      <div className="no-print flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-3xl font-extrabold">Relatório por módulos</h1><p className="text-slate-600">Como a turma foi em cada módulo, onde houve mais dificuldade e o desempenho de cada aluno. Só alunos reais.</p></div>
        <label className="text-sm font-bold">Turma
          <select className="mt-1 block rounded-xl border-2 border-slate-300 bg-white px-3 py-2" value={cls} onChange={(e) => setCls(e.target.value)}>
            <option value="">Todas as minhas turmas</option>
            {classes?.filter((c) => !c.demo).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
      </div>
      <div className="no-print flex flex-wrap items-center gap-2">
        <button type="button" role="switch" aria-checked={anon} onClick={() => setAnon(!anon)}
          className={`rounded-xl border-2 px-3 py-1.5 text-sm font-bold ${anon ? "border-indigo-950 bg-indigo-950 text-white" : "border-slate-300 bg-white text-slate-800"}`}>
          {anon ? "Nomes ocultos (Aluno 1, 2, 3…) — clique para mostrar" : "Ocultar nomes dos alunos"}
        </button>
        <button className="btn btn-primary btn-sm" onClick={() => window.print()}>Exportar PDF</button>
        <a className="btn btn-ghost btn-sm" href={`/api/admin/export?type=modulos${q ? `&${q}` : ""}`}>CSV por aluno</a>
        <span className="self-center text-xs text-slate-600">O PDF e o CSV saem {anon ? "sem" : "com"} os nomes, conforme o botão.</span>
      </div>
      {loading && !data && <Spinner />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && (
        <article className="space-y-8">
          <header className="card border-b pb-3">
            <p className="text-sm font-bold text-slate-600">{data.school || "Escola"} • Prof. {data.teacher || "—"} • {new Date(data.generatedAt).toLocaleDateString("pt-BR")}</p>
            <h1 className="font-display text-2xl font-extrabold">{data.title}</h1>
            <ul className="mt-1 text-sm">{data.modules.map((m) => <li key={m.sort}><b>Módulo {m.sort}:</b> {m.title}{m.subject ? ` — ${m.subject}` : ""}</li>)}</ul>
            {data.anonymous && <p className="mt-2 inline-block rounded bg-slate-100 px-2 py-0.5 text-sm font-bold">Nomes ocultos: alunos identificados como Aluno 1, 2, 3…</p>}
          </header>
          {blocos.map((b) => <Turma key={b.className} b={b} mods={data.modules} />)}
          <ul className="list-disc pl-5 text-xs text-slate-600">{data.rules.map((r) => <li key={r}>{r}</li>)}</ul>
        </article>
      )}
    </div>
  );
}
