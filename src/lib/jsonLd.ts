/**
 * Serialização segura de JSON-LD para dentro de `<script type="application/ld+json">`.
 *
 * `JSON.stringify` puro não basta: o conteúdo de um <script> é texto cru para
 * o HTML, então um campo com `</script>` (título de vaga, pergunta, nome vindo
 * de painel) fecharia o bloco e deixaria o resto virar HTML. Escapar `<`, `>` e
 * `&` como <, > e & mantém o JSON idêntico para quem o lê
 * (JSON.parse devolve o mesmo valor) e impede essa saída do script. U+2028 e
 * U+2029 são válidos em JSON mas eram terminadores de linha em JavaScript;
 * escapá-los evita surpresa em qualquer parser que os trate assim.
 */
const ESCAPES: Readonly<Record<string, string>> = {
  "<": "\\u003c",
  ">": "\\u003e",
  "&": "\\u0026",
  "\u2028": "\\u2028",
  "\u2029": "\\u2029",
};

export function jsonLdSeguro(valor: unknown): string {
  const texto = JSON.stringify(valor) as string | undefined;
  // `undefined`/função não serializam: falhar alto é melhor que publicar um
  // <script> vazio que o buscador leria como JSON-LD inválido.
  if (typeof texto !== "string") throw new TypeError("jsonLdSeguro: valor não serializável");
  return texto.replace(/[<>&\u2028\u2029]/gu, (c) => ESCAPES[c] ?? c);
}
