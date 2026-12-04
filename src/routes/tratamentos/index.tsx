import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import ogImage from "@/assets/fachada-2026-previa.jpg";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { SkipLink } from "@/components/site/SkipLink";
import { Trilha } from "@/components/site/conteudo/Trilha";
import { RESUMOS } from "@/components/site/tratamento/resumos";
import { useContatoWhatsApp } from "@/components/site/useContatoWhatsApp";
import { NOME_DO_HUB, dadosEstruturadosDoHubDeTratamentos } from "@/lib/dadosEstruturados";
import { CLINICA, CUIDADOS_COMPLEMENTARES, SITE_URL, TRATAMENTOS } from "@/lib/jp";
import { DIMENSOES_FACHADA_OG, descricaoLocal, metaImagemSocial, tituloLocal } from "@/lib/seo";

/**
 * O ÍNDICE DE TRATAMENTOS (04/12/2026).
 *
 * Até aqui "Tratamentos" era só uma âncora da home, e as oito páginas de
 * tratamento dependiam de links soltos para o Google achá-las (a linha de base
 * de 04/12 viu só ~4 páginas do site no índice). Esta página é a porta única:
 * está no menu, no rodapé, na trilha de cada tratamento e no sitemap.
 *
 * Nada clínico novo aqui: cada cartão usa o mesmo resumo curto da grade da
 * home (resumos.ts) e leva à página do tratamento, onde está o conteúdo.
 */
const TITULO = tituloLocal("Tratamentos odontológicos");
const DESCRICAO = descricaoLocal(
  `Os ${String(TRATAMENTOS.length)} tratamentos da ${CLINICA.nome}, cada um com página própria: limpeza, clareamento, restaurações, implantes, próteses, ortodontia e mais.`,
  `${CLINICA.local.logradouro}, ${CLINICA.local.bairro}, região da Freguesia do Ó.`,
);
const URL = `${SITE_URL}/tratamentos`;

export const Route = createFileRoute("/tratamentos/")({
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
    scripts: [{ type: "application/ld+json", children: dadosEstruturadosDoHubDeTratamentos() }],
  }),
  component: IndiceDeTratamentos,
});

function IndiceDeTratamentos() {
  const wa = useContatoWhatsApp("orientacao");

  return (
    <div className="site min-h-dvh">
      <SkipLink />
      <Header />
      <main id="conteudo" className="quadro py-[clamp(2rem,1rem+4vw,5rem)]">
        <Trilha itens={[{ nome: "Início", href: "/" }, { nome: NOME_DO_HUB }]} className="mb-4" />
        <h1 className="text-titulo max-w-[40rem]">Tratamentos odontológicos na Freguesia do Ó</h1>
        <p className="text-corpo mt-[var(--ritmo-2)] max-w-[52ch] text-tinta-suave">
          Os {TRATAMENTOS.length} tratamentos com página própria na {CLINICA.nome}, na{" "}
          {CLINICA.local.bairro}, região da Freguesia do Ó. Cada página explica para quem costuma
          ser indicado, como funciona e as dúvidas mais comuns. A indicação de cada caso sai da
          avaliação com o dentista.
        </p>

        <ul className="mt-[var(--ritmo-3)] grid gap-4 md:grid-cols-2">
          {TRATAMENTOS.map((t) => (
            <li key={t.slug} className="cartao p-5">
              <h2 className="text-frase">
                <a href={`/tratamentos/${t.slug}`} className="link">
                  {t.titulo}
                </a>
              </h2>
              <p className="text-pequeno mt-2 text-tinta-suave">{RESUMOS[t.slug] ?? t.desc}</p>
            </li>
          ))}
        </ul>

        <section className="mt-[var(--ritmo-3)]" aria-labelledby="hub-outras">
          <h2 id="hub-outras" className="text-frase">
            Também atendemos
          </h2>
          <p className="text-pequeno mt-2 max-w-[60ch] text-tinta-suave">
            {CUIDADOS_COMPLEMENTARES.join(" · ")}.
          </p>
        </section>

        <section className="cartao mt-[var(--ritmo-3)] p-5" aria-labelledby="hub-onde">
          <h2 id="hub-onde" className="text-frase">
            Onde fica
          </h2>
          <p className="text-pequeno mt-2 text-tinta-suave">
            {CLINICA.endereco} · {CLINICA.horario}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <a href={wa} target="_blank" rel="noopener noreferrer" className="botao botao-acento">
              Tirar dúvidas no WhatsApp <ArrowUpRight aria-hidden="true" />
            </a>
            <a href="/como-chegar" className="botao botao-chao">
              Como chegar
            </a>
            <a href="/conteudo" className="botao botao-chao">
              Dúvidas de saúde bucal
            </a>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
