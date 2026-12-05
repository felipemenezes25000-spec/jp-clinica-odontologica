/** Gengiva sangrando ao escovar é normal? */
import type { Rascunho } from "../rascunhos";

const texto: Rascunho = {
  slug: "gengiva-sangrando",
  pergunta: "Gengiva sangrando ao escovar é normal?",
  respostaDireta:
    "Não. Gengiva saudável não sangra com escovação ou fio dental. Sangramento frequente costuma ser sinal de gengivite — inflamação causada pelo acúmulo de placa bacteriana — que tem tratamento e, no início, é reversível.",
  secoes: [
    {
      titulo: "Gengivite e periodontite",
      texto:
        "A gengivite atinge só a gengiva e regride com remoção da placa e do tártaro e com higiene adequada. Sem tratamento, pode evoluir para periodontite, em que a inflamação passa a destruir o osso e os tecidos que sustentam os dentes. A periodontite também tem tratamento, mas a perda de suporte que já aconteceu nem sempre volta.",
    },
    {
      titulo: "O que costuma acompanhar",
      texto:
        "Gengiva vermelha ou inchada, mau hálito persistente, gengiva que parece ter 'descido', dentes com sensação de mobilidade ou espaços novos entre eles. Tabagismo e diabetes aumentam o risco e podem mascarar o sangramento — por isso não sangrar não significa, sozinho, gengiva saudável.",
    },
    {
      titulo: "Como é o tratamento",
      texto:
        "Começa por uma avaliação periodontal (medição das bolsas ao redor dos dentes e, se preciso, radiografias), seguida de limpeza profissional — profilaxia ou raspagem, conforme o caso — e orientação de higiene. Casos avançados podem exigir etapas adicionais e acompanhamento periódico.",
    },
  ],
  quandoProcurarAvaliacao:
    "Se o sangramento se repete por mais de uma ou duas semanas mesmo escovando bem, ou se vier com dor, pus, mobilidade dos dentes ou gengiva retraída.",
  limitacoes:
    "Sangramento gengival também pode ter outras causas (alguns medicamentos, alterações hormonais, doenças do sangue). Só o exame diferencia. Este texto não substitui a avaliação.",
  perguntasRelacionadas: [
    "Limpeza dental remove tártaro?",
    "Retração gengival tem tratamento?",
    "De quanto em quanto tempo fazer limpeza?",
  ],
  referencias: [
    {
      titulo: "Protocolo de Periodontia — Secretaria de Estado de Saúde do Distrito Federal",
      url: "https://www.saude.df.gov.br/documents/37101/87400/Protocolo+de+Periodontia.pdf/0f27bbd7-df2b-a1f2-9e0a-baf2275dc886?t=1659977874029",
      fonte: "SES-DF",
    },
    {
      titulo: "Cadernos de Atenção Básica nº 17 — Saúde Bucal",
      url: "https://bvsms.saude.gov.br/bvs/publicacoes/abcad17.pdf",
      fonte: "Ministério da Saúde",
    },
  ],
  tratamentoRelacionado: "limpeza-profilaxia",
};

export default texto;
