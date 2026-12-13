import conteudo from "./conteudo/biblioteca.json";

export type ConteudoPublicado = {
  revisadoEm: string;
  perguntas: readonly { pergunta: string; resposta: string; fontes: readonly string[] }[];
  textos: readonly {
    titulo: string;
    introducao: string;
    secoes: readonly { titulo: string; texto: string }[];
    fontes: readonly string[];
  }[];
};

/** Acervo já publicado por caminho, sem ler material de revisão ou decisão interna. */
export const bibliotecaPublicada: Readonly<Record<string, ConteudoPublicado>> = conteudo;
