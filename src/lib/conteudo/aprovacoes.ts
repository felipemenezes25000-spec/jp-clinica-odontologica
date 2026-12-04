/**
 * REGISTRO DE APROVAÇÕES CLÍNICAS — quem aprovou qual VERSÃO de qual texto.
 *
 * É a única coisa que publica um artigo. Cada linha diz: a cirurgiã-dentista X
 * (CRO Y) aprovou, na data Z, o texto `slug` exatamente na versão `versao`
 * (versao.ts). `ARTIGOS` só inclui rascunho cuja versão atual tem linha aqui.
 *
 * SÓ ACRESCENTAR. Não apague nem edite linha antiga: ela é o histórico de quem
 * aprovou o quê. Texto revisado de novo ganha linha nova, com a versão nova.
 *
 * Para registrar uma aprovação:
 *   1. `node scripts/exportar-rascunhos.mjs` gera o documento de revisão com a
 *      versão de cada texto.
 *   2. A revisora devolve, por escrito, nome completo, CRO, data e a versão.
 *   3. Acrescente a linha aqui com `origem` dizendo onde a aprovação está
 *      guardada. Nunca registre aprovação que não aconteceu.
 *
 * Sem imports com "@/" para o script de exportação ler direto pelo Node.
 */
export type Aprovacao = {
  slug: string;
  /** `versaoDoTexto` do texto aprovado. */
  versao: string;
  /** Nome exatamente como em jp.ts (ou o da revisora externa). */
  revisor: string;
  /** Registro no conselho, como a revisora informou. */
  registro: string;
  /** Revisora de fora da equipe da clínica. */
  externa?: boolean;
  /** ISO AAAA-MM-DD — dia da aprovação desta versão. */
  aprovadoEm: string;
  /** ISO AAAA-MM-DD — primeira publicação do artigo (não muda nas revisões). */
  publicadoEm: string;
  /** Onde a aprovação está registrada, para auditoria. */
  origem: string;
};

const RT_03_12_2026 = {
  revisor: "Dra. Juliana Pelisser Barbosa",
  registro: "CROSP 75.159",
  aprovadoEm: "2026-12-03",
  publicadoEm: "2026-12-03",
  origem:
    "Aprovação sem alterações pela responsável técnica, informada pelo Felipe em 03/12/2026 (PR #18).",
} as const;

export const APROVACOES: readonly Aprovacao[] = [
  { slug: "tratamento-de-canal", versao: "1355e256ba727f", ...RT_03_12_2026 },
  { slug: "gengiva-sangrando", versao: "1bb10f14993a76", ...RT_03_12_2026 },
  { slug: "siso-precisa-extrair", versao: "175ad75d96fa61", ...RT_03_12_2026 },
  { slug: "dentadura-ou-protocolo", versao: "065737bf7be34f", ...RT_03_12_2026 },
  { slug: "dor-na-mandibula-dtm", versao: "0c51520bf8f734", ...RT_03_12_2026 },
];
