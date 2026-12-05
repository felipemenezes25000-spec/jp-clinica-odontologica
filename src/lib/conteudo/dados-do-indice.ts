import { noMinimoDaClinica, noMinimoDoSite } from "@/lib/dadosEstruturados";
import { SITE_URL } from "@/lib/jp";

import { INDICE_DE_ARTIGOS, type ResumoDeArtigo } from "./indice";
import { NOME_DO_INDICE } from "./resumo";

/**
 * JSON-LD do índice /conteudo: CollectionPage com a lista dos artigos
 * PUBLICADOS (o índice leve é derivado de `ARTIGOS`, a mesma lista do sitemap)
 * e o breadcrumb. Vive fora de artigos.ts para o head de /conteudo não puxar o
 * corpo dos artigos; artigos.ts reexporta.
 */
export function dadosDoIndice(
  artigos: readonly Pick<ResumoDeArtigo, "slug" | "pergunta">[] = INDICE_DE_ARTIGOS,
) {
  const url = `${SITE_URL}/conteudo`;
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#pagina`,
    url,
    name: NOME_DO_INDICE,
    inLanguage: "pt-BR",
    isPartOf: noMinimoDoSite(),
    publisher: noMinimoDaClinica(),
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: NOME_DO_INDICE, item: url },
      ],
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: artigos.length,
      itemListElement: artigos.map((a, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: a.pergunta,
        url: `${SITE_URL}/conteudo/${a.slug}`,
      })),
    },
  };
}
