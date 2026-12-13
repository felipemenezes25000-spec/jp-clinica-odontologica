import {
  DESTINOS_COMPLEMENTARES_PUBLICADOS,
  type DestinoComplementarPublicado,
} from "./destinos-complementares";
import { CAPITULOS_DE_ALINHADORES } from "./indice-de-alinhadores";
import {
  GUIAS_DE_TRATAMENTOS_PUBLICADOS,
  TRATAMENTOS_COM_GUIAS,
} from "./indice-de-guias-de-tratamentos";

const TEMAS = [
  {
    id: "higiene",
    titulo: "Higiene, alimentação e prevenção",
    slugs: [
      "alcance-da-escovacao",
      "fio-dental-ou-escova-interdental",
      "creme-dental-com-fluor",
      "quando-trocar-a-escova",
      "acucar-entre-as-refeicoes",
      "bebidas-acidas-e-erosao-dentaria",
      "enxaguante-bucal-quando-usar",
      "placa-bacteriana-ou-tartaro",
      "higiene-da-lingua",
      "protetor-bucal-no-esporte",
      "mancha-branca-no-esmalte",
    ],
  },
  {
    id: "infancia",
    titulo: "Saúde bucal na infância",
    slugs: [
      "primeiro-molar-permanente",
      "levar-o-bebe-ao-dentista",
      "ajudar-crianca-a-escovar",
      "selante-em-molares",
      "verniz-fluoretado-em-criancas",
      "dente-de-leite-perdido-cedo",
      "mordida-cruzada-na-infancia",
    ],
  },
  {
    id: "sintomas",
    titulo: "Dor, lesões e saúde geral",
    slugs: [
      "consulta-sangramento-gengival",
      "boca-seca-na-alimentacao",
      "trauma-rosto-ou-dente",
      "dente-quebrado-guardar-fragmento",
      "dente-permanente-arrancado-inteiro",
      "ferida-na-boca-que-nao-cicatriza",
      "tabaco-e-saude-da-boca",
      "diabetes-e-saude-gengival",
      "anticoagulante-e-procedimento-dentario",
    ],
  },
  {
    id: "consulta",
    titulo: "Consultas, exames e documentos",
    slugs: [
      "comunicacao-na-consulta",
      "como-explicar-queixa",
      "medicamentos-antes-da-consulta",
      "radiografia-odontologica-indicacao",
      "segunda-opiniao-em-odontologia",
      "consentimento-para-tratamento-odontologico",
      "pedir-copia-de-documentacao-odontologica",
      "anestesia-local-no-dentista",
      "medo-de-dentista-combinar-pausas",
      "higiene-bucal-com-cuidador",
    ],
  },
  {
    id: "ortodontia",
    titulo: "Aparelho e contenção",
    slugs: [
      "planejar-contencao-ortodontica",
      "ajuste-aparelho-que-machuca",
      "higiene-de-aparelho-fixo",
      "transferencia-tratamento-ortodontico",
    ],
  },
  {
    id: "alinhadores",
    titulo: "Alinhadores transparentes e Invisalign",
    slugs: CAPITULOS_DE_ALINHADORES.map(({ caminho }) => caminho.slice("/conteudo/".length)),
  },
  ...TRATAMENTOS_COM_GUIAS.map(({ slug, titulo }) => ({
    id: slug,
    titulo,
    slugs: GUIAS_DE_TRATAMENTOS_PUBLICADOS.filter((guia) => guia.tratamento === slug).map(
      ({ caminho }) => caminho.slice("/conteudo/".length),
    ),
  })),
  {
    id: "restauracoes",
    titulo: "Próteses, restaurações e clareamento",
    slugs: [
      "protese-que-machuca",
      "restauracao-apos-canal",
      "ponte-fixa-como-higienizar",
      "como-guardar-dentadura",
      "coroa-dentaria-soltou",
      "restauracao-antiga-quando-reavaliar",
      "clareamento-e-restauracoes-visiveis",
      "sensibilidade-durante-clareamento",
    ],
  },
  {
    id: "acesso",
    titulo: "Convênios e atendimento pelo SUS",
    slugs: [
      "conferir-etapas-convenio",
      "reembolso-odontologico",
      "carencia-em-plano-odontologico",
      "coparticipacao-odontologica",
      "rede-credenciada-por-produto",
      "quando-procurar-ubs-saude-bucal",
    ],
  },
];

function agruparGuias() {
  const temas = TEMAS.map((tema) => ({ ...tema, destinos: [] as DestinoComplementarPublicado[] }));
  const outros = {
    id: "outros-guias",
    titulo: "Outros guias de saúde bucal",
    destinos: [] as DestinoComplementarPublicado[],
  };
  for (const destino of DESTINOS_COMPLEMENTARES_PUBLICADOS) {
    if (!destino.caminho.startsWith("/conteudo/")) continue;
    const slug = destino.caminho.slice("/conteudo/".length);
    const grupo = temas.find((tema) => tema.slugs.includes(slug)) ?? outros;
    grupo.destinos.push(destino);
  }
  return [...temas, outros].filter((grupo) => grupo.destinos.length > 0);
}

export const GRUPOS_DE_GUIAS = agruparGuias();
