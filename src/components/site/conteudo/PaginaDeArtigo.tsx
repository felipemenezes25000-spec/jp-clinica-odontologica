import { Link } from "@tanstack/react-router";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { SkipLink } from "@/components/site/SkipLink";
import type { Artigo } from "@/lib/conteudo/artigos";
import { RESPONSAVEL_TECNICA, TRATAMENTOS, whatsappLink } from "@/lib/jp";

const dataBR = (iso: string) => iso.split("-").reverse().join("/");

/** Página de um artigo clínico aprovado. Todo o texto vem do HTML do servidor. */
export function PaginaDeArtigo({ artigo }: { artigo: Artigo }) {
  const tratamento = TRATAMENTOS.find((t) => t.slug === artigo.tratamentoRelacionado);
  const revisor =
    artigo.revisorExterno ??
    (artigo.revisor === RESPONSAVEL_TECNICA.nome ? RESPONSAVEL_TECNICA : null);

  return (
    <div className="site min-h-dvh">
      <SkipLink />
      <Header />
      <main id="conteudo" className="quadro py-[clamp(2rem,1rem+4vw,5rem)]">
        <nav aria-label="Trilha" className="text-pequeno text-tinta-suave">
          <ol className="flex flex-wrap gap-2">
            <li>
              <a href="/" className="link">
                Início
              </a>{" "}
              ›
            </li>
            <li>
              <Link to="/conteudo" className="link">
                Dúvidas de saúde bucal
              </Link>{" "}
              ›
            </li>
            <li aria-current="page">{artigo.pergunta}</li>
          </ol>
        </nav>

        <article className="mt-[var(--ritmo-2)] max-w-[46rem]">
          <h1 className="text-titulo">{artigo.pergunta}</h1>
          <p className="text-pequeno mt-[var(--ritmo-1)] text-tinta-suave">
            Revisado por {artigo.revisor}
            {revisor ? `, ${revisor.registro}` : ""} · revisão em {dataBR(artigo.revisadoEm)}
          </p>

          <p className="cartao text-corpo mt-[var(--ritmo-2)] p-5 font-medium">
            {artigo.respostaDireta}
          </p>

          {artigo.secoes.map((s) => (
            <section key={s.titulo} className="mt-[var(--ritmo-3)]">
              <h2 className="text-frase">{s.titulo}</h2>
              <p className="text-corpo mt-[var(--ritmo-1)]">{s.texto}</p>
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

          <div className="mt-[var(--ritmo-3)] flex flex-wrap gap-3">
            <a
              href={whatsappLink(
                "Olá! Li um conteúdo no site da JP e gostaria de agendar uma avaliação.",
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="botao botao-acento"
            >
              Agendar avaliação pelo WhatsApp
            </a>
            {tratamento && (
              <a href={`/tratamentos/${tratamento.slug}`} className="botao botao-chao">
                {tratamento.titulo} na JP
              </a>
            )}
          </div>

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
      </main>
      <Footer />
    </div>
  );
}
