"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ABAS = [
  { href: "/admin/relatorios", label: "Relatório da turma" },
  { href: "/admin/relatorios/modulos", label: "Relatório por módulos" },
  { href: "/admin/relatorios/objetivos", label: "Relatório dos objetivos do sistema" },
];

/** Submenu da área Relatórios (some na impressão). */
export default function RelatoriosAbas() {
  const path = usePathname();
  return (
    <nav aria-label="Relatórios" className="no-print flex flex-wrap gap-2 border-b border-slate-200 pb-3">
      {ABAS.map((a) => {
        const on = path === a.href;
        return (
          <Link key={a.href} href={a.href} aria-current={on ? "page" : undefined}
            className={`rounded-xl px-3 py-1.5 text-sm font-bold transition-colors ${on ? "bg-indigo-950 text-white" : "bg-slate-200 text-slate-800 hover:bg-slate-300"}`}>
            {a.label}
          </Link>
        );
      })}
    </nav>
  );
}
