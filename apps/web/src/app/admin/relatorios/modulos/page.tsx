"use client";
import { useState } from "react";
import { ErrorBox, Spinner, fmt, useApi } from "@/components/ui";
import "../../reports-theme.css";
import RelatoriosAbas from "../Abas";

type Mod = { sort: number; title: string; max: number };
type ModStudent = { id: number; name: string; className: string | null; status: "completed" | "in_progress"; points: number; pct: number | null };
type Agg = {
  registered: number;
  modules: (Mod & { registered: number; started: number; completed: number; inProgress: number; notStarted: number; avgPointsCompleted: number | null; avgPctCompleted: number | null; avgPointsStarted: number | null; avgPctStarted: number | null; students: ModStudent[] })[];
  total: { registered: number; completedAll: number; startedAny: number; maxTotal: number; avgPoints: number | null; avgPct: number | null; perModule: { sort: number; avgPoints: number | null; avgPct: number | null }[];
    ranking: { id: number; name: string; className: string | null; perModule: number[]; points: number; pct: number | null; position: number; classification: { label: string } | null }[] };
};
type R = { title: string; serie: number; generatedAt: string; school: string; teacher: string; anonymous: boolean; modules: Mod[]; groups: (Agg & { classId: number | null; className: string })[]; geral: (Agg & { className: string }) | null; rules: string[] };

export default function Page() {
  const [cls, setCls] = useState(""); const [anon, setAnon] = useState(false); const [view, setView] = useState<"total" | number>("total");
  const { data: classes } = useApi<{ id: number; name: string; demo: number }[]>("/api/admin/classes");
  const q = `${cls ? `class=${cls}` : ""}${anon ? `${cls ? "&" : ""}anon=1` : ""}`;
  const { data, error, loading, reload } = useApi<R>(`/api/admin/modules-report${q ? `?${q}` : ""}`);
  const blocos = data ? [...(data.geral ? [data.geral] : []), ...data.groups] : [];
  return (
    <div className="rt space-y-5">
      <RelatoriosAbas />
      <div className="no-print flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-3xl font-extrabold">Relatório por módulos</h1><p className="text-slate-600">Cada módulo (mapa) e o total da turma. Só alunos reais.</p></div>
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
      {data && (
        <div className="no-print flex flex-wrap gap-2" role="tablist" aria-label="Visão">
          {[{ k: "total" as const, l: "Total (concluíram todos)" }, ...data.modules.map((m) => ({ k: m.sort, l: `Módulo ${m.sort}: ${m.title}` }))].map((v) => (
            <button key={String(v.k)} role="tab" aria-selected={view === v.k} onClick={() => setView(v.k)}
              className={`rounded-xl px-3 py-1.5 text-sm font-bold ${view === v.k ? "bg-indigo-950 text-white" : "bg-slate-200 text-slate-800 hover:bg-slate-300"}`}>{v.l}</button>
          ))}
        </div>
      )}
      {loading && !data && <Spinner />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && (
        <article className="space-y-6">
          <header className="card border-b pb-3">
            <p className="text-sm font-bold text-slate-600">{data.school || "Escola"} • Prof. {data.teacher || "—"} • {new Date(data.generatedAt).toLocaleDateString("pt-BR")}</p>
            <h1 className="font-display text-2xl font-extrabold">{data.title}</h1>
            {data.anonymous && <p className="mt-1 inline-block rounded bg-slate-100 px-2 py-0.5 text-sm font-bold">Nomes ocultos: alunos identificados como Aluno 1, 2, 3…</p>}
          </header>
          {blocos.map((b) => {
            const m = view === "total" ? null : b.modules.find((x) => x.sort === view);
            return (
              <section key={b.className} className="card space-y-3">
                <h2 className="font-display text-xl font-extrabold">{b.className}</h2>
                {view === "total" ? (
                  <>
                    <p className="text-sm">Concluíram todos os módulos: <b>{b.total.completedAll}</b> de {b.total.registered} alunos ({b.total.startedAny} já iniciaram). Média: <b>{fmt(b.total.avgPoints)}/{b.total.maxTotal}</b> ({fmt(b.total.avgPct, "%")}).</p>
                    {b.total.ranking.length === 0 ? <p className="text-slate-600">Ainda não há aluno com todos os módulos concluídos.</p> : (
                      <div className="overflow-x-auto"><table className="w-full text-sm">
                        <thead><tr className="text-left"><th>#</th><th>Aluno</th>{data.modules.map((x) => <th key={x.sort}>M{x.sort}</th>)}<th>Total</th><th>%</th><th>Nível</th></tr></thead>
                        <tbody>{b.total.ranking.map((r) => (
                          <tr key={r.id} className="border-t"><td>{r.position}º</td><td>{r.name}</td>{r.perModule.map((p, i) => <td key={i}>{p}</td>)}<td className="font-bold">{r.points}</td><td>{r.pct}%</td><td>{r.classification?.label}</td></tr>
                        ))}</tbody>
                      </table></div>
                    )}
                  </>
                ) : m && (
                  <>
                    <p className="text-sm">Iniciaram: <b>{m.started}</b> de {m.registered} • concluíram {m.completed} • em andamento {m.inProgress} • não iniciaram {m.notStarted}. Média dos concluídos: <b>{fmt(m.avgPointsCompleted)}/{m.max}</b> ({fmt(m.avgPctCompleted, "%")}).</p>
                    {m.students.length === 0 ? <p className="text-slate-600">Nenhum aluno iniciou este módulo.</p> : (
                      <div className="overflow-x-auto"><table className="w-full text-sm">
                        <thead><tr className="text-left"><th>Aluno</th><th>Situação</th><th>Pontos</th><th>%</th></tr></thead>
                        <tbody>{m.students.map((s) => (
                          <tr key={s.id} className="border-t"><td>{s.name}</td><td>{s.status === "completed" ? "Concluído" : "Em andamento"}</td><td>{s.points}/{m.max}</td><td>{fmt(s.pct, "%")}</td></tr>
                        ))}</tbody>
                      </table></div>
                    )}
                  </>
                )}
              </section>
            );
          })}
          <ul className="list-disc pl-5 text-xs text-slate-600">{data.rules.map((r) => <li key={r}>{r}</li>)}</ul>
        </article>
      )}
    </div>
  );
}
