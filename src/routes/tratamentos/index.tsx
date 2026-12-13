import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import ogImage from "@/assets/fachada-2026-previa.jpg";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { SkipLink } from "@/components/site/SkipLink";
import { ComplementoDaPagina } from "@/components/site/conteudo/ComplementoDaPagina";
import { Trilha } from "@/components/site/conteudo/Trilha";
import { RESUMOS } from "@/components/site/tratamento/resumos";
import { DESTINOS_COMPLEMENTARES_PUBLICADOS } from "@/lib/conteudo/destinos-complementares";
import { obterConteudo } from "@/lib/conteudo/obter-conteudo";
import { contatoWhatsApp } from "@/lib/contato";
import { NOME_DO_HUB, dadosEstruturadosDoHubDeTratamentos } from "@/lib/dadosEstruturados";
import { CLINICA, HISTORIA, SITE_URL, TRATAMENTOS } from "@/lib/jp";
import { DIMENSOES_FACHADA_OG, descricaoLocal, metaImagemSocial, tituloLocal } from "@/lib/seo";

const guiasDeTratamentos = DESTINOS_COMPLEMENTARES_PUBLICADOS.filter((destino) =>
  destino.caminho.startsWith("/tratamentos/"),
);
const totalDePaginas = TRATAMENTOS.length + guiasDeTratamentos.length;
const caminhoDosAlinhadores = "/tratamentos/alinhadores-transparentes";
const TITULO = tituloLocal("Tratamentos odontológicos");
const DESCRICAO = descricaoLocal(
  `Conheça as ${String(totalDePaginas)} páginas de tratamentos da JP Clínica, incluindo implantes, ortodontia e alinhadores transparentes Invisalign.`,
  `${CLINICA.local.bairro}, ${HISTORIA.regiaoAtual}.`,
);
const URL = `${SITE_URL}/tratamentos`;

const GUIAS_PARA_DECIDIR = [
  {
    titulo: "Implantes e próteses",
    links: [
      ["Quanto custa um implante?", "/conteudo/quanto-custa-implante-dentario"],
      ["Avaliar a falta de um dente", "/tratamentos/implantes-dentarios"],
      ["Comparar dentadura e prótese protocolo", "/conteudo/dentadura-ou-protocolo"],
    ],
  },
  {
    titulo: "Alinhadores e ortodontia",
    links: [
      ["Avaliar Invisalign na JP", caminhoDosAlinhadores],
      [
        "Entender a diferença entre Invisalign e outros alinhadores",
        "/conteudo/como-funcionam-os-alinhadores#duvida-1",
      ],
      ["Comparar propostas de alinhadores", `${caminhoDosAlinhadores}#orcamento-de-alinhadores`],
    ],
  },
  {
    titulo: "Odontopediatria",
    links: [
      ["Conhecer o atendimento infantil", "/tratamentos/odontopediatria"],
      ["Preparar a consulta de uma criança com medo", "/tratamentos/odontopediatria#etapas"],
      [
        "Entender quando conversar sobre óxido nitroso",
        "/tratamentos/odontopediatria#orientacoes-e-duvidas",
      ],
    ],
  },
  {
    titulo: "Estética e preservação dental",
    links: [
      ["Avaliar clareamento dental", "/tratamentos/clareamento-dental"],
      ["Avaliar facetas em dentes com restaurações", "/tratamentos/facetas"],
      [
        "Comparar faceta e restauração em resina",
        "/tratamentos/restauracoes#faceta-ou-restauracao-em-resina",
      ],
    ],
  },
  {
    titulo: "Urgência e tratamento de canal",
    links: [
      ["Consultar encaixe por dor de dente", "/urgencia-odontologica#urg-contato"],
      ["Buscar orientação para dente quebrado", "/urgencia-odontologica#urg-duvidas"],
      ["Avaliar tratamento de canal", "/tratamentos/endodontia"],
    ],
  },
] as const;

export const Route = createFileRoute("/tratamentos/")({
  loader: () => obterConteudo({ data: "/tratamentos" }),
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
    scripts: [
      {
        type: "application/ld+json",
        children: dadosEstruturadosDoHubDeTratamentos(guiasDeTratamentos),
      },
    ],
  }),
  component: IndiceDeTratamentos,
});

function IndiceDeTratamentos() {
  const wa = contatoWhatsApp("orientacao");
  const conteudo = Route.useLoaderData();

  return (
    <div className="site min-h-dvh">
      <SkipLink />
      <Header />
      <main id="conteudo" className="quadro py-[clamp(2rem,1rem+4vw,5rem)]">
        <Trilha itens={[{ nome: "Início", href: "/" }, { nome: NOME_DO_HUB }]} className="mb-4" />
        <h1 className="text-titulo max-w-[40rem]">Tratamentos odontológicos na Freguesia do Ó</h1>
        <p className="text-corpo mt-[var(--ritmo-2)] max-w-[52ch] text-tinta-suave">
          Conheça os tratamentos da {CLINICA.nome}, na {CLINICA.local.bairro}, região da Freguesia
          do Ó. Veja como funciona cada opção e o que conversar com o dentista durante a avaliação.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="botao botao-acento w-full sm:w-auto"
          >
            Falar no WhatsApp <ArrowUpRight aria-hidden="true" />
          </a>
          <a href="#lista-de-tratamentos" className="botao botao-chao w-full sm:w-auto">
            Ver tratamentos
          </a>
        </div>

        <section className="mt-6" aria-labelledby="hub-guia-de-decisao">
          <h2 id="hub-guia-de-decisao" className="text-frase">
            O que você quer resolver?
          </h2>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {GUIAS_PARA_DECIDIR.map(({ titulo, links }) => (
              <details key={titulo} className="cartao px-4 py-2">
                <summary className="cursor-pointer py-2 font-semibold">{titulo}</summary>
                <ul className="text-pequeno space-y-2 pb-3">
                  {links.map(([rotulo, href]) => (
                    <li key={rotulo}>
                      <a className="link" href={href}>
                        {rotulo}
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </section>

        <ul
          id="lista-de-tratamentos"
          className="mt-[var(--ritmo-3)] grid gap-4 md:grid-cols-2"
          tabIndex={-1}
        >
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
            Outras áreas de atendimento
          </h2>
          <ul className="mt-[var(--ritmo-2)] grid gap-4 md:grid-cols-2">
            {guiasDeTratamentos.map((guia) => (
              <li key={guia.caminho} className="cartao p-5">
                <h3 className="text-frase">
                  <a href={guia.caminho} className="link">
                    {guia.titulo}
                  </a>
                </h3>
                {guia.caminho === caminhoDosAlinhadores && (
                  <p className="text-pequeno mt-2 text-tinta-suave">
                    A JP oferece alinhadores <strong>Invisalign</strong>. Veja o que a dentista
                    avalia e como funciona o acompanhamento na JP.
                  </p>
                )}
              </li>
            ))}
          </ul>
          <p className="text-pequeno mt-4 text-tinta-suave">
            A equipe também atende pacientes com necessidades especiais.
          </p>
        </section>

        <ComplementoDaPagina conteudo={conteudo} />

        <section className="cartao mt-[var(--ritmo-3)] p-5" aria-labelledby="hub-onde">
          <h2 id="hub-onde" className="text-frase">
            Onde fica
          </h2>
          <p className="text-pequeno mt-2 text-tinta-suave">
            {CLINICA.endereco} · {CLINICA.horario}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href={contatoWhatsApp("duvida")}
              target="_blank"
              rel="noopener noreferrer"
              className="botao botao-acento"
            >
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
