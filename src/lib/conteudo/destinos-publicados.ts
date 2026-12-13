import { DESTINOS_COMPLEMENTARES_PUBLICADOS } from "./destinos-complementares.ts";
import { GUIAS_CLINICOS_PUBLICADOS } from "./indice-de-guias-clinicos.ts";

export const DESTINOS_PUBLICADOS = [
  ...DESTINOS_COMPLEMENTARES_PUBLICADOS,
  ...GUIAS_CLINICOS_PUBLICADOS,
];
