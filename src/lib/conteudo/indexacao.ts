/**
 * O que o Google pode indexar em /conteudo.
 *
 * Os 19 artigos originais e o comparativo de alinhadores ficam no índice. Os demais guias continuam
 * no ar e nos links do site, mas saem com `noindex` e fora do sitemap: foram publicados em lote em
 * 12–13/12/2026 e serão juntados às páginas de tratamento (plano de 14/12/2026).
 * Página nova em /conteudo nasce fora do índice até entrar em indexaveis.json, que o gerador do
 * site público (olympus/build.py) também lê.
 *
 * Sem imports com "@/" para os scripts lerem direto pelo Node.
 */
import indexaveis from "./indexaveis.json";

const INDEXAVEIS_EM_CONTEUDO: ReadonlySet<string> = new Set(indexaveis);

export function paginaIndexavel(caminho: string): boolean {
  return !caminho.startsWith("/conteudo/") || INDEXAVEIS_EM_CONTEUDO.has(caminho);
}

/** Meta robots da página: vazio quando ela pode ser indexada. Os links continuam sendo seguidos. */
export function metaDeIndexacao(caminho: string): { name: string; content: string }[] {
  return paginaIndexavel(caminho) ? [] : [{ name: "robots", content: "noindex, follow" }];
}
