import { createFileRoute, notFound } from "@tanstack/react-router";

import ogImage from "@/assets/fachada-2026-previa.jpg";
import { PaginaClareamentoAds } from "@/components/site/PaginaClareamentoAds";
import { PaginaImplanteAds } from "@/components/site/PaginaImplanteAds";
import { PaginaDeTratamento } from "@/components/site/PaginaDeTratamento";
import { partesOrganicas } from "@/components/site/tratamento/partes-organicas";
import { CLINICA, SITE_URL, TRATAMENTOS } from "@/lib/jp";
import { descricaoDoTratamento, metaImagemSocial, tituloLocal } from "@/lib/seo";
import { dadosEstruturadosDoTratamento } from "@/lib/dadosEstruturados";

const DESCRIPTION_CLAREAMENTO =
  "Clareamento dental na Freguesia do Ó, Vila Bruna. Fale com a JP no WhatsApp para saber valores, horários e como funciona a avaliação individual.";
const DESCRIPTION_IMPLANTE =
  "Implantes dentários na Freguesia do Ó, Vila Bruna. Entenda avaliação, exames, etapas e possibilidades de reabilitação com planejamento individual.";

/** Dimensões REAIS de fachada-2026-previa.jpg (conferidas no arquivo, não herdadas da marca 1200x630). */
const OG_FACHADA = { largura: 1086, altura: 570 } as const;

export const Route = createFileRoute("/tratamentos/$slug")({
  component: TreatmentPage,

  loader: ({ params }) => {
    if (!TRATAMENTOS.some((t) => t.slug === params.slug)) throw notFound();
    return null;
  },

  head: ({ params }) => {
    const t = TRATAMENTOS.find((x) => x.slug === params.slug);
    if (!t) return {};
    const title = tituloLocal(t.titulo);
    const description =
      t.slug === "clareamento-dental"
        ? DESCRIPTION_CLAREAMENTO
        : t.slug === "implantes-dentarios"
          ? DESCRIPTION_IMPLANTE
          : descricaoDoTratamento(t.desc);
    const url = `${SITE_URL}/tratamentos/${t.slug}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        // Página de tratamento é uma página do site, não um artigo (article exige data e autor).
        { property: "og:type", content: "website" },
        { property: "og:locale", content: "pt_BR" },
        ...metaImagemSocial({
          url: `${SITE_URL}${ogImage}`,
          ...OG_FACHADA,
          alt: `Fachada verde da ${CLINICA.nome}`,
        }),
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [{ type: "application/ld+json", children: dadosEstruturadosDoTratamento(t) }],
    };
  },
});

function TreatmentPage() {
  const { slug } = Route.useParams();

  // A URL canônica que o Google indexa serve o corpo premium em modo ORGÂNICO
  // (cabeçalho completo, trilha, outros tratamentos, dúvidas e rodapé). As
  // landings pagas /implante-dentario e /clareamento-dental seguem no padrão
  // "anuncio" e não mudam.
  if (slug === "clareamento-dental")
    return <PaginaClareamentoAds organico={partesOrganicas(slug)} />;
  if (slug === "implantes-dentarios") return <PaginaImplanteAds organico={partesOrganicas(slug)} />;

  return <PaginaDeTratamento slug={slug} />;
}
