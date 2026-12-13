import fotoAmanda from "@/assets/amanda.webp";
import { FloatingCTA } from "@/components/site/FloatingCTA";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { SkipLink } from "@/components/site/SkipLink";
import type { ConteudoComLinkContextual } from "@/lib/conteudo/links-contextuais";
import { CAPITULOS_DE_ALINHADORES } from "@/lib/conteudo/indice-de-alinhadores";
import { contatoWhatsApp } from "@/lib/contato";
import { alinhadores, dadosDoGuia } from "@/lib/conteudo/cabecalho-guia";
import { Trilha } from "./Trilha";
import { MidiaDeAlinhadores } from "./MidiaDeAlinhadores";
import { VideoEducativoDoGuia } from "./VideoEducativoDoGuia";
import { GuiasDoTratamento } from "@/components/site/tratamento/GuiasDoTratamento";
import { Revisao, Secoes, Fontes, Perguntas } from "./ComplementoDaPagina";

export function PaginaDeGuia({
  caminho,
  conteudo,
}: {
  caminho: string;
  conteudo: ConteudoComLinkContextual;
}) {
  const { titulo, texto, trilha } = dadosDoGuia(caminho, conteudo);
  const guiaInicial = caminho === alinhadores ? conteudo.textos[1] : undefined;
  return (
    <div className="site min-h-dvh">
      <SkipLink />
      <Header />
      <main id="conteudo" className="quadro py-[clamp(2rem,1rem+4vw,5rem)]">
        <Trilha itens={trilha} />
        <article className="mt-7 max-w-[50rem]">
          <h1 className="text-[clamp(1.875rem,1.125rem+3.8vw,4.75rem)] leading-none [overflow-wrap:anywhere]">
            {titulo}
          </h1>
          <p className="mt-6 max-w-[64ch] text-corpo">{texto.introducao}</p>
          <Revisao data={conteudo.revisadoEm} />
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <a
              href={contatoWhatsApp("duvida")}
              className="botao botao-acento whitespace-normal text-center"
              rel="noreferrer"
            >
              Falar pelo WhatsApp
            </a>
            <a href="#duvidas" className="link inline-flex min-h-11 items-center">
              Ir para perguntas frequentes
            </a>
            {conteudo.video && (
              <a href="#video-do-guia" className="link inline-flex min-h-11 items-center">
                Ver vídeo do guia
              </a>
            )}
          </div>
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
                  A Dra. Amanda, CROSP 169.185, é credenciada no sistema Invisalign e atende na JP,
                  na Freguesia do Ó. Ela atua em ortodontia e clínica geral.
                </p>
                <a className="link mt-3 inline-block" href="/tratamentos/ortodontia">
                  Conheça as opções de ortodontia
                </a>
              </div>
            </aside>
          )}
          <MidiaDeAlinhadores caminho={caminho} />
          {conteudo.video && <VideoEducativoDoGuia video={conteudo.video} />}
          <Secoes texto={texto} link={conteudo.linkContextual} />
          <Fontes links={texto.fontes} />
          {guiaInicial && (
            <section
              id="guia-invisalign"
              aria-labelledby="titulo-guia-invisalign"
              className="mt-12"
            >
              <h2 id="titulo-guia-invisalign" className="text-frase">
                {guiaInicial.titulo}
              </h2>
              <p className="mt-4 text-corpo">{guiaInicial.introducao}</p>
              <Secoes texto={guiaInicial} interna />
              <Fontes links={guiaInicial.fontes} />
              <nav aria-labelledby="capitulos-invisalign" className="cartao mt-8 p-5">
                <h3 id="capitulos-invisalign" className="text-frase">
                  Guias de alinhadores por tema
                </h3>
                <ol className="mt-4 list-decimal space-y-3 pl-6 text-corpo">
                  {CAPITULOS_DE_ALINHADORES.map((capitulo) => (
                    <li key={capitulo.caminho}>
                      <a className="link" href={capitulo.caminho}>
                        {capitulo.titulo}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            </section>
          )}
          <section id="duvidas" className="mt-10">
            <h2 className="text-frase mb-4">Perguntas frequentes</h2>
            <Perguntas perguntas={conteudo.perguntas} link={conteudo.linkContextual} />
          </section>
          <div className="mt-6">
            <p className="text-pequeno text-tinta-suave">
              Estas orientações são gerais. A avaliação individual permite esclarecer o que se
              aplica ao seu caso.
            </p>
            <a
              href={contatoWhatsApp("agendar")}
              className="botao botao-acento mt-4 whitespace-normal text-center"
              rel="noreferrer"
            >
              Agendar avaliação pelo WhatsApp
            </a>
          </div>
          {conteudo.guiasDoTratamento && (
            <GuiasDoTratamento
              titulo={conteudo.guiasDoTratamento.titulo}
              guias={conteudo.guiasDoTratamento.destinos}
            />
          )}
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
          <div className="mt-6 flex flex-wrap items-center gap-5">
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
