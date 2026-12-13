export type DestinoComplementarPublicado = {
  caminho: string;
  titulo: string;
  revisadoEm: string;
};

/** Somente páginas canônicas implementadas que não pertencem a TRATAMENTOS nem a ARTIGOS. */
export const DESTINOS_COMPLEMENTARES_PUBLICADOS: readonly DestinoComplementarPublicado[] = [];
