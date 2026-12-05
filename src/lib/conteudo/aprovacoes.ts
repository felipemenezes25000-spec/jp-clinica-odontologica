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

const RT_04_12_2026 = {
  revisor: "Dra. Juliana Pelisser Barbosa",
  registro: "CROSP 75.159",
  aprovadoEm: "2026-12-04",
  publicadoEm: "2026-12-04",
  origem:
    "Aprovação dos rascunhos pela responsável técnica, informada pelo Felipe no chat em 04/12/2026.",
} as const;

/**
 * Mesma aprovação da RT (04/12/2026), mais a confirmação das respostas que
 * dependiam da clínica, informada pelo Felipe no chat no mesmo dia. Publica,
 * sem mudar uma palavra, o que estava retido só à espera da clínica.
 */
const RT_E_CLINICA_04_12_2026 = {
  ...RT_04_12_2026,
  origem:
    "Texto aprovado pela responsável técnica e respostas da clínica aprovadas, informado pelo Felipe no chat em 04/12/2026.",
} as const;

/**
 * Lote de 04/12/2026 (trilha K, AEO-03): os cinco textos que estavam em
 * em-revisao.ts, aprovados sem alterações nas versões do documento de revisão.
 */
const RT_05_12_2026 = {
  revisor: "Dra. Juliana Pelisser Barbosa",
  registro: "CROSP 75.159",
  aprovadoEm: "2026-12-05",
  publicadoEm: "2026-12-05",
  origem:
    "Aprovação dos cinco rascunhos pela responsável técnica, informada pelo Felipe no chat em 05/12/2026.",
} as const;

export const APROVACOES: readonly Aprovacao[] = [
  { slug: "tratamento-de-canal", versao: "1355e256ba727f", ...RT_03_12_2026 },
  { slug: "gengiva-sangrando", versao: "1bb10f14993a76", ...RT_03_12_2026 },
  { slug: "siso-precisa-extrair", versao: "175ad75d96fa61", ...RT_03_12_2026 },
  { slug: "dentadura-ou-protocolo", versao: "065737bf7be34f", ...RT_03_12_2026 },
  { slug: "dor-na-mandibula-dtm", versao: "0c51520bf8f734", ...RT_03_12_2026 },
  { slug: "dor-de-dente-a-noite", versao: "09969b8ebf137b", ...RT_04_12_2026 },
  { slug: "mau-halito-gengiva", versao: "020e6f77f9d055", ...RT_04_12_2026 },
  { slug: "ranger-os-dentes-bruxismo", versao: "1314760378713f", ...RT_04_12_2026 },
  { slug: "boca-seca-carie", versao: "1d5be1eb54babf", ...RT_04_12_2026 },
  { slug: "gestante-no-dentista", versao: "0ff50f942efe43", ...RT_04_12_2026 },
  { slug: "carie-no-dente-de-leite", versao: "0bf31f8fb76a8c", ...RT_04_12_2026 },
  { slug: "quanto-custa-implante-dentario", versao: "0340f1e9f41596", ...RT_04_12_2026 },
  { slug: "como-saber-se-um-dentista-e-bom", versao: "080c7a83d6f4f3", ...RT_04_12_2026 },
  {
    slug: "clareamento-caseiro-ou-no-consultorio",
    versao: "0d954d74ae6a0d",
    ...RT_E_CLINICA_04_12_2026,
  },
  { slug: "implante-dentario-como-funciona-e-dor", versao: "071040cf1fe065", ...RT_05_12_2026 },
  { slug: "cuidados-depois-do-implante-dentario", versao: "03a7c8f49ae04f", ...RT_05_12_2026 },
  { slug: "dente-sensivel-ao-gelado", versao: "078c837461b35a", ...RT_05_12_2026 },
  { slug: "dente-amarelado-e-clareamento", versao: "0481c54299d314", ...RT_05_12_2026 },
  { slug: "retracao-gengival-tem-tratamento", versao: "0df737e81a5a6b", ...RT_05_12_2026 },
];

/**
 * Aprovações de BLOCOS de texto que não são artigos: perguntas de tratamento,
 * perguntas da FAQ do site e o texto da página de urgência. Não publicam nada
 * (quem publica é o próprio jp.ts ou urgencia.ts); são só o histórico de quem
 * aprovou o quê, com o que foi publicado e o que ficou de fora. Só acrescentar.
 * `perguntas` conta as perguntas publicadas do bloco, não as do rascunho.
 */
export type AprovacaoDeBloco = {
  bloco: string;
  /** Perguntas publicadas do bloco (quando o bloco é uma lista de perguntas). */
  perguntas?: number;
  /** Impressão digital do texto publicado (blocos de texto corrido). */
  versao?: string;
  revisor: string;
  registro: string;
  aprovadoEm: string;
  publicadoEm: string;
  origem: string;
};

export const APROVACOES_DE_BLOCOS: readonly AprovacaoDeBloco[] = [
  { bloco: "tratamento:limpeza-profilaxia", perguntas: 4, ...RT_04_12_2026 },
  { bloco: "tratamento:restauracoes", perguntas: 4, ...RT_04_12_2026 },
  { bloco: "tratamento:proteses-dentarias", perguntas: 4, ...RT_04_12_2026 },
  { bloco: "tratamento:ortodontia", perguntas: 4, ...RT_04_12_2026 },
  { bloco: "tratamento:implantes-dentarios", perguntas: 4, ...RT_04_12_2026 },
  { bloco: "tratamento:odontopediatria", perguntas: 2, ...RT_04_12_2026 },
  { bloco: "faq-site", perguntas: 3, ...RT_04_12_2026 },
  { bloco: "urgencia", versao: "1b529b6badcd72", ...RT_04_12_2026 },
  // Retidos só à espera da clínica e publicados depois da confirmação. Ficam de
  // fora as duas perguntas com campo que só a clínica preenche: quais técnicas
  // de clareamento a JP faz e a regra de acompanhante no consultório infantil.
  { bloco: "tratamento:clareamento-dental", perguntas: 3, ...RT_E_CLINICA_04_12_2026 },
  { bloco: "tratamento:odontopediatria", perguntas: 3, ...RT_E_CLINICA_04_12_2026 },
  { bloco: "tratamento:harmonizacao-orofacial", perguntas: 4, ...RT_E_CLINICA_04_12_2026 },
  { bloco: "faq-site", perguntas: 4, ...RT_E_CLINICA_04_12_2026 },
];
