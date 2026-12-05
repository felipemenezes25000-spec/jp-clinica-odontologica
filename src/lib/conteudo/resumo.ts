/**
 * PEÇAS PURAS DO ÍNDICE EDITORIAL — sem corpo de artigo e sem imports de runtime.
 *
 * `NOME_DO_INDICE` e `resumoDoArtigo` moram aqui, e não em artigos.ts, para que
 * o JavaScript que toda página carrega (home, tratamentos, /conteudo) não puxe
 * o texto dos artigos só para escrever o nome do índice ou um resumo. artigos.ts
 * reexporta os dois, então quem já importava de lá continua funcionando.
 *
 * Sem imports com "@/" para o script de geração do índice ler direto pelo Node
 * (scripts/gerar-indice-editorial.mjs).
 */

/**
 * O nome do índice, UM só: o H1 de /conteudo, a trilha visível, o breadcrumb do
 * artigo e o do índice leem esta constante. Antes o JSON-LD dizia "Dúvidas sobre
 * saúde bucal" e a tela "Dúvidas de saúde bucal" — marcação que não bate com o
 * que o leitor vê.
 */
export const NOME_DO_INDICE = "Dúvidas de saúde bucal";

/** Começo da resposta direta com pelo menos 60 caracteres ("Não." sozinho não resume nada), até 150. */
export function resumoDoArtigo(a: { respostaDireta: string }): string {
  let r = "";
  for (const fr of a.respostaDireta.split(/(?<=\.)\s+/u)) {
    r = r ? `${r} ${fr}` : fr;
    if (r.length >= 60) break;
  }
  return r.length <= 150 ? r : `${r.slice(0, r.lastIndexOf(" ", 147))}…`;
}
