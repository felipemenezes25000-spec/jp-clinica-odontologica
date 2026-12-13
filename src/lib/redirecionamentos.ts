/**
 * Redirecionamentos permanentes de URLs que saíram do ar.
 *
 * Em 13/12/2026 (`d5c4381`, site Olympus), a odontologia do esporte deixou de
 * ser oferecida, e 13 URLs saíram do sitemap e passaram a responder 404. Só
 * entra aqui a URL antiga que tem uma página atual com a MESMA intenção. As
 * outras 9 (protetor bucal, odontologia do esporte, boca seca no treino)
 * continuam em 404 de propósito, porque não há página equivalente, e redirecionar
 * guia clínico para assunto diferente engana o paciente e o buscador. A lista
 * completa, com o motivo de cada decisão, está em
 * `docs/auditoria/seo-aeo-geo/mapa-de-redirecionamentos.csv`.
 *
 * Regra para incluir uma linha: o destino precisa estar no sitemap, e a origem
 * não pode estar. `redirecionamentos.test.ts` confere as duas coisas.
 */
export const REDIRECIONAMENTOS_PERMANENTES: Readonly<Record<string, string>> = Object.freeze({
  // Mesmo artigo, que só perdeu a parte de esporte (o resto do texto e as perguntas continuam).
  "/conteudo/adaptacao-sono-esporte-e-viagens-com-alinhadores":
    "/conteudo/sono-e-viagens-com-alinhadores",
  // Acidez das bebidas e desgaste do esmalte. O guia atual cobre a mesma dúvida, sem o recorte esportivo.
  "/conteudo/bebidas-esportivas-acidez-e-saude-bucal": "/conteudo/bebidas-acidas-e-erosao-dentaria",
  // O que fazer logo depois da pancada e quando procurar socorro médico.
  "/conteudo/quando-interromper-o-treino-apos-trauma-na-boca": "/conteudo/trauma-rosto-ou-dente",
  // Acompanhamento depois do trauma dentário (cor do dente, revisão mesmo sem dor).
  "/conteudo/retorno-ao-esporte-depois-de-trauma-odontologico":
    "/conteudo/pancada-na-boca-e-avaliacao-de-trauma",
});

/**
 * Devolve um 308 para a URL atual, preservando a query (UTM) e sem seguir cadeia:
 * o destino é sempre uma página que existe, nunca outra origem desta lista.
 */
export function redirecionamentoPermanente(request: Request): Response | undefined {
  if (request.method !== "GET" && request.method !== "HEAD") return;
  const url = new URL(request.url);
  const caminho = url.pathname.length > 1 ? url.pathname.replace(/\/+$/u, "") : url.pathname;
  if (!Object.hasOwn(REDIRECIONAMENTOS_PERMANENTES, caminho)) return;
  const destino = REDIRECIONAMENTOS_PERMANENTES[caminho] ?? "/";
  return new Response(null, {
    status: 308,
    headers: { location: destino + url.search, "cache-control": "public, max-age=86400" },
  });
}
