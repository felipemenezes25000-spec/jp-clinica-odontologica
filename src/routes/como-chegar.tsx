import { ComplementoDaPagina } from "@/components/site/conteudo/ComplementoDaPagina";
import { obterConteudo } from "@/lib/conteudo/obter-conteudo";
import { createFileRoute } from "@tanstack/react-router";

import ogImage from "@/assets/fachada-2026-previa.jpg";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { SkipLink } from "@/components/site/SkipLink";
import { ComoChegar } from "@/components/site/comoChegar/ComoChegar";
import { dadosEstruturadosDoComoChegar } from "@/lib/dadosEstruturados";
import { CLINICA, SITE_URL } from "@/lib/jp";
import { DIMENSOES_FACHADA_OG, descricaoLocal, metaImagemSocial, tituloLocal } from "@/lib/seo";

const TITULO = tituloLocal("Como chegar ao dentista");
const DESCRICAO = descricaoLocal(
  `Endereço, referências e horário da ${CLINICA.nome}: ${CLINICA.local.logradouro}, ${CLINICA.local.bairro}.`,
  `Atendemos ${CLINICA.horario.toLowerCase()}.`,
);
const URL = `${SITE_URL}/como-chegar`;

export const Route = createFileRoute("/como-chegar")({
  loader: () => obterConteudo({ data: "/como-chegar" }),
  head: () => ({
    meta: [
      { title: TITULO },
      { name: "description", content: DESCRICAO },
      { property: "og:title", content: TITULO },
      { property: "og:description", content: DESCRICAO },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "pt_BR" },
      ...metaImagemSocial({
        url: `${SITE_URL}${ogImage}`,
        ...DIMENSOES_FACHADA_OG,
        alt: `Fachada verde da ${CLINICA.nome}`,
      }),
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITULO },
      { name: "twitter:description", content: DESCRICAO },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [{ type: "application/ld+json", children: dadosEstruturadosDoComoChegar() }],
  }),
  component: PaginaComoChegar,
});

function PaginaComoChegar() {
  return (
    <div className="site min-h-dvh">
      <SkipLink />
      <Header />
      <main id="conteudo" className="quadro py-[clamp(2rem,1rem+4vw,5rem)]">
        <ComoChegar />
        <ComplementoDaPagina conteudo={Route.useLoaderData()} />
      </main>
      <Footer />
    </div>
  );
}
