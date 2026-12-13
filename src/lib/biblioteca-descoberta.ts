import conteudo from "./conteudo/biblioteca.json";
import colecaoDeAlinhadores from "./conteudo/alinhadores-publicados.json";
import guiasDeTratamentos from "./conteudo/guias-de-tratamentos-conteudo.json";
import guiasClinicos from "./conteudo/guias-clinicos-conteudo.json";

export type VideoEducativo = {
  titulo: string;
  descricao: string;
  arquivo: string;
  poster: string;
  legenda?: string;
  largura: number;
  altura: number;
  duracao: number;
  publicadoEm: string;
  transcricao: readonly string[];
};

export type ConteudoPublicado = {
  revisadoEm: string;
  descricao?: string;
  video?: VideoEducativo;
  perguntas: readonly {
    id?: string;
    pergunta: string;
    resposta: string;
    fontes: readonly string[];
  }[];
  textos: readonly {
    titulo: string;
    introducao: string;
    secoes: readonly { titulo: string; texto: string }[];
    fontes: readonly string[];
  }[];
};

/** O guia introdutório complementa uma página existente. Os demais têm URL própria. */
const base: Readonly<Record<string, ConteudoPublicado>> = conteudo;
const publicado: Record<string, ConteudoPublicado> = {
  ...base,
  ...guiasDeTratamentos,
  ...guiasClinicos,
};

for (const [caminho, novo] of Object.entries(colecaoDeAlinhadores)) {
  const anterior = base[caminho];
  publicado[caminho] = anterior
    ? {
        revisadoEm: [anterior.revisadoEm, novo.revisadoEm].sort().at(-1)!,
        perguntas: [...anterior.perguntas, ...novo.perguntas],
        textos: [...anterior.textos, ...novo.textos],
      }
    : novo;
}

/** Acervo publicado por caminho, sem acesso a arquivos internos de revisão. */
export const bibliotecaPublicada: Readonly<Record<string, ConteudoPublicado>> = publicado;
