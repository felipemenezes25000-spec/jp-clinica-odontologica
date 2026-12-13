import { headDoGuia } from "@/lib/conteudo/cabecalho-guia";
import { createFileRoute } from "@tanstack/react-router";

import ogImage from "@/assets/fachada-2026-previa.jpg";
import { PaginaClareamentoAds } from "@/components/site/PaginaClareamentoAds";
import { PaginaImplanteAds } from "@/components/site/PaginaImplanteAds";
import { PaginaDeTratamento } from "@/components/site/PaginaDeTratamento";
import { ComplementoDaPagina } from "@/components/site/conteudo/ComplementoDaPagina";
import { PaginaDeGuia } from "@/components/site/conteudo/Guia";
import { obterConteudo, carregarGuia } from "@/lib/conteudo/obter-conteudo";
import { partesOrganicas } from "@/components/site/tratamento/partes-organicas";
import { GuiasDoTratamento } from "@/components/site/tratamento/GuiasDoTratamento";
import { CLINICA, SITE_URL, TRATAMENTOS } from "@/lib/jp";
import {
  DIMENSOES_FACHADA_OG,
  descricaoDoTratamento,
  metaImagemSocial,
  tituloLocal,
} from "@/lib/seo";
import { dadosEstruturadosDoTratamento } from "@/lib/dadosEstruturados";

const DESCRIPTION_CLAREAMENTO =
  "Clareamento dental na Freguesia do Ó, Vila Bruna. Fale com a JP no WhatsApp para saber valores, horários e como funciona a avaliação individual.";
const DESCRIPTION_IMPLANTE =
  "Implantes dentários na Freguesia do Ó, Vila Bruna. Entenda avaliação, exames, etapas e possibilidades de reabilitação com planejamento individual.";

/** Dimensões REAIS de fachada-2026-previa.jpg (conferidas no arquivo, não herdadas da marca 1200x630). */

export const Route = createFileRoute("/tratamentos/$slug")({
  component: TreatmentPage,

  loader: async ({ params }) => {
    const caminho = `/tratamentos/${params.slug}`;
    if (TRATAMENTOS.some((t) => t.slug === params.slug)) {
      return { guia: false as const, conteudo: await obterConteudo({ data: caminho }) };
    }
    return carregarGuia(caminho);
  },

  head: ({ params, loaderData }) => {
    if (loaderData?.guia) return headDoGuia(loaderData.caminho, loaderData.conteudo);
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
          ...DIMENSOES_FACHADA_OG,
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
  const dados = Route.useLoaderData();
  if (dados.guia) return <PaginaDeGuia caminho={dados.caminho} conteudo={dados.conteudo} />;

  const tratamento = TRATAMENTOS.find((item) => item.slug === slug);
  const guias = dados.conteudo?.guiasDoTratamento;
  const complemento = (
    <>
      {tratamento && guias && <GuiasDoTratamento titulo={tratamento.titulo} guias={guias} />}
      <ComplementoDaPagina conteudo={dados.conteudo} />
    </>
  );

  // A URL canônica que o Google indexa serve o corpo premium em modo ORGÂNICO
  // (cabeçalho completo, trilha, outros tratamentos, dúvidas e rodapé). As
  // landings pagas /implante-dentario e /clareamento-dental seguem no padrão
  // "anuncio" e não mudam.
  if (slug === "clareamento-dental")
    return (
      <PaginaClareamentoAds
        organico={{
          ...partesOrganicas(slug, complemento),
          linkContextual: dados.conteudo?.linkContextual,
        }}
      />
    );
  if (slug === "implantes-dentarios")
    return (
      <PaginaImplanteAds
        organico={{
          ...partesOrganicas(slug, complemento),
          linkContextual: dados.conteudo?.linkContextual,
        }}
      />
    );

  return <PaginaDeTratamento slug={slug} complemento={complemento} />;
}
