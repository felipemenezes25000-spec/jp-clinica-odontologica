import indice from "./guias-de-tratamentos-publicados.json" with { type: "json" };

export const TRATAMENTOS_COM_GUIAS = [
  { slug: "clareamento-dental", titulo: "Clareamento dental" },
  { slug: "implantes-dentarios", titulo: "Implantes dentários" },
] as const;

type GuiaPublicado = {
  caminho: string;
  titulo: string;
  revisadoEm: string;
  tratamento: string;
};

// O corpo dos guias é carregado no servidor, por URL. Este índice só contém links.
export const GUIAS_DE_TRATAMENTOS_PUBLICADOS: readonly GuiaPublicado[] = indice;
