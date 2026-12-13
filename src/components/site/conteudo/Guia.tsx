import fotoAmanda from "@/assets/amanda.webp";
import { FloatingCTA } from "@/components/site/FloatingCTA";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { SkipLink } from "@/components/site/SkipLink";
import type { ConteudoComLinksDeLeitura } from "@/lib/conteudo/links-de-leitura";
import { contatoWhatsApp } from "@/lib/contato";
import { alinhadores, dadosDoGuia } from "@/lib/conteudo/cabecalho-guia";
import { Trilha } from "./Trilha";
import { Revisao, Secoes, Fontes, Perguntas } from "./ComplementoDaPagina";

export function PaginaDeGuia({
  caminho,
  conteudo,
}: {
  caminho: string;
  conteudo: ConteudoComLinksDeLeitura;
}) {
  const { titulo, texto, trilha } = dadosDoGuia(caminho, conteudo);
  return (
    <div className="site min-h-dvh">
      <SkipLink />
      <Header />
      <main id="conteudo" className="quadro py-[clamp(2rem,1rem+4vw,5rem)]">
        <Trilha itens={trilha} />
        <article className="mt-7 max-w-[50rem]">
          <h1 className="text-titulo [overflow-wrap:anywhere]">{titulo}</h1>
          <p className="mt-6 max-w-[64ch] text-corpo">{texto.introducao}</p>
          <Revisao data={conteudo.revisadoEm} />
          {caminho === alinhadores && (
            <aside className="cartao mt-7 flex flex-wrap items-center gap-5 p-5">
              <img
                src={fotoAmanda}
                width="116"
                height="140"
                className="rounded-2xl bg-[var(--menta)] object-cover"
                alt="Dra. Amanda"
              />
              <div className="min-w-[min(100%,15rem)] flex-1">
                <h2 className="text-frase">Invisalign na JP</h2>
                <p className="mt-2 text-corpo">
                  A JP oferece Invisalign com a Dra. Amanda, CROSP 169.185. Ela atua em ortodontia e
                  clínica geral na Freguesia do Ó.
                </p>
                <a className="link mt-3 inline-block" href="/tratamentos/ortodontia">
                  Conheça as opções de ortodontia
                </a>
              </div>
            </aside>
          )}
          <Secoes texto={texto} />
          <Fontes links={texto.fontes} />
          <section id="duvidas" className="mt-10">
            <h2 className="text-frase mb-4">Perguntas frequentes</h2>
            <Perguntas perguntas={conteudo.perguntas} />
          </section>
          {!!conteudo.linksDeLeitura?.length && (
            <nav aria-labelledby="leituras-relacionadas" className="mt-10">
              <h2 id="leituras-relacionadas" className="text-frase">
                {caminho.startsWith("/tratamentos/")
                  ? "Outras páginas de tratamento"
                  : "Continue a leitura"}
              </h2>
              <ul className="mt-4 grid gap-3 text-corpo">
                {conteudo.linksDeLeitura.map((link) => (
                  <li key={link.caminho}>
                    <a className="link" href={link.caminho}>
                      {link.titulo}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <p className="my-6 text-pequeno text-tinta-suave">
            Estas orientações são gerais. A avaliação individual permite esclarecer o que se aplica
            ao seu caso.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <a href={contatoWhatsApp("duvida")} className="botao botao-acento" rel="noreferrer">
              Falar com a recepção
            </a>
            <a href="/como-chegar" className="link">
              Como chegar à JP
            </a>
            <a href="/conteudo" className="link">
              Outros guias
            </a>
          </div>
        </article>
      </main>
      <Footer />
      <FloatingCTA />
    </div>
  );
}
