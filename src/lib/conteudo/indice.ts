/**
 * ÍNDICE EDITORIAL LEVE — GERADO, não editar à mão.
 *
 * Os artigos PUBLICADOS sem o corpo: slug, pergunta, resumo e tratamento
 * relacionado, na ordem de `ARTIGOS` (artigos.ts). É o que home, páginas de
 * tratamento, urgência e /conteudo carregam; o corpo (respostaDireta, seções,
 * referências, aprovações) só vai no pacote da rota do artigo.
 *
 * Gerado por `node scripts/gerar-indice-editorial.mjs` com a mesma regra de
 * publicação de artigosPublicaveis (versão aprovada). O teste indice.test.ts
 * reprova se este arquivo divergir de ARTIGOS e imprime o conteúdo novo.
 *
 * Só `import type`: nenhum import de runtime, para o índice nunca arrastar o
 * corpo dos artigos para o JavaScript de todas as páginas.
 */
import type { Artigo } from "./artigos";

export type ResumoDeArtigo = Pick<Artigo, "slug" | "pergunta" | "tratamentoRelacionado"> & {
  /** Começo da resposta direta (resumoDoArtigo), pré-calculado. */
  resumo: string;
};

export const INDICE_DE_ARTIGOS: readonly ResumoDeArtigo[] = [
  {
    slug: "tratamento-de-canal",
    pergunta: "Quando é preciso fazer tratamento de canal?",
    resumo:
      "O tratamento de canal (endodontia) é indicado quando a polpa — o tecido com nervos e vasos dentro do dente — está inflamada de forma irreversível…",
    tratamentoRelacionado: "restauracoes",
  },
  {
    slug: "gengiva-sangrando",
    pergunta: "Gengiva sangrando ao escovar é normal?",
    resumo: "Não. Gengiva saudável não sangra com escovação ou fio dental.",
    tratamentoRelacionado: "limpeza-profilaxia",
  },
  {
    slug: "siso-precisa-extrair",
    pergunta: "Todo siso precisa ser extraído?",
    resumo:
      "Não. O siso (terceiro molar) que nasceu bem posicionado, consegue ser higienizado e não causa problema pode ser mantido.",
  },
  {
    slug: "dentadura-ou-protocolo",
    pergunta: "Qual a diferença entre dentadura e prótese protocolo?",
    resumo: "A dentadura (prótese total convencional) fica apoiada sobre a gengiva e é removível.",
    tratamentoRelacionado: "proteses-dentarias",
  },
  {
    slug: "dor-na-mandibula-dtm",
    pergunta: "Dor na mandíbula pode ser DTM?",
    resumo:
      "Pode. DTM (disfunção temporomandibular) é o nome de um grupo de alterações da articulação da mandíbula e dos músculos da mastigação.",
  },
  {
    slug: "dor-de-dente-a-noite",
    pergunta: "Dor de dente à noite: o que pode ser e o que fazer?",
    resumo:
      "Dor de dente que aparece ou piora à noite costuma ter origem em cárie profunda, restauração quebrada, trinca, infecção na raiz ou na gengiva, siso…",
    tratamentoRelacionado: "restauracoes",
  },
  {
    slug: "mau-halito-gengiva",
    pergunta: "Mau hálito pode ser problema na gengiva?",
    resumo:
      "Pode. Na maior parte dos casos o mau hálito (halitose) vem da própria boca: placa e inflamação na gengiva, cáries, restaurações ou próteses mal…",
    tratamentoRelacionado: "limpeza-profilaxia",
  },
  {
    slug: "ranger-os-dentes-bruxismo",
    pergunta: "Ranger ou apertar os dentes faz mal?",
    resumo: "Pode fazer. O bruxismo é o ato de ranger ou apertar os dentes, acordado ou dormindo.",
  },
  {
    slug: "boca-seca-carie",
    pergunta: "Boca seca aumenta o risco de cárie?",
    resumo:
      "Sim. A saliva lava restos de alimento e contém minerais que ajudam o esmalte a se recuperar.",
    tratamentoRelacionado: "limpeza-profilaxia",
  },
  {
    slug: "gestante-no-dentista",
    pergunta: "Gestante pode ir ao dentista?",
    resumo:
      "Pode e deve. O Ministério da Saúde orienta que a consulta odontológica faça parte do pré-natal e que os tratamentos de rotina não sejam limitados a…",
    tratamentoRelacionado: "limpeza-profilaxia",
  },
  {
    slug: "carie-no-dente-de-leite",
    pergunta: "Dente de leite com cárie precisa tratar?",
    resumo:
      "Em geral, sim. Os dentes de leite guardam espaço para os permanentes, e a cárie neles pode avançar, causar dor e infecção.",
    tratamentoRelacionado: "odontopediatria",
  },
  {
    slug: "quanto-custa-implante-dentario",
    pergunta: "O que muda o orçamento de um implante dentário?",
    resumo:
      "Não existe um valor único para o implante dentário, porque cada boca pede um plano diferente.",
    tratamentoRelacionado: "implantes-dentarios",
  },
  {
    slug: "como-saber-se-um-dentista-e-bom",
    pergunta: "Como saber se um dentista é bom?",
    resumo:
      "Não há teste único, mas dá para checar sinais objetivos: inscrição ativa no conselho regional (CRO), responsável técnico identificado, explicação…",
  },
  {
    slug: "clareamento-caseiro-ou-no-consultorio",
    pergunta: "Clareamento caseiro ou no consultório: qual a diferença?",
    resumo:
      "No clareamento caseiro supervisionado, o dentista prepara moldeiras e orienta o uso do gel em casa por um período combinado.",
    tratamentoRelacionado: "clareamento-dental",
  },
];

/** O resumo já está no índice; mesmo papel de resumoDoArtigo(artigo), sem o corpo. */
export const resumoDoIndice = (a: ResumoDeArtigo): string => a.resumo;
