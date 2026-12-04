import { createFileRoute, notFound } from "@tanstack/react-router";

import { PaginaDeArtigo } from "@/components/site/conteudo/PaginaDeArtigo";
import { artigoPorSlug, dadosDoArtigo, resumoDoArtigo } from "@/lib/conteudo/artigos";
import { CLINICA, SITE_URL } from "@/lib/jp";
import { jsonLdSeguro } from "@/lib/jsonLd";
import { descricaoEntre, metaImagemSocial, tituloDeArtigo } from "@/lib/seo";

export const Route = createFileRoute("/conteudo/$slug")({
  loader: ({ params }) => {
    if (artigoPorSlug(params.slug) === undefined) throw notFound();
    return { slug: params.slug };
  },
  head: ({ params }) => {
    const a = artigoPorSlug(params.slug);
    if (a === undefined) return {};
    const url = `${SITE_URL}/conteudo/${a.slug}`;
    const titulo = tituloDeArtigo(a.pergunta);
    const curta = resumoDoArtigo(a);
    const descricao = descricaoEntre([
      curta,
      `Revisado por ${a.revisor}.`,
      "Não substitui consulta.",
    ]);
    return {
      meta: [
        { title: titulo },
        { name: "description", content: descricao },
        { property: "og:title", content: titulo },
        { property: "og:description", content: descricao },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        ...metaImagemSocial({
          url: `${SITE_URL}/og.png`,
          largura: 1200,
          altura: 630,
          alt: "Marca da JP Clínica Odontológica",
        }),
        { property: "article:published_time", content: a.publicadoEm },
        { property: "article:modified_time", content: a.revisadoEm },
        { name: "twitter:title", content: titulo },
        { name: "twitter:description", content: descricao },
        { name: "author", content: CLINICA.nome },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [{ type: "application/ld+json", children: jsonLdSeguro(dadosDoArtigo(a)) }],
    };
  },
  component: Artigo,
});

function Artigo() {
  // Tipo explícito pelo mesmo motivo de carreiras/index: a inferência pela árvore de rotas pode virar `any`.
  const { slug }: { slug: string } = Route.useLoaderData();
  const artigo = artigoPorSlug(slug);
  return artigo ? <PaginaDeArtigo artigo={artigo} /> : null;
}
