import type { ConteudoComLinksDeLeitura } from "./links-de-leitura";

export type LinkContextual = { trecho: string; destino: string; ancora: string };
export type ConteudoComLinkContextual = ConteudoComLinksDeLeitura & {
  linkContextual?: LinkContextual;
};

// Um destino de leitura junto ao parágrafo ou à resposta que motivou a ligação.
// O handler envia somente a entrada da página que está sendo aberta.
export const linksContextuais: Readonly<Record<string, LinkContextual | undefined>> = {
  "/conteudo/dentadura-ou-protocolo": {
    trecho: "Overdenture e protocolo",
    destino: "/tratamentos/implantes-dentarios",
    ancora: "avaliar implantes para sustentar uma prótese",
  },
  "/tratamentos/implantes-dentarios": {
    trecho: "Uso prótese removível",
    destino: "/conteudo/dentadura-ou-protocolo",
    ancora: "diferenças entre dentadura, overdenture e protocolo",
  },
  "/conteudo/transferencia-tratamento-ortodontico": {
    trecho:
      "Mudar de profissional durante o uso de alinhadores garante acesso ao planejamento anterior?",
    destino: "/tratamentos/alinhadores-transparentes",
    ancora: "avaliação e acompanhamento de alinhadores na JP",
  },
  "/tratamentos/alinhadores-transparentes": {
    trecho: "Planejar uso e troca",
    destino: "/conteudo/transferencia-tratamento-ortodontico",
    ancora: "como organizar a transferência do tratamento ortodôntico",
  },
  "/conteudo/levar-o-bebe-ao-dentista": {
    trecho: "Quando levar meu filho pela primeira vez ao dentista?",
    destino: "/tratamentos/odontopediatria",
    ancora: "como funciona a avaliação odontológica infantil",
  },
  "/conteudo/medo-de-dentista-combinar-pausas": {
    trecho: "Preciso avisar se a criança já teve uma experiência ruim em atendimento?",
    destino: "/tratamentos/odontopediatria",
    ancora: "acolhimento da criança na consulta odontológica",
  },
  "/tratamentos/odontopediatria": {
    trecho: "Sedação consciente na odontopediatria",
    destino: "/conteudo/medo-de-dentista-combinar-pausas",
    ancora: "como combinar pausas e contar experiências anteriores",
  },
  "/tratamentos/clareamento-dental": {
    trecho: "Clareamento funciona em coroa, faceta ou restauração?",
    destino: "/conteudo/clareamento-e-restauracoes-visiveis",
    ancora: "como planejar o clareamento quando há restaurações visíveis",
  },
  "/conteudo/clareamento-e-restauracoes-visiveis": {
    trecho: "Antes de escolher o método",
    destino: "/tratamentos/clareamento-dental",
    ancora: "o que é avaliado antes do clareamento dental",
  },
  "/conteudo/dor-de-dente-a-noite": {
    trecho: "A dor me acordou à noite. Devo esperar a clínica abrir?",
    destino: "/urgencia-odontologica",
    ancora: "horários de urgência e opções fora do expediente",
  },
  "/conteudo/trauma-rosto-ou-dente": {
    trecho: "Quando o próximo passo é uma urgência odontológica",
    destino: "/urgencia-odontologica",
    ancora: "onde buscar urgência odontológica e quando recorrer ao hospital",
  },
  "/urgencia-odontologica": {
    trecho: "Dúvidas revisadas pela responsável técnica",
    destino: "/tratamentos/endodontia",
    ancora: "quando o dentista avalia a necessidade de tratamento de canal",
  },
  "/tratamentos/endodontia": {
    trecho: "Atendimento e condições",
    destino: "/urgencia-odontologica",
    ancora: "horários e contatos para urgência odontológica",
  },
  "/conteudo/tratamento-de-canal": {
    trecho: "Como é o tratamento",
    destino: "/tratamentos/endodontia",
    ancora: "como a JP avalia a necessidade de tratamento de canal",
  },
};
