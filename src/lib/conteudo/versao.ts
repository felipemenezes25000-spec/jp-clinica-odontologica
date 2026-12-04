/**
 * VERSÃO DE UM TEXTO CLÍNICO — a impressão digital do que a revisora leu.
 *
 * A aprovação vale para AQUELE texto, não para o slug. Se alguém mudar uma
 * frase da resposta, uma seção, as limitações ou uma referência, a versão muda,
 * a aprovação antiga deixa de valer e o artigo sai do ar até ser revisado de
 * novo (artigos.ts). `tratamentoRelacionado` fica de fora de propósito: é o
 * link editorial para a página do tratamento, não conteúdo clínico.
 *
 * Espaços repetidos são normalizados para que reformatar o arquivo não mude a
 * versão; qualquer palavra diferente muda.
 *
 * Não é criptografia: é detecção de mudança (cyrb53, 53 bits), sem dependência
 * e igual no Node e no navegador. Sem imports com "@/" para o script de
 * exportação ler direto pelo Node.
 */
import type { Rascunho } from "./rascunhos";

type TextoClinico = Pick<
  Rascunho,
  | "slug"
  | "pergunta"
  | "respostaDireta"
  | "secoes"
  | "quandoProcurarAvaliacao"
  | "limitacoes"
  | "perguntasRelacionadas"
  | "referencias"
>;

const normalizar = (s: string) => s.replace(/\s+/gu, " ").trim();

/** Impressão digital de qualquer texto (14 hex). Também usada pela trava do lastmod (sitemap.test.ts). */
export function impressaoDigital(texto: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, "0");
}

/** Versão do texto clínico (14 dígitos hexadecimais). */
export function versaoDoTexto(r: TextoClinico): string {
  const canonico = JSON.stringify([
    r.slug,
    normalizar(r.pergunta),
    normalizar(r.respostaDireta),
    r.secoes.map((s) => [normalizar(s.titulo), normalizar(s.texto)]),
    normalizar(r.quandoProcurarAvaliacao),
    normalizar(r.limitacoes),
    r.perguntasRelacionadas.map(normalizar),
    r.referencias.map((x) => [normalizar(x.titulo), x.url.trim(), normalizar(x.fonte)]),
  ]);
  return impressaoDigital(canonico);
}
