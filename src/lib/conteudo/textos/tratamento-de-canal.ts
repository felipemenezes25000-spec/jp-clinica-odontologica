/** Quando é preciso fazer tratamento de canal? */
import type { Rascunho } from "../rascunhos";

const texto: Rascunho = {
  slug: "tratamento-de-canal",
  pergunta: "Quando é preciso fazer tratamento de canal?",
  respostaDireta:
    "O tratamento de canal (endodontia) é indicado quando a polpa — o tecido com nervos e vasos dentro do dente — está inflamada de forma irreversível ou infectada, em geral por cárie profunda, trinca ou trauma. Ele remove esse tecido, limpa e veda o interior do dente para tentar mantê-lo na boca.",
  secoes: [
    {
      titulo: "Sinais que costumam levar à avaliação",
      texto:
        "Dor espontânea ou que acorda a pessoa à noite, dor que continua depois de tomar algo gelado ou quente, dor ao mastigar, inchaço na gengiva ou no rosto e escurecimento do dente. Nenhum desses sinais, sozinho, confirma que o canal é necessário: às vezes a polpa ainda se recupera com uma restauração, e às vezes um dente que não dói já precisa de tratamento. Quem decide é o exame clínico com radiografia.",
    },
    {
      titulo: "Como é o tratamento",
      texto:
        "Com anestesia local, o dentista abre um acesso pela coroa do dente, remove a polpa, limpa e modela os canais e os preenche com um material próprio. Pode ser feito em uma ou mais sessões, dependendo do caso. Depois, o dente precisa de uma restauração final — muitas vezes uma coroa — porque o dente tratado tende a ficar mais frágil.",
    },
    {
      titulo: "E se não tratar?",
      texto:
        "Uma polpa infectada não se cura sozinha. A infecção pode avançar para o osso ao redor da raiz e formar abscesso. A alternativa ao canal costuma ser a extração, que depois exige pensar em como repor o dente.",
    },
  ],
  quandoProcurarAvaliacao:
    "Procure atendimento logo se houver dor forte e persistente, inchaço no rosto ou na gengiva, febre associada a dor de dente ou dificuldade para abrir a boca ou engolir — nesses casos, não espere.",
  limitacoes:
    "Este texto é informativo e não substitui o exame. Nem toda dor de dente é caso de canal, e nem todo dente pode ser mantido: trincas que chegam à raiz ou perda grande de estrutura podem tornar o tratamento inviável.",
  perguntasRelacionadas: [
    "Tratamento de canal dói?",
    "Canal ou extração: qual escolher?",
    "Dente com canal precisa de coroa?",
  ],
  referencias: [
    {
      titulo: "Protocolo de Endodontia — Secretaria de Estado de Saúde do Distrito Federal",
      url: "https://www.saude.df.gov.br/documents/37101/87400/Protocolo+de+Endodontia.pdf/8c925928-70eb-5b5e-a082-2a6328c6c7b2?t=1659977318621",
      fonte: "SES-DF",
    },
    {
      titulo: "Cadernos de Atenção Básica nº 17 — Saúde Bucal",
      url: "https://bvsms.saude.gov.br/bvs/publicacoes/abcad17.pdf",
      fonte: "Ministério da Saúde",
    },
  ],
  tratamentoRelacionado: "restauracoes",
};

export default texto;
