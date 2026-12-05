import { TRATAMENTOS, type Tratamento } from "@/lib/jp";

import { INDICE_DE_ARTIGOS, type ResumoDeArtigo } from "./indice";

/**
 * RELAÇÕES REAIS ENTRE TRATAMENTO E ARTIGO — e só elas.
 *
 * A única fonte é o campo `tratamentoRelacionado` do artigo PUBLICADO, que a
 * responsável técnica aprova junto com o texto (e que `validarArtigo` confere
 * contra `TRATAMENTOS`). Nada aqui deduz relação por palavra-chave: ligar
 * "siso" a "ortodontia" porque os dois falam de dentes seria inventar uma
 * indicação clínica que ninguém aprovou. Tratamento sem artigo fica sem bloco.
 *
 * Funções puras, com a lista como parâmetro, para o teste exercitar casos que o
 * conteúdo de hoje não tem (um tratamento com dois artigos, por exemplo).
 */

/**
 * Artigos publicados que a RT ligou àquele tratamento, na ordem de `ARTIGOS`.
 * Trabalha sobre o índice leve (INDICE_DE_ARTIGOS, derivado de `ARTIGOS`), para
 * não carregar o corpo dos artigos no JavaScript das páginas de tratamento.
 */
export function artigosDoTratamento(
  slug: string,
  artigos: readonly ResumoDeArtigo[] = INDICE_DE_ARTIGOS,
): ResumoDeArtigo[] {
  return artigos.filter((a) => a.tratamentoRelacionado === slug);
}

/** O tratamento com página a que o artigo leva; `undefined` quando não há relação aprovada. */
export function tratamentoDoArtigo(
  slugDoArtigo: string,
  artigos: readonly ResumoDeArtigo[] = INDICE_DE_ARTIGOS,
): Tratamento | undefined {
  const alvo = artigos.find((a) => a.slug === slugDoArtigo)?.tratamentoRelacionado;
  return alvo === undefined ? undefined : TRATAMENTOS.find((t) => t.slug === alvo);
}

/**
 * Até `max` outros artigos para o "leia também".
 *
 * A ordem é circular a partir do artigo atual: o da frente aponta para os dois
 * seguintes, o último volta ao primeiro. Assim todo artigo recebe link de
 * outros dois ou três (nenhum vira folha órfã) sem depender de relação clínica
 * que não existe entre eles — é navegação, não recomendação.
 */
export function outrosArtigos(
  slugDoArtigo: string,
  max = 3,
  artigos: readonly ResumoDeArtigo[] = INDICE_DE_ARTIGOS,
): ResumoDeArtigo[] {
  const i = artigos.findIndex((a) => a.slug === slugDoArtigo);
  if (i < 0) return artigos.slice(0, max);
  return [...artigos.slice(i + 1), ...artigos.slice(0, i)].slice(0, max);
}
