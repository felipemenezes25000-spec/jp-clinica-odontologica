import type { ReactNode } from "react";
import type { LinkContextual } from "@/lib/conteudo/links-contextuais";
import { LinkNoTrecho } from "./LinkNoTrecho";

import { FloatingCTA } from "@/components/site/FloatingCTA";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { SkipLink } from "@/components/site/SkipLink";
import { contatoWhatsApp } from "@/lib/contato";
import type { Artigo } from "@/lib/conteudo/artigos";
import { NOME_DO_INDICE } from "@/lib/conteudo/resumo";
import { outrosArtigos, tratamentoDoArtigo } from "@/lib/conteudo/relacionados";
import { CLINICA, HISTORIA, RESPONSAVEL_TECNICA } from "@/lib/jp";
import { Trilha } from "./Trilha";

const dataBR = (iso: string) => iso.split("-").reverse().join("/");

/**
 * Onde a clínica fica — a MESMA frase em todo artigo, montada de `jp.ts` (é o
 * texto da FAQ de endereço). Fato fixo e igual em todas as páginas: não varia
 * por palavra-chave, não vira página-porta e não repete o bairro além desta
 * linha. Não diz que a clínica realiza o procedimento do artigo.
 */
const ONDE_FICA = `A ${CLINICA.nome} fica na ${CLINICA.local.logradouro} — ${CLINICA.local.bairro}, região da ${HISTORIA.regiaoAtual}, em ${CLINICA.local.cidade}. Atendemos ${CLINICA.horario.toLowerCase()}.`;

/** Página de um artigo clínico aprovado. Todo o texto vem do HTML do servidor. */
export function PaginaDeArtigo({
  artigo,
  complemento,
  linkContextual,
}: {
  artigo: Artigo;
  complemento?: ReactNode;
  linkContextual?: LinkContextual | undefined;
}) {
  const tratamento = tratamentoDoArtigo(artigo.slug);
  const leiaTambem = outrosArtigos(artigo.slug, 3);
  // Mensagem NEUTRA de propósito: não cita o tema de saúde do artigo. Quem lê
  // sobre canal ou DTM não deve ver o assunto gravado na conversa só por ter
  // clicado; a recepção pergunta o motivo.
  const wa = contatoWhatsApp("agendar");
  const revisor =
    artigo.revisorExterno ??
    (artigo.revisor === RESPONSAVEL_TECNICA.nome ? RESPONSAVEL_TECNICA : null);

  return (
    <div className="site min-h-dvh">
      <SkipLink />
      <Header />
      <main id="conteudo" className="quadro py-[clamp(2rem,1rem+4vw,5rem)]">
        {/* Os nomes são os do BreadcrumbList do JSON-LD (dadosDoArtigo). */}
        <Trilha
          itens={[
            { nome: "Início", href: "/" },
            { nome: NOME_DO_INDICE, href: "/conteudo" },
            { nome: artigo.pergunta },
          ]}
        />

        <article className="mt-[var(--ritmo-2)] max-w-[46rem]">
          <h1 className="text-[clamp(1.875rem,1.125rem+3.8vw,4.75rem)] leading-none [overflow-wrap:anywhere]">
            {artigo.pergunta}
          </h1>
          <p className="text-pequeno mt-[var(--ritmo-1)] text-tinta-suave">
            Revisado por {artigo.revisor}
            {revisor ? `, ${revisor.registro}` : ""} · revisão em {dataBR(artigo.revisadoEm)}
          </p>

          <p className="cartao text-corpo mt-[var(--ritmo-2)] p-5 font-medium">
            {artigo.respostaDireta}
          </p>
          <a
            href={contatoWhatsApp("duvida")}
            className="botao botao-acento mt-5 whitespace-normal text-center"
            rel="noreferrer"
          >
            Falar pelo WhatsApp
          </a>

          {artigo.secoes.map((s) => (
            <section key={s.titulo} className="mt-[var(--ritmo-3)]">
              <h2 className="text-frase">{s.titulo}</h2>
              <p className="text-corpo mt-[var(--ritmo-1)]">{s.texto}</p>
              <LinkNoTrecho titulo={s.titulo} link={linkContextual} />
            </section>
          ))}

          <section className="mt-[var(--ritmo-3)]">
            <h2 className="text-frase">Quando procurar avaliação</h2>
            <p className="text-corpo mt-[var(--ritmo-1)]">{artigo.quandoProcurarAvaliacao}</p>
          </section>

          <section className="mt-[var(--ritmo-3)]">
            <h2 className="text-frase">Limites desta informação</h2>
            <p className="text-corpo mt-[var(--ritmo-1)]">{artigo.limitacoes}</p>
          </section>

          <section className="mt-[var(--ritmo-3)]" aria-labelledby="art-avaliacao">
            <h2 id="art-avaliacao" className="text-frase">
              Agende uma avaliação
            </h2>
            <p className="text-corpo mt-[var(--ritmo-1)]">
              {ONDE_FICA}{" "}
              <a href={CLINICA.mapsHref} className="link" target="_blank" rel="noopener noreferrer">
                Ver no mapa
              </a>
            </p>
            <div className="mt-[var(--ritmo-1)] flex flex-wrap gap-3">
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="botao botao-acento whitespace-normal text-center"
              >
                Agendar avaliação pelo WhatsApp
              </a>
              <a href={CLINICA.telefoneHref} className="botao botao-chao">
                Ligar: {CLINICA.telefone}
              </a>
              {tratamento && (
                <a
                  href={`/tratamentos/${tratamento.slug}`}
                  className="botao botao-chao whitespace-normal text-center"
                >
                  {tratamento.titulo} na JP
                </a>
              )}
            </div>
          </section>

          <section className="mt-[var(--ritmo-3)]" aria-labelledby="art-leia-tambem">
            <h2 id="art-leia-tambem" className="text-frase">
              Outras dúvidas de saúde bucal
            </h2>
            <ul className="text-corpo mt-[var(--ritmo-1)] list-disc space-y-2 pl-5">
              {leiaTambem.map((o) => (
                <li key={o.slug}>
                  <a href={`/conteudo/${o.slug}`} className="link">
                    {o.pergunta}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-[var(--ritmo-1)]">
              <a href="/conteudo" className="link">
                Ver todas as dúvidas
              </a>
            </p>
          </section>

          <section className="mt-[var(--ritmo-3)]">
            <h2 className="text-frase">Referências</h2>
            <ul className="text-pequeno mt-[var(--ritmo-1)] list-disc space-y-2 pl-5">
              {artigo.referencias.map((r) => (
                <li key={r.url}>
                  <a href={r.url} className="link" target="_blank" rel="noopener noreferrer">
                    {r.titulo}
                  </a>{" "}
                  — {r.fonte}
                </li>
              ))}
            </ul>
          </section>

          <p className="text-pequeno mt-[var(--ritmo-3)] text-tinta-suave">
            Conteúdo informativo. Não substitui consulta nem exame com cirurgião-dentista. Publicado
            em {dataBR(artigo.publicadoEm)}.
          </p>
        </article>
        {complemento}
      </main>
      <Footer />
      {/* O CTA que acompanha a rolagem: no celular, a barra fixa com telefone e
          WhatsApp (#cta-mobile). Sem `assunto`, a mensagem é a neutra do site. */}
      <FloatingCTA />
    </div>
  );
}
