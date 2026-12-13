import { createFileRoute } from "@tanstack/react-router";

import { ComplementoDaPagina } from "@/components/site/conteudo/ComplementoDaPagina";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { SkipLink } from "@/components/site/SkipLink";
import { contatoWhatsApp } from "@/lib/contato";
import { dadosDoIndice } from "@/lib/conteudo/dados-do-indice";
import { GRUPOS_DE_GUIAS } from "@/lib/conteudo/temas-de-guias";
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
        <h1 className="text-[clamp(1.875rem,1.125rem+3.8vw,4.75rem)] leading-none max-w-[40rem]">
          {NOME_DO_INDICE}
        </h1>
        <p className="text-corpo mt-[var(--ritmo-2)] max-w-[46ch] text-tinta-suave">
          Respostas curtas e diretas, revisadas por {RESPONSAVEL_TECNICA.nome} (
          {RESPONSAVEL_TECNICA.registro}). Não substituem a avaliação no consultório.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <a
            href={contatoWhatsApp("duvida")}
            className="botao botao-acento whitespace-normal text-center"
            rel="noreferrer"
          >
            Falar pelo WhatsApp
          </a>
          <a href="#artigos" className="link inline-flex min-h-11 items-center">
            Ir para perguntas frequentes
          </a>
        </div>
        {!!conteudo?.temasDosGuias?.length && (
          <nav aria-label="Acervos por tratamento" className="cartao mt-7 p-5">
            <h2 className="text-frase">Guias por tratamento</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {conteudo.temasDosGuias.map(({ caminho, titulo }) => (
                <li key={caminho}>
                  <a href={caminho + "#guias-do-tratamento"} className="link">
                    {titulo}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {GRUPOS_DE_GUIAS.length > 0 && (
          <nav aria-label="Escolha um tema" className="mt-[var(--ritmo-2)]">
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-corpo">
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
        <div className="mt-[var(--ritmo-3)]">
          <a
            href={contatoWhatsApp("agendar")}
            className="botao botao-acento whitespace-normal text-center"
            rel="noreferrer"
          >
            Agendar avaliação pelo WhatsApp
          </a>
        </div>
      </main>
      <Footer />
    </div>
  );
}
