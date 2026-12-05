import { createFileRoute, notFound } from "@tanstack/react-router";
import { Suspense } from "react";

import { PaginaDeArtigo } from "@/components/site/conteudo/PaginaDeArtigo";
import { useArtigo } from "@/lib/conteudo/carregar-artigo";
import { INDICE_DE_ARTIGOS } from "@/lib/conteudo/indice";
import { CLINICA, SITE_URL } from "@/lib/jp";
import { jsonLdSeguro } from "@/lib/jsonLd";
import { descricaoEntre, metaImagemSocial, tituloDeArtigo } from "@/lib/seo";

/*
 * CADA PÁGINA BAIXA SÓ O TEXTO DELA.
 *
 * `loader` e `head` ficam no módulo da rota, que toda página carrega. Por isso
 * eles NÃO importam texto de artigo de forma estática: valida-se o slug no
 * índice leve (INDICE_DE_ARTIGOS) e só então se carrega, com import(), o
 * pacote daquele texto (carregar-artigo.ts) e o JSON-LD (dados-do-artigo.ts).
 * O componente lê o mesmo texto com `useArtigo`: na hidratação ele suspende
 * até o pacote chegar, e o React mantém o HTML do servidor na tela. Nenhum
 * módulo do site importa artigos.ts (a lista com todos os textos).
 * conferir-bundle.mjs reprova o build se o corpo de um artigo aparecer no
 * JavaScript de entrada ou se dois textos caírem no mesmo pacote.
 */
export const Route = createFileRoute("/conteudo/$slug")({
  loader: async ({ params }) => {
    if (!INDICE_DE_ARTIGOS.some((a) => a.slug === params.slug)) throw notFound();
    const [{ carregarArtigo }, { dadosDoArtigo }, { resumoDoArtigo }] = await Promise.all([
      import("@/lib/conteudo/carregar-artigo"),
      import("@/lib/conteudo/dados-do-artigo"),
      import("@/lib/conteudo/resumo"),
    ]);
    const a = await carregarArtigo(params.slug);
    if (a === null) throw notFound();
    const url = `${SITE_URL}/conteudo/${a.slug}`;
    const descricao = descricaoEntre([
      resumoDoArtigo(a),
      `Revisado por ${a.revisor}.`,
      "Não substitui consulta.",
    ]);
    // Só o que o head precisa: o texto do artigo não vai duplicado no loaderData.
    return {
      slug: a.slug,
      url,
      titulo: tituloDeArtigo(a.pergunta),
      descricao,
      publicadoEm: a.publicadoEm,
      revisadoEm: a.revisadoEm,
      jsonLd: jsonLdSeguro(dadosDoArtigo(a)),
    };
  },
  head: ({ loaderData }) => {
    if (loaderData === undefined) return {};
    const { url, titulo, descricao, publicadoEm, revisadoEm, jsonLd } = loaderData;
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
        { property: "article:published_time", content: publicadoEm },
        { property: "article:modified_time", content: revisadoEm },
        { name: "twitter:title", content: titulo },
        { name: "twitter:description", content: descricao },
        { name: "author", content: CLINICA.nome },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [{ type: "application/ld+json", children: jsonLd }],
    };
  },
  component: Artigo,
});

function Artigo() {
  // Tipo explícito pelo mesmo motivo de carreiras/index: a inferência pela árvore de rotas pode virar `any`.
  const { slug }: { slug: string } = Route.useLoaderData();
  return (
    <Suspense fallback={null}>
      <TextoDoArtigo slug={slug} />
    </Suspense>
  );
}

function TextoDoArtigo({ slug }: { slug: string }) {
  const artigo = useArtigo(slug);
  return artigo ? <PaginaDeArtigo artigo={artigo} /> : null;
}
