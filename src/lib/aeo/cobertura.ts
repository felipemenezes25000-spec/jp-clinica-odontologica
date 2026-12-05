/**
 * Mapa de cobertura das perguntas de docs/auditoria/aeo-perguntas.json:
 * para cada pergunta, o que o SITE responde hoje. Sem imports com "@/".
 *
 * Critério: RESPONDIDA só quando uma página existente responde a pergunta
 * (título de artigo ou FAQ equivalente); PARCIAL quando a página trata o
 * tema sem responder exatamente; LACUNA quando não há página (insumo de
 * conteúdo, sujeito à revisão da responsável técnica); BLOQUEADA PELA CLÍNICA
 * quando a resposta depende de informação ou decisão da clínica (nunca
 * inventar); AGUARDA REVISÃO quando há rascunho sem aprovação; NÃO APLICÁVEL
 * quando a pergunta não é do site público.
 */
import type { TipoConsulta } from "./classificar.ts";

export const COBERTURAS = [
  "RESPONDIDA",
  "PARCIAL",
  "LACUNA",
  "AGUARDA REVISÃO",
  "BLOQUEADA PELA CLÍNICA",
  "NÃO APLICÁVEL",
] as const;
export type Cobertura = (typeof COBERTURAS)[number];

export const ESTAGIOS = [
  "descoberta",
  "informação",
  "comparação",
  "consideração",
  "decisão",
  "agendamento",
  "pós-atendimento",
] as const;

export type PerguntaAeo = {
  estagio: string;
  tipo: TipoConsulta;
  pergunta: string;
  /** O texto nomeia um lugar: só então declaramos localização à plataforma. */
  localizada: boolean;
  cobertura: Cobertura;
  /** URL canônica que existe em public/sitemap.xml, ou null. */
  paginaAlvo: string | null;
  observacao: string;
  /** Só no conjunto benchmark: grupo temático (ver conjuntos.ts). */
  grupo?: string;
  /** Só no benchmark: região a declarar/filtrar; null = pergunta sem local. */
  regiao?: string | null;
};

export function resumirCobertura(perguntas: readonly PerguntaAeo[]): Record<Cobertura, number> {
  const saida = Object.fromEntries(COBERTURAS.map((c) => [c, 0])) as Record<Cobertura, number>;
  for (const p of perguntas) saida[p.cobertura]++;
  return saida;
}

const SITE = "https://www.jpclinicaodontologica.com.br";
const curto = (u: string | null) => (u === null ? "—" : u.replace(SITE, "") || "/");
// A barra invertida primeiro: senão uma "\" do texto antes de "|" anularia o escape da barra.
const celula = (s: string) => s.replace(/\\/gu, "\\\\").replace(/\|/gu, "\\|");

/** Tabela Markdown para docs/auditoria/AEO-GEO-MONITORAMENTO.md. */
export function tabelaCobertura(perguntas: readonly PerguntaAeo[]): string {
  const resumo = resumirCobertura(perguntas);
  const cab = ["| Estado | Perguntas |", "| --- | ---: |"];
  const linhasResumo = COBERTURAS.map((c) => `| ${c} | ${String(resumo[c])} |`);
  const detalhe = [
    "| # | Tipo | Estágio | Pergunta | Cobertura | Página-alvo | Observação |",
    "| ---: | --- | --- | --- | --- | --- | --- |",
    ...perguntas.map(
      (p, i) =>
        `| ${String(i + 1)} | ${p.tipo} | ${p.estagio} | ${celula(p.pergunta)} | ${p.cobertura} | ${curto(p.paginaAlvo)} | ${celula(p.observacao)} |`,
    ),
  ];
  return [...cab, ...linhasResumo, "", ...detalhe].join("\n");
}
