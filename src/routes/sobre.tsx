import { ComplementoDaPagina } from "@/components/site/conteudo/ComplementoDaPagina";
import { obterConteudo } from "@/lib/conteudo/obter-conteudo";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import ogImage from "@/assets/fachada-2026-previa.jpg";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { SkipLink } from "@/components/site/SkipLink";
import { Trilha } from "@/components/site/conteudo/Trilha";
import { contatoWhatsApp } from "@/lib/contato";
import { dadosEstruturadosDoSobre } from "@/lib/dadosEstruturados";
import {
  CLINICA,
  DESAMBIGUACAO,
  EQUIPE,
  HISTORIA,
  HISTORIA_EM_FRASES,
  MISSAO,
  RESPONSAVEL_TECNICA,
  SITE_URL,
  ehDentista,
} from "@/lib/jp";
import { DIMENSOES_FACHADA_OG, descricaoLocal, metaImagemSocial, tituloLocal } from "@/lib/seo";

/**
 * SOBRE A CLÍNICA (04/12/2026).
 *
 * Existe para responder sem ambiguidade duas perguntas que buscadores e IAs
 * erravam: "desde quando a clínica existe" (uma IA leu "na Freguesia do Ó
 * desde 2024" como fundação) e "é a mesma coisa que a JP Odonto" (não é: a
 * frase de DESAMBIGUACAO foi confirmada pelo Felipe). Tudo aqui sai de jp.ts:
 * história, equipe, responsável técnica e os dados legais. Nada clínico.
 */
const TITULO = tituloLocal("Sobre a clínica");
const DESCRICAO = descricaoLocal(
  `Quem é a ${CLINICA.nome}: história desde ${String(HISTORIA.fundacao)}, equipe, responsável técnica e registro no CRO-SP.`,
  "Clínica independente na Vila Bruna, região da Freguesia do Ó.",
);
const URL = `${SITE_URL}/sobre`;
/** Dentistas primeiro, depois quem é de outro conselho — a mesma ordem da grade da home. */
const EQUIPE_EM_ORDEM = [...EQUIPE.filter(ehDentista), ...EQUIPE.filter((p) => !ehDentista(p))];

export const Route = createFileRoute("/sobre")({
  loader: () => obterConteudo({ data: "/sobre" }),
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
    scripts: [{ type: "application/ld+json", children: dadosEstruturadosDoSobre() }],
  }),
  component: Sobre,
});

function Sobre() {
  const wa = contatoWhatsApp("orientacao");

  return (
    <div className="site min-h-dvh">
      <SkipLink />
      <Header />
      <main id="conteudo" className="quadro py-[clamp(2rem,1rem+4vw,5rem)]">
        <Trilha
          itens={[{ nome: "Início", href: "/" }, { nome: "Sobre a clínica" }]}
          className="mb-4"
        />
        <h1 className="text-titulo max-w-[40rem]">Sobre a {CLINICA.nome}</h1>
        <p className="text-corpo mt-[var(--ritmo-2)] max-w-[60ch]">
          <strong>{DESAMBIGUACAO}</strong>
        </p>
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="botao botao-acento mt-4 max-w-full !whitespace-normal text-center"
        >
          Falar com a JP no WhatsApp <ArrowUpRight aria-hidden="true" />
        </a>

        <section className="mt-[var(--ritmo-3)]" aria-labelledby="sobre-historia">
          <h2 id="sobre-historia" className="text-frase">
            Nossa história
          </h2>
          <ul className="text-corpo mt-2 grid max-w-[60ch] gap-2 text-tinta-suave">
            {HISTORIA_EM_FRASES.map((frase) => (
              <li key={frase}>{frase}</li>
            ))}
          </ul>
          <p className="text-corpo mt-4 max-w-[60ch] text-tinta-suave">
            Missão da clínica: “{MISSAO}”
          </p>
        </section>

        <section className="cartao mt-[var(--ritmo-3)] p-5" aria-labelledby="sobre-rt">
          <h2 id="sobre-rt" className="text-frase">
            Responsável técnica
          </h2>
          <p className="text-corpo mt-2">
            {RESPONSAVEL_TECNICA.nome} · {RESPONSAVEL_TECNICA.registro}
          </p>
          {RESPONSAVEL_TECNICA.papel && (
            <p className="text-pequeno text-tinta-suave">{RESPONSAVEL_TECNICA.papel}</p>
          )}
        </section>

        <section className="mt-[var(--ritmo-3)]" aria-labelledby="sobre-equipe">
          <h2 id="sobre-equipe" className="text-frase">
            Equipe
          </h2>
          <ul className="mt-2 grid gap-3 md:grid-cols-2">
            {EQUIPE_EM_ORDEM.map((p) => (
              <li key={p.nome} className="cartao p-4">
                <p className="text-corpo font-semibold">{p.nome}</p>
                {p.papel && <p className="text-pequeno text-tinta-suave">{p.papel}</p>}
                {p.especialidade && (
                  <p className="text-pequeno text-tinta-suave">{p.especialidade}</p>
                )}
                {p.registro && <p className="text-pequeno text-tinta-suave">{p.registro}</p>}
              </li>
            ))}
          </ul>
        </section>

        <section className="cartao mt-[var(--ritmo-3)] p-5" aria-labelledby="sobre-dados">
          <h2 id="sobre-dados" className="text-frase">
            Dados da clínica
          </h2>
          <dl className="text-pequeno mt-2 grid gap-1 text-tinta-suave">
            <div>
              <dt className="inline font-semibold text-tinta">Razão social: </dt>
              <dd className="inline">{CLINICA.razaoSocial}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-tinta">CNPJ: </dt>
              <dd className="inline">{CLINICA.cnpj}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-tinta">Inscrição da clínica: </dt>
              <dd className="inline">{CLINICA.inscricaoCro}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-tinta">Endereço: </dt>
              <dd className="inline">{CLINICA.endereco}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-tinta">Horário: </dt>
              <dd className="inline">{CLINICA.horario}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-tinta">WhatsApp e ligações (principal): </dt>
              <dd className="inline">
                <a href={CLINICA.telefoneHref} className="link">
                  {CLINICA.telefone}
                </a>
              </dd>
            </div>
            <div>
              <dt className="inline font-semibold text-tinta">Telefone fixo: </dt>
              <dd className="inline">
                <a href={CLINICA.telefoneFixoHref} className="link">
                  {CLINICA.telefoneFixo}
                </a>
              </dd>
            </div>
            <div>
              <dt className="inline font-semibold text-tinta">Site oficial: </dt>
              <dd className="inline">{SITE_URL.replace("https://", "")}</dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href={contatoWhatsApp("agendar")}
              target="_blank"
              rel="noopener noreferrer"
              className="botao botao-acento"
            >
              Agendar pelo WhatsApp <ArrowUpRight aria-hidden="true" />
            </a>
            <a href="/tratamentos" className="botao botao-chao">
              Tratamentos
            </a>
            <a href="/como-chegar" className="botao botao-chao">
              Como chegar
            </a>
          </div>
        </section>
        <ComplementoDaPagina conteudo={Route.useLoaderData()} />
      </main>
      <Footer />
    </div>
  );
}
