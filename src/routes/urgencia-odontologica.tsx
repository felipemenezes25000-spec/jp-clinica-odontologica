import { ComplementoDaPagina } from "@/components/site/conteudo/ComplementoDaPagina";
import { LinkNoTrecho } from "@/components/site/conteudo/LinkNoTrecho";
import { obterConteudo } from "@/lib/conteudo/obter-conteudo";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Clock, MapPin, MessageCircle, Phone } from "lucide-react";

import ogImage from "@/assets/fachada-2026-previa.jpg";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { SkipLink } from "@/components/site/SkipLink";
import { LINK_DA_ROTA } from "@/components/site/comoChegar/dados";
import { Trilha } from "@/components/site/conteudo/Trilha";
import { contatoWhatsApp } from "@/lib/contato";
// Alias de propósito: o índice leve (sem o corpo dos artigos) entra com o nome ARTIGOS, para o
// corpo do arquivo seguir igual (a assinatura do sitemap lê o corpo e o lastmod não pode mudar).
import { INDICE_DE_ARTIGOS as ARTIGOS } from "@/lib/conteudo/indice";
import { URGENCIA_TEXTO } from "@/lib/conteudo/urgencia";
import { dadosEstruturadosDaUrgencia } from "@/lib/dadosEstruturados";
import { CLINICA, HISTORIA, RESPONSAVEL_TECNICA, SITE_URL, URGENCIA } from "@/lib/jp";
import { DIMENSOES_FACHADA_OG, descricaoLocal, metaImagemSocial, tituloLocal } from "@/lib/seo";

/**
 * URGÊNCIA ODONTOLÓGICA (04/12/2026).
 *
 * Fato operacional confirmado: o horário de urgência (URGENCIA, jp.ts), o
 * WhatsApp principal, o fixo e o endereço. O texto clínico (o que é urgência,
 * o que fazer até a consulta, sinais de alarme) é URGENCIA_TEXTO, aprovado pela
 * responsável técnica em 04/12/2026 e renderizado sem alteração. As dúvidas
 * clínicas apontam para os artigos que ela já aprovou, e só os publicados
 * entram (um artigo despublicado some daqui).
 */
const TITULO = tituloLocal("Urgência odontológica");
const DESCRICAO = descricaoLocal(
  `Urgência odontológica de ${URGENCIA.horario.toLowerCase()}, na ${CLINICA.local.bairro}, região da ${HISTORIA.regiaoAtual}.`,
  `WhatsApp ${CLINICA.whatsapp} ou fixo ${CLINICA.telefoneFixo}.`,
);
const URL = `${SITE_URL}/urgencia-odontologica`;

/** Dúvidas que costumam vir junto com uma urgência, já aprovadas pela RT. */
const SLUGS_RELACIONADOS = [
  "tratamento-de-canal",
  "siso-precisa-extrair",
  "gengiva-sangrando",
  "dor-na-mandibula-dtm",
];
const RELACIONADOS = ARTIGOS.filter((a) => SLUGS_RELACIONADOS.includes(a.slug));

export const Route = createFileRoute("/urgencia-odontologica")({
  loader: () => obterConteudo({ data: "/urgencia-odontologica" }),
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
    scripts: [{ type: "application/ld+json", children: dadosEstruturadosDaUrgencia() }],
  }),
  component: Urgencia,
});

function Urgencia() {
  const conteudo = Route.useLoaderData();
  const wa = contatoWhatsApp("urgencia");

  return (
    <div className="site min-h-dvh">
      <SkipLink />
      <Header />
      <main id="conteudo" className="quadro py-[clamp(2rem,1rem+4vw,5rem)]">
        <Trilha
          itens={[{ nome: "Início", href: "/" }, { nome: "Urgência odontológica" }]}
          className="mb-4"
        />
        <h1 className="text-titulo max-w-[40rem]">
          Urgência odontológica na {CLINICA.local.bairro}, região da {HISTORIA.regiaoAtual}
        </h1>
        <p className="text-corpo mt-[var(--ritmo-2)] max-w-[60ch]">
          <strong>
            A {CLINICA.nome} atende urgências de {URGENCIA.horario.toLowerCase()}.
          </strong>{" "}
          Fale com a recepção pelo WhatsApp ou pelo telefone antes de vir.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a href={wa} target="_blank" rel="noopener noreferrer" className="botao botao-acento">
            <MessageCircle aria-hidden="true" />
            WhatsApp {CLINICA.whatsapp} <ArrowUpRight aria-hidden="true" />
          </a>
          <a href={CLINICA.telefoneFixoHref} className="botao botao-chao">
            <Phone aria-hidden="true" />
            Ligar para o fixo {CLINICA.telefoneFixo}
          </a>
        </div>

        <p className="cartao text-corpo mt-[var(--ritmo-3)] max-w-[46rem] p-5 font-medium">
          {URGENCIA_TEXTO.respostaDireta}
        </p>

        <div className="mt-[var(--ritmo-3)] grid grid-cols-1 gap-4 md:grid-cols-2">
          <section className="cartao p-5" aria-labelledby="urg-horario">
            <h2 id="urg-horario" className="text-frase flex items-center gap-2">
              <Clock aria-hidden="true" className="size-5" />
              Horário de urgência
            </h2>
            <p className="text-corpo mt-2">{URGENCIA.horario}</p>
            <p className="text-pequeno mt-2 text-tinta-suave">
              Em uma emergência fora desse horário, procure um pronto-socorro.
            </p>
          </section>

          <section className="cartao p-5" aria-labelledby="urg-contato">
            <h2 id="urg-contato" className="text-frase flex items-center gap-2">
              <Phone aria-hidden="true" className="size-5" />
              Como falar com a recepção
            </h2>
            <ul className="text-corpo mt-2 grid gap-1">
              <li>
                WhatsApp e ligações (principal):{" "}
                <a href={wa} target="_blank" rel="noopener noreferrer" className="link">
                  {CLINICA.whatsapp}
                </a>
              </li>
              <li>
                Telefone fixo:{" "}
                <a href={CLINICA.telefoneFixoHref} className="link">
                  {CLINICA.telefoneFixo}
                </a>
              </li>
            </ul>
          </section>

          <section className="cartao p-5 md:col-span-2" aria-labelledby="urg-endereco">
            <h2 id="urg-endereco" className="text-frase flex items-center gap-2">
              <MapPin aria-hidden="true" className="size-5" />
              Endereço
            </h2>
            <address className="text-corpo mt-2 not-italic">{CLINICA.endereco}</address>
            <div className="mt-4 flex flex-wrap gap-3">
              <a
                href={LINK_DA_ROTA}
                target="_blank"
                rel="noopener noreferrer"
                className="botao botao-chao"
              >
                Traçar rota
              </a>
              <a
                href="/como-chegar"
                className="botao botao-chao max-w-full !whitespace-normal text-center"
              >
                Como chegar e pontos de referência
              </a>
            </div>
          </section>
        </div>

        <div className="max-w-[46rem]">
          {URGENCIA_TEXTO.secoes.map((s) => (
            <section key={s.titulo} className="mt-[var(--ritmo-3)]">
              <h2 className="text-frase">{s.titulo}</h2>
              <p className="text-corpo mt-[var(--ritmo-1)]">{s.texto}</p>
            </section>
          ))}

          <section className="mt-[var(--ritmo-3)]" aria-labelledby="urg-alarme">
            <h2 id="urg-alarme" className="text-frase">
              Sinais de alarme
            </h2>
            <p className="text-corpo mt-[var(--ritmo-1)]">{URGENCIA_TEXTO.sinaisDeAlarme}</p>
          </section>

          <section className="mt-[var(--ritmo-3)]" aria-labelledby="urg-referencias">
            <h2 id="urg-referencias" className="text-frase">
              Referências
            </h2>
            <ul className="text-pequeno mt-[var(--ritmo-1)] list-disc space-y-2 pl-5">
              {URGENCIA_TEXTO.referencias.map((r) => (
                <li key={r.url}>
                  <a href={r.url} className="link" target="_blank" rel="noopener noreferrer">
                    {r.titulo}
                  </a>{" "}
                  — {r.fonte}
                </li>
              ))}
            </ul>
          </section>
        </div>

        {RELACIONADOS.length > 0 && (
          <section className="mt-[var(--ritmo-3)]" aria-labelledby="urg-duvidas">
            <h2 id="urg-duvidas" className="text-frase">
              Dúvidas revisadas pela responsável técnica
            </h2>
            <p className="text-pequeno mt-1 text-tinta-suave">
              Respostas aprovadas por {RESPONSAVEL_TECNICA.nome}, {RESPONSAVEL_TECNICA.registro}.
            </p>
            <ul className="text-corpo mt-2 grid gap-1">
              {RELACIONADOS.map((a) => (
                <li key={a.slug}>
                  <a href={`/conteudo/${a.slug}`} className="link">
                    {a.pergunta}
                  </a>
                </li>
              ))}
              <li>
                <a href="/conteudo/dente-quebrado-guardar-fragmento" className="link">
                  Como guardar o fragmento de um dente quebrado
                </a>
              </li>
              <li>
                <a href="/conteudo/trauma-rosto-ou-dente" className="link">
                  Quando buscar atendimento após um trauma no rosto ou no dente
                </a>
              </li>
            </ul>
            <LinkNoTrecho
              titulo="Dúvidas revisadas pela responsável técnica"
              link={conteudo?.linkContextual}
            />
          </section>
        )}

        <p className="text-pequeno mt-[var(--ritmo-3)] max-w-[60ch] text-tinta-suave">
          Conteúdo informativo, aprovado por {RESPONSAVEL_TECNICA.nome},{" "}
          {RESPONSAVEL_TECNICA.registro}, em 04/12/2026. Não substitui a avaliação de um
          cirurgião-dentista.
        </p>
        <ComplementoDaPagina conteudo={conteudo} />
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="botao botao-acento mt-[var(--ritmo-3)] max-w-full !whitespace-normal text-center"
        >
          <MessageCircle aria-hidden="true" />
          Consultar horário no WhatsApp
        </a>
      </main>
      <Footer />
    </div>
  );
}
