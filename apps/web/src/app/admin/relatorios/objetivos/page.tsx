"use client";
import { useApi } from "@/components/ui";
import { OBJETIVOS, type TemaObj } from "@/features/objetivos/dados.gerado";
import "../../reports-theme.css";
import RelatoriosAbas from "../Abas";
import { useNomePdf } from "@/lib/useNomePdf";

const TIPO = { choice: "Escolher uma resposta", multi: "Marcar várias", order: "Colocar em ordem" } as const;
const NIVEIS = ["Lembrar", "Compreender", "Aplicar", "Analisar", "Avaliar", "Criar"] as const;
const NIVEL_TEXTO: Record<(typeof NIVEIS)[number], string> = {
  Lembrar: "reconhecer a informação ou o direito envolvido",
  Compreender: "explicar a ideia com as próprias palavras e relacioná-la ao dia a dia",
  Aplicar: "usar o conceito ou o cálculo numa situação concreta",
  Analisar: "comparar alternativas, dados ou indícios e separar o que é relevante",
  Avaliar: "julgar uma decisão ou afirmação com critérios",
  Criar: "propor um plano ou protocolo próprio",
};
const COMPETENCIA: Record<string, string> = { "2": "Pensamento científico, crítico e criativo", "5": "Cultura digital", "7": "Argumentação", "10": "Responsabilidade e cidadania" };

const todos = (ts: TemaObj[]) => ts.flatMap((t) => t.desafios);
const contar = (ts: TemaObj[], f: (d: ReturnType<typeof todos>[number]) => string) => {
  const m = new Map<string, number>(); for (const d of todos(ts)) m.set(f(d), (m.get(f(d)) ?? 0) + 1); return m;
};
const unicos = (ts: TemaObj[], k: "codigos" | "competencias") => [...new Set(ts.flatMap((t) => t[k]))];
const PTS_TEMA = 240;

function Serie({ ano, temas, resumo }: { ano: string; temas: TemaObj[]; resumo: string }) {
  return (
    <section className="space-y-4">
      <div className="card"><h2 className="card-title font-display text-xl font-extrabold">{ano}</h2><p className="mt-1 text-sm">{resumo}</p></div>
      {temas.map((t, i) => (
        <div key={t.slug} className="card break-inside-avoid">
          <div className="card-header !mb-2">
            <div>
              <h3 className="card-title font-display text-lg font-extrabold">Tema {i + 1} — {t.titulo}</h3>
              <p className="card-subtitle text-sm text-slate-600">{t.subtitulo}</p>
            </div>
          </div>
          <p className="text-sm"><b>Conteúdos:</b> {t.topicos.join(" · ")}</p>
          <p className="text-sm"><b>Habilidades e competências indicadas:</b> {[...t.codigos, ...t.competencias.map((c) => `Competência geral ${c}`)].join(" · ") || "—"}</p>
          <div className="mt-2 overflow-x-auto" tabIndex={0}>
            <table className="w-full min-w-[560px] text-sm">
              <thead><tr className="border-b"><th className="th">Desafio</th><th className="th">Assunto</th><th className="th">Nível de raciocínio</th><th className="th">Formato</th><th className="th">O que avalia</th></tr></thead>
              <tbody>{t.desafios.map((d) => (
                <tr key={d.n} className="border-b last:border-0"><td className="td font-bold">{d.n}</td><td className="td">{d.assunto}</td><td className="td">{d.nivel}</td><td className="td">{TIPO[d.tipo]}</td><td className="td">{d.avalia}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      ))}
    </section>
  );
}

export default function Page() {
  const { data: cfg } = useApi<{ schoolName: string; teacherName: string }>("/api/admin/settings");
  const { s7, s8 } = OBJETIVOS;
  const n7 = todos(s7).length, n8 = todos(s8).length;
  const nivel7 = contar(s7, (d) => d.nivel), nivel8 = contar(s8, (d) => d.nivel);
  const tipo7 = contar(s7, (d) => d.tipo), tipo8 = contar(s8, (d) => d.tipo);
  const hoje = new Date().toLocaleDateString("pt-BR");
  useNomePdf("Financity - Relatório dos objetivos do sistema");
  return (
    <div className="rt space-y-5">
      <RelatoriosAbas />
      <div className="no-print flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-3xl font-extrabold">Relatório dos objetivos do sistema</h1><p className="text-slate-600">Para que o Financity existe, o que ele avalia e como isso se organiza no 7º e no 8º ano.</p></div>
        <button className="btn btn-primary btn-sm" onClick={() => window.print()}>Exportar PDF</button>
      </div>
      <p className="no-print text-xs text-slate-600">PDF: na janela de impressão, escolha “Salvar como PDF”.</p>
      <article className="space-y-5 print:space-y-4">
        <header className="card border-b pb-3">
          <p className="text-sm font-bold text-slate-600">{cfg?.schoolName || "Escola (configure em Configurações)"} • Prof. {cfg?.teacherName || "—"} • {hoje}</p>
          <h1 className="font-display text-2xl font-extrabold">Financity — Relatório dos objetivos do sistema</h1>
          <p className="text-sm">Séries: <b>7º ano</b> e <b>8º ano</b> • Componente: Educação Financeira (tema transversal)</p>
        </header>

        <section className="card">
          <h2 className="card-title font-display text-lg font-extrabold">1. Para que o sistema existe</h2>
          <p className="mt-2 text-sm">O Financity é um jogo de Educação Financeira para o 7º e o 8º ano. Ele transforma situações do dia a dia (uma compra com defeito, uma promoção, uma mensagem suspeita, um extrato bancário) em <b>desafios de decisão</b>. Em vez de pedir que o aluno decore regras, ele propõe pensar, escolher e perceber o que cada escolha provoca.</p>
          <p className="mt-2 text-sm">Para o professor, o sistema serve como <b>instrumento de diagnóstico e de retomada</b>: mostra, por desafio e por aluno, o que a turma já domina e o que precisa ser retomado em aula. Não substitui a avaliação da escola; complementa-a com dados de raciocínio.</p>
        </section>

        <section className="card">
          <h2 className="card-title font-display text-lg font-extrabold">2. Objetivos pedagógicos</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            <li><b>Decidir com consciência:</b> planejar o dinheiro, distinguir desejo de necessidade e comparar custos antes de comprar ou parcelar.</li>
            <li><b>Usar a matemática no cotidiano:</b> porcentagens, descontos e acréscimos, leitura de extratos, faturas, tabelas e gráficos.</li>
            <li><b>Pensar criticamente:</b> reconhecer apelos de publicidade, indícios de golpe e limites de uma informação ou de um gráfico.</li>
            <li><b>Agir com ética e cidadania:</b> conhecer direitos e deveres do consumidor, valorizar a transparência e respeitar a privacidade de si e dos outros.</li>
            <li><b>Cuidar da segurança digital:</b> proteger dados, senhas e códigos e saber reagir depois de uma tentativa de golpe.</li>
            <li><b>Dar retorno ao aluno sem punir:</b> não existe “reprovado”; quem fica no início da escala é convidado a conversar com o professor e tentar de novo.</li>
          </ul>
        </section>

        <section className="card">
          <h2 className="card-title font-display text-lg font-extrabold">3. O que o sistema avalia</h2>
          <p className="mt-2 text-sm">Cada tema tem <b>8 desafios de {PTS_TEMA / 8} pontos</b> ({PTS_TEMA} pontos por tema; {PTS_TEMA * 4} nos quatro temas de cada série). A avaliação olha para <b>como o aluno raciocina</b>, não só se acertou:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            <li><b>Nível de raciocínio:</b> os desafios sobem de “lembrar” até “criar”, como mostra a tabela abaixo.</li>
            <li><b>Escolha com graus de acerto:</b> nas questões de escolha, a alternativa correta vale 30, e as demais podem valer 20 (quase certa), 10 (parcial) ou 0, e cada alternativa traz uma explicação.</li>
            <li><b>Três formatos:</b> escolher uma resposta, marcar várias e colocar etapas em ordem.</li>
            <li><b>Dica sem penalidade:</b> o aluno pode pedir ajuda sem perder pontos.</li>
            <li><b>Medalha por aproveitamento:</b> Mestre (92% ou mais), Guardião das Boas Decisões (76%), Aprendiz Financeiro (52%) e Explorador em Desenvolvimento (abaixo disso).</li>
            <li><b>Pontos de retomada:</b> cada desafio registra o que a resposta mostra e o que retomar, e isso alimenta os relatórios da turma.</li>
          </ul>
          <div className="mt-3 overflow-x-auto" tabIndex={0}>
            <table className="w-full min-w-[520px] text-sm">
              <thead><tr className="border-b"><th className="th">Nível de raciocínio</th><th className="th">O aluno precisa…</th><th className="th">7º ano</th><th className="th">8º ano</th></tr></thead>
              <tbody>{NIVEIS.map((n) => (
                <tr key={n} className="border-b last:border-0"><td className="td font-bold">{n}</td><td className="td">{NIVEL_TEXTO[n]}</td><td className="td">{nivel7.get(n) ?? 0} desafios</td><td className="td">{nivel8.get(n) ?? 0} desafios</td></tr>
              ))}</tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <h2 className="card-title font-display text-lg font-extrabold">4. 7º ano e 8º ano lado a lado</h2>
          <div className="mt-2 overflow-x-auto" tabIndex={0}>
            <table className="w-full min-w-[520px] text-sm">
              <thead><tr className="border-b"><th className="th"></th><th className="th">7º ano</th><th className="th">8º ano</th></tr></thead>
              <tbody>
                <tr className="border-b"><td className="td font-bold">Foco</td><td className="td">Ler e controlar o dinheiro: renda, extrato, fatura, compras, porcentagem, metas e gráficos.</td><td className="td">Decidir com responsabilidade: direitos do consumidor, ética, segurança digital e consumo consciente com matemática.</td></tr>
                <tr className="border-b"><td className="td font-bold">Temas</td><td className="td">{s7.map((t) => t.titulo).join("; ")}</td><td className="td">{s8.map((t) => t.titulo).join("; ")}</td></tr>
                <tr className="border-b"><td className="td font-bold">Desafios e pontos</td><td className="td">{n7} desafios · {s7.length * PTS_TEMA} pontos</td><td className="td">{n8} desafios · {s8.length * PTS_TEMA} pontos</td></tr>
                <tr className="border-b"><td className="td font-bold">Formatos</td><td className="td">{[...tipo7].map(([k, v]) => `${TIPO[k as keyof typeof TIPO]}: ${v}`).join(" · ")}</td><td className="td">{[...tipo8].map(([k, v]) => `${TIPO[k as keyof typeof TIPO]}: ${v}`).join(" · ")}</td></tr>
                <tr className="border-b"><td className="td font-bold">Habilidades (BNCC) indicadas</td><td className="td">{unicos(s7, "codigos").join(", ") || "—"}</td><td className="td">{unicos(s8, "codigos").join(", ") || "—"}</td></tr>
                <tr><td className="td font-bold">Competências gerais</td><td className="td">{unicos(s7, "competencias").map((c) => `${c} (${COMPETENCIA[c] ?? ""})`).join(", ") || "—"}</td><td className="td">{unicos(s8, "competencias").map((c) => `${c} (${COMPETENCIA[c] ?? ""})`).join(", ") || "—"}</td></tr>
              </tbody>
            </table>
          </div>
        </section>

        <Serie ano="5. 7º ano — o que cada tema avalia" temas={s7} resumo="Trilha própria do 7º ano, construída a partir das aulas do bimestre. O aluno do 7º só vê os temas da sua série." />
        <Serie ano="6. 8º ano — o que cada tema avalia" temas={s8} resumo="Trilha do 8º ano (Culminância), em que os temas são liberados em ordem: terminou um, abre o próximo." />

        <section className="card">
          <h2 className="card-title font-display text-lg font-extrabold">7. Como usar estes objetivos no painel</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            <li><b>Questões:</b> veja, desafio a desafio, quantos acertaram e o que escolheram, e compare com o que cada desafio avalia.</li>
            <li><b>Relatório da turma:</b> as médias por questão e as recomendações de retomada usam estes mesmos objetivos.</li>
            <li><b>Alunos:</b> a ficha individual mostra o desempenho de cada aluno nos temas.</li>
          </ul>
          <p className="mt-3 rounded-xl bg-amber-50 p-2 text-xs text-amber-900">Observação: os códigos de habilidade BNCC são os indicados pelos autores do conteúdo e pelas aulas; confira-os com a base oficial do MEC antes de usar este relatório em documento da escola. As nomenclaturas dos níveis de raciocínio seguem a taxonomia de Bloom.</p>
        </section>
      </article>
    </div>
  );
}
