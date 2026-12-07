// Gera apps/web/src/features/objetivos/dados.gerado.ts a partir do conteúdo real (8º: Culminância; 7º: série 7).
// Uso: cd apps/api && npx tsx scripts/gerar-objetivos.ts   (rode de novo sempre que o conteúdo dos temas mudar)
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { CULMINANCIA } from "../src/content/culminancia.js";
import { SERIE_7 } from "../src/content/serie7.js";
import type { TemaC } from "../src/content/culminancia.js";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const saida = path.join(aqui, "../../web/src/features/objetivos/dados.gerado.ts");

const habilidades = (t: TemaC) => {
  const cod = new Set<string>(); const cg = new Set<string>();
  for (const q of t.questions) {
    for (const m of q.bncc.match(/EF\d{2}[A-Z]{2}\d{2}/g) ?? []) cod.add(m);
    for (const m of q.bncc.matchAll(/[Cc]ompet[êe]ncias? gerais? ([\d, e]+)/g)) for (const n of m[1].match(/\d+/g) ?? []) cg.add(n);
  }
  return { codigos: [...cod], competencias: [...cg].sort((a, b) => Number(a) - Number(b)) };
};
const tema = (t: TemaC) => ({
  slug: t.slug, titulo: t.title, subtitulo: t.subtitle, topicos: t.topics, ...habilidades(t),
  desafios: t.questions.map((q) => ({ n: q.number, tipo: q.kind, nivel: q.bloom, assunto: q.theme, avalia: q.strength, retomar: q.retake })),
});
const dados = {
  s7: SERIE_7.filter((t) => !t.rascunho).map(tema),
  s8: CULMINANCIA.map(tema),
};
const nota = "// ARQUIVO GERADO por apps/api/scripts/gerar-objetivos.ts — não edite à mão.\n";
fs.writeFileSync(saida, `${nota}export type DesafioObj = { n: number; tipo: "choice" | "multi" | "order"; nivel: string; assunto: string; avalia: string; retomar: string };\nexport type TemaObj = { slug: string; titulo: string; subtitulo: string; topicos: string[]; codigos: string[]; competencias: string[]; desafios: DesafioObj[] };\nexport const OBJETIVOS: { s7: TemaObj[]; s8: TemaObj[] } = ${JSON.stringify(dados, null, 2)};\n`);
console.log("gerado:", saida, "7º:", dados.s7.length, "temas; 8º:", dados.s8.length, "temas");
