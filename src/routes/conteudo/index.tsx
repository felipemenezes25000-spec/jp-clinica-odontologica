import { createFileRoute } from "@tanstack/react-router";

import { ComplementoDaPagina } from "@/components/site/conteudo/Guia";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { SkipLink } from "@/components/site/SkipLink";
import { dadosDoIndice } from "@/lib/conteudo/dados-do-indice";
import {
  DESTINOS_COMPLEMENTARES_PUBLICADOS,
  type DestinoComplementarPublicado,
} from "@/lib/conteudo/destinos-complementares";
import { obterConteudo } from "@/lib/conteudo/obter-conteudo";
import { INDICE_DE_ARTIGOS, resumoDoIndice } from "@/lib/conteudo/indice";
import { tratamentoDoArtigo } from "@/lib/conteudo/relacionados";
import { NOME_DO_INDICE } from "@/lib/conteudo/resumo";
import { RESPONSAVEL_TECNICA, SITE_URL } from "@/lib/jp";
import { jsonLdSeguro } from "@/lib/jsonLd";
import { metaImagemSocial } from "@/lib/seo";

const TITULO = "Dúvidas de saúde bucal, respondidas | JP Clínica";
const DESCRICAO =
  "Respostas diretas a dúvidas comuns sobre canal, gengiva, siso, próteses e DTM, revisadas pela responsável técnica da JP Clínica.";

const TEMAS = [
  {
    id: "higiene",
    titulo: "Higiene, alimentação e prevenção",
    slugs: [
      "alcance-da-escovacao",
      "fio-dental-ou-escova-interdental",
      "creme-dental-com-fluor",
      "quando-trocar-a-escova",
      "acucar-entre-as-refeicoes",
      "bebidas-acidas-e-erosao-dentaria",
      "enxaguante-bucal-quando-usar",
      "placa-bacteriana-ou-tartaro",
      "higiene-da-lingua",
      "protetor-bucal-no-esporte",
      "mancha-branca-no-esmalte",
    ],
  },
  {
    id: "infancia",
    titulo: "Saúde bucal na infância",
    slugs: [
      "primeiro-molar-permanente",
      "levar-o-bebe-ao-dentista",
      "ajudar-crianca-a-escovar",
      "selante-em-molares",
      "verniz-fluoretado-em-criancas",
      "dente-de-leite-perdido-cedo",
      "mordida-cruzada-na-infancia",
    ],
  },
  {
    id: "sintomas",
    titulo: "Dor, lesões e saúde geral",
    slugs: [
      "consulta-sangramento-gengival",
      "boca-seca-na-alimentacao",
      "trauma-rosto-ou-dente",
      "dente-quebrado-guardar-fragmento",
      "dente-permanente-arrancado-inteiro",
      "ferida-na-boca-que-nao-cicatriza",
      "tabaco-e-saude-da-boca",
      "diabetes-e-saude-gengival",
      "anticoagulante-e-procedimento-dentario",
    ],
  },
  {
    id: "consulta",
    titulo: "Consultas, exames e documentos",
    slugs: [
      "comunicacao-na-consulta",
      "como-explicar-queixa",
      "medicamentos-antes-da-consulta",
      "radiografia-odontologica-indicacao",
      "segunda-opiniao-em-odontologia",
      "consentimento-para-tratamento-odontologico",
      "pedir-copia-de-documentacao-odontologica",
      "anestesia-local-no-dentista",
      "medo-de-dentista-combinar-pausas",
      "higiene-bucal-com-cuidador",
    ],
  },
  {
    id: "ortodontia",
    titulo: "Aparelho e contenção",
    slugs: [
      "planejar-contencao-ortodontica",
      "ajuste-aparelho-que-machuca",
      "higiene-de-aparelho-fixo",
      "transferencia-tratamento-ortodontico",
    ],
  },
  {
    id: "restauracoes",
    titulo: "Próteses, restaurações e clareamento",
    slugs: [
      "protese-que-machuca",
      "restauracao-apos-canal",
      "ponte-fixa-como-higienizar",
      "como-guardar-dentadura",
      "coroa-dentaria-soltou",
      "restauracao-antiga-quando-reavaliar",
      "clareamento-e-restauracoes-visiveis",
      "sensibilidade-durante-clareamento",
    ],
  },
  {
    id: "acesso",
    titulo: "Convênios e atendimento pelo SUS",
    slugs: [
      "conferir-etapas-convenio",
      "reembolso-odontologico",
      "carencia-em-plano-odontologico",
      "coparticipacao-odontologica",
      "rede-credenciada-por-produto",
      "quando-procurar-ubs-saude-bucal",
    ],
  },
];

function agruparGuias() {
  const temas = TEMAS.map((tema) => ({ ...tema, destinos: [] as DestinoComplementarPublicado[] }));
  const outros = {
    id: "outros-guias",
    titulo: "Outros guias de saúde bucal",
    destinos: [] as DestinoComplementarPublicado[],
  };
  for (const destino of DESTINOS_COMPLEMENTARES_PUBLICADOS) {
    if (!destino.caminho.startsWith("/conteudo/")) continue;
    const slug = destino.caminho.slice("/conteudo/".length);
    const grupo = temas.find((tema) => tema.slugs.includes(slug)) ?? outros;
    grupo.destinos.push(destino);
  }
  return [...temas, outros].filter((grupo) => grupo.destinos.length > 0);
}

const GRUPOS_DE_GUIAS = agruparGuias();
const ITENS_DO_INDICE = [
  ...INDICE_DE_ARTIGOS,
  ...GRUPOS_DE_GUIAS.flatMap((grupo) =>
    grupo.destinos.map((destino) => ({
      slug: destino.caminho.slice("/conteudo/".length),
      pergunta: destino.titulo,
    })),
  ),
];

export const Route = createFileRoute("/conteudo/")({
  loader: () => obterConteudo({ data: "/conteudo" }),
  head: () => ({
    meta: [
      { title: TITULO },
      { name: "description", content: DESCRICAO },
      { property: "og:title", content: TITULO },
      { property: "og:description", content: DESCRICAO },
      { property: "og:url", content: `${SITE_URL}/conteudo` },
      ...metaImagemSocial({
        url: `${SITE_URL}/og.png`,
        largura: 1200,
        altura: 630,
        alt: "Marca da JP Clínica Odontológica",
      }),
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/conteudo` }],
    scripts: [
      { type: "application/ld+json", children: jsonLdSeguro(dadosDoIndice(ITENS_DO_INDICE)) },
    ],
  }),
  component: Indice,
});

function Indice() {
  const conteudo = Route.useLoaderData();
  return (
    <div className="site min-h-dvh">
      <SkipLink />
      <Header />
      <main id="conteudo" className="quadro py-[clamp(2rem,1rem+4vw,5rem)]">
        <h1 className="text-titulo max-w-[40rem]">{NOME_DO_INDICE}</h1>
        <p className="text-corpo mt-[var(--ritmo-2)] max-w-[46ch] text-tinta-suave">
          Respostas curtas e diretas, revisadas por {RESPONSAVEL_TECNICA.nome} (
          {RESPONSAVEL_TECNICA.registro}). Não substituem a avaliação no consultório.
        </p>
        {GRUPOS_DE_GUIAS.length > 0 && (
          <nav aria-label="Escolha um tema" className="mt-[var(--ritmo-2)]">
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-corpo">
              <li>
                <a className="link" href="#artigos">
                  Perguntas frequentes
                </a>
              </li>
              {GRUPOS_DE_GUIAS.map((grupo) => (
                <li key={grupo.id}>
                  <a className="link" href={`#guias-${grupo.id}`}>
                    {grupo.titulo}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <h2 id="artigos" className="text-3xl font-semibold tracking-tight mt-[var(--ritmo-3)]">
          Perguntas frequentes
        </h2>
        <ul className="mt-[var(--ritmo-2)] grid gap-4 md:grid-cols-2">
          {INDICE_DE_ARTIGOS.map((a) => {
            const tratamento = tratamentoDoArtigo(a.slug);
            return (
              <li key={a.slug} className="cartao p-5">
                <h3 className="text-frase">
                  <a href={`/conteudo/${a.slug}`} className="link">
                    {a.pergunta}
                  </a>
                </h3>
                <p className="text-pequeno mt-2 text-tinta-suave">{resumoDoIndice(a)}</p>
                {tratamento && (
                  <p className="text-pequeno mt-2">
                    Tratamento relacionado:{" "}
                    <a href={`/tratamentos/${tratamento.slug}`} className="link">
                      {tratamento.titulo}
                    </a>
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        {GRUPOS_DE_GUIAS.length > 0 && (
          <section aria-labelledby="guias" className="mt-[var(--ritmo-3)]">
            <h2 id="guias" className="text-3xl font-semibold tracking-tight">
              Guias por tema
            </h2>
            <div className="mt-[var(--ritmo-2)] grid items-start gap-5 md:grid-cols-2">
              {GRUPOS_DE_GUIAS.map((grupo) => (
                <section
                  className="cartao p-5"
                  key={grupo.id}
                  aria-labelledby={`guias-${grupo.id}`}
                >
                  <h3 className="text-frase" id={`guias-${grupo.id}`}>
                    {grupo.titulo}
                  </h3>
                  <ul className="mt-[var(--ritmo-1)] list-disc space-y-2 pl-5 text-corpo">
                    {grupo.destinos.map((destino) => (
                      <li key={destino.caminho}>
                        <a className="link" href={destino.caminho}>
                          {destino.titulo}
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </section>
        )}
        <ComplementoDaPagina conteudo={conteudo} />
      </main>
      <Footer />
    </div>
  );
}
