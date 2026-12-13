import indice from "./guias-clinicos-publicados.json" with { type: "json" };

type GuiaClinico = {
  caminho: string;
  titulo: string;
  revisadoEm: string;
  tema: { caminho: string; titulo: string };
};

export const GUIAS_CLINICOS_PUBLICADOS: readonly GuiaClinico[] = indice;

export const TEMAS_DE_GUIAS_CLINICOS = [
  ...new Map(GUIAS_CLINICOS_PUBLICADOS.map(({ tema }) => [tema.caminho, tema])).values(),
];
