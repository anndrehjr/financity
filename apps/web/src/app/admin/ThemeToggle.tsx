"use client";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const KEY = "fc_admin_theme";
type Theme = "dark" | "light";

/** Interruptor claro/escuro do painel: botão redondo só com ícone (sol no escuro, lua no claro).
 *  A escolha fica salva neste navegador; na 1ª vez segue o tema do sistema. */
export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);

  // o layout já aplicou o tema antes de a página aparecer (script inline); aqui só lemos o que está valendo
  useEffect(() => {
    const t = document.getElementById("admin-root")?.getAttribute("data-theme");
    setTheme(t === "dark" ? "dark" : "light");
  }, []);

  function toggle() {
    const root = document.getElementById("admin-root");
    const next: Theme = theme === "dark" ? "light" : "dark";
    // a classe liga a transição suave só durante a troca (não pesa o resto do tempo)
    root?.classList.add("theme-anim");
    root?.setAttribute("data-theme", next);
    window.setTimeout(() => root?.classList.remove("theme-anim"), 400);
    try { localStorage.setItem(KEY, next); } catch { /* armazenamento indisponível: vale só nesta página */ }
    setTheme(next);
  }

  const dark = theme === "dark";
  const label = dark ? "Ativar modo claro" : "Ativar modo escuro";
  return (
    <button type="button" onClick={toggle} aria-pressed={dark} disabled={theme === null}
      aria-label={label} title={label}
      className="theme-toggle relative inline-flex h-9 w-9 items-center justify-center rounded-full bg-indigo-800 text-white transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
      <Sun aria-hidden="true" className={`theme-icon absolute h-[18px] w-[18px] ${dark ? "is-on" : ""}`} />
      <Moon aria-hidden="true" className={`theme-icon absolute h-[18px] w-[18px] ${dark ? "" : "is-on"}`} />
    </button>
  );
}
