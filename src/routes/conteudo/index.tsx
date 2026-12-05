import { createFileRoute } from "@tanstack/react-router";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { SkipLink } from "@/components/site/SkipLink";
import { dadosDoIndice } from "@/lib/conteudo/dados-do-indice";
import { INDICE_DE_ARTIGOS, resumoDoIndice } from "@/lib/conteudo/indice";
import { tratamentoDoArtigo } from "@/lib/conteudo/relacionados";
import { NOME_DO_INDICE } from "@/lib/conteudo/resumo";
import { RESPONSAVEL_TECNICA, SITE_URL } from "@/lib/jp";
import { jsonLdSeguro } from "@/lib/jsonLd";
import { metaImagemSocial } from "@/lib/seo";

const TITULO = "Dúvidas de saúde bucal, respondidas | JP Clínica";
const DESCRICAO =
  "Respostas diretas a dúvidas comuns sobre canal, gengiva, siso, próteses e DTM, revisadas pela responsável técnica da JP Clínica.";

export const Route = createFileRoute("/conteudo/")({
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
    scripts: [{ type: "application/ld+json", children: jsonLdSeguro(dadosDoIndice()) }],
  }),
  component: Indice,
});

function Indice() {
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
        <ul className="mt-[var(--ritmo-3)] grid gap-4 md:grid-cols-2">
          {INDICE_DE_ARTIGOS.map((a) => {
            const tratamento = tratamentoDoArtigo(a.slug);
            return (
              <li key={a.slug} className="cartao p-5">
                <h2 className="text-frase">
                  <a href={`/conteudo/${a.slug}`} className="link">
                    {a.pergunta}
                  </a>
                </h2>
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
      </main>
      <Footer />
    </div>
  );
}
