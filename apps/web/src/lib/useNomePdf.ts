"use client";
import { useEffect } from "react";

/** Ao imprimir / "Salvar como PDF", o navegador usa o título da página como nome do arquivo: troca pelo nome do relatório e devolve depois. */
export function useNomePdf(nome: string) {
  useEffect(() => {
    if (!nome) return;
    let original: string | null = null;
    const antes = () => {
      const data = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
      original ??= document.title;
      document.title = `${nome.replace(/[\/:*?"<>|]+/g, "-")} - ${data}`;
    };
    const depois = () => { if (original !== null) { document.title = original; original = null; } };
    window.addEventListener("beforeprint", antes);
    window.addEventListener("afterprint", depois);
    return () => { depois(); window.removeEventListener("beforeprint", antes); window.removeEventListener("afterprint", depois); };
  }, [nome]);
}
