"use client";
import { useState } from "react";
import { apiFetch, useApi } from "@/components/ui";

type Tema = { assessmentId: number; sort: number; title: string; completed: boolean; pct: number | null; note: string | null };

/** Nota dada pelo professor para temas que o estudante não concluiu. Não responde nada em nome dele. */
export default function NotaProfessor({ id, onChange }: { id: string; onChange: () => void }) {
  const url = `/api/admin/students/${id}/teacher-grade`;
  const { data, reload } = useApi<Tema[]>(url);
  const [pct, setPct] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  if (!data) return null;
  const open = data.filter((t) => !t.completed);
  const graded = open.filter((t) => t.pct !== null);
  if (!open.length) return null;

  async function run(method: "POST" | "DELETE", body: unknown, done: string) {
    setBusy(true); setMsg(null);
    try { await apiFetch(url, { method, body }); await reload(); onChange(); setMsg({ text: done }); }
    catch (e) { setMsg({ text: (e as Error).message, bad: true }); }
    setBusy(false);
  }

  return (
    <section className="card no-print space-y-3" aria-labelledby="nota-prof">
      <div>
        <h2 id="nota-prof" className="font-display text-xl font-extrabold">Nota lançada pelo professor</h2>
        <p className="text-sm text-slate-600">Vale para os {open.length} tema(s) não concluído(s). Aparece identificada como sua no ranking e no relatório; não cria respostas do estudante, que pode fazer as atividades depois.</p>
      </div>
      {graded.length > 0 && <ul className="text-sm font-semibold">{graded.map((t) => <li key={t.assessmentId}>Tema {t.sort} — {t.title}: {t.pct}%{t.note ? ` (${t.note})` : ""}</li>)}</ul>}
      <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => {
        e.preventDefault();
        if (confirm(`Lançar ${pct}% como nota do professor em ${open.length} tema(s)?`)) run("POST", { pct: Number(pct), note }, "Nota lançada.");
      }}>
        <label className="text-sm font-bold">Nota (%)<input className="input mt-1 block w-28" type="number" min={0} max={100} step={1} required value={pct} onChange={(e) => setPct(e.target.value)} /></label>
        <label className="min-w-56 flex-1 text-sm font-bold">Observação que sai no relatório (opcional)<input className="input mt-1 block w-full" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex.: avaliação feita em sala" /></label>
        <button className="btn btn-primary btn-sm" type="submit" disabled={busy}>Lançar nota</button>
        {graded.length > 0 && <button className="btn btn-ghost btn-sm" type="button" disabled={busy} onClick={() => { if (confirm("Desfazer a nota lançada?")) run("DELETE", undefined, "Lançamento desfeito."); }}>Desfazer</button>}
      </form>
      <p role="status" className={`text-sm font-bold ${msg?.bad ? "text-rose-800" : "text-emerald-900"}`}>{msg?.text}</p>
    </section>
  );
}
