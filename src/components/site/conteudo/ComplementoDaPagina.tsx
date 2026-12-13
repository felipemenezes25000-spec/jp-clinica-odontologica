import type { ReactNode } from "react";
import type { ConteudoComLinkContextual, LinkContextual } from "@/lib/conteudo/links-contextuais";
import { LinkNoTrecho } from "./LinkNoTrecho";
import { GuiasDoTratamento } from "../tratamento/GuiasDoTratamento";
import type { ConteudoPublicado } from "@/lib/biblioteca-descoberta";
import { RESPONSAVEL_TECNICA as rt, SITE_URL } from "@/lib/jp";
import "../home/faq.css";
const alinhadores = "/tratamentos/alinhadores-transparentes";
type Texto = ConteudoPublicado["textos"][number];
const municipio = "https://www2.prefeitura.sp.gov.br/web/saude/w/atencao_basica/344440";
const servicos = "relação municipal de serviços de urgência odontológica";

export function Revisao({ data }: { data: string }) {
  return (
    <p className="mt-4 text-pequeno text-tinta-suave">
      Revisão de {rt.nome}, {rt.registro} ·{" "}
      <time dateTime={data}>{data.split("-").reverse().join("/")}</time>
    </p>
  );
}

export function Fontes({ links }: { links: readonly string[] }) {
  return (
    <details className="mt-4 text-pequeno text-tinta-suave">
      <summary className="cursor-pointer py-2 font-semibold">
        Fontes e referências ({links.length})
      </summary>
      <ul className="mt-1 grid gap-2">
        {links.map((link) => {
          const url = new URL(link);
          const local = url.origin === SITE_URL;
          const caminho = decodeURIComponent(url.pathname)
            .replace(/\/$/u, "")
            .split("/")
            .filter(Boolean)
            .slice(-2)
            .join(" / ")
            .replaceAll("-", " ");
          return (
            <li key={link} className="[overflow-wrap:anywhere]">
              <a
                href={local ? url.pathname + url.search + url.hash : link}
                className="link"
                rel={local ? undefined : "noreferrer"}
              >
                {local ? "JP Clínica" : url.hostname.replace(/^www\./u, "")}
                {caminho ? " · " + caminho : ""}
              </a>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

function Item({
  id,
  titulo,
  children,
}: {
  id?: string | undefined;
  titulo: string;
  children: ReactNode;
}) {
  return (
    <details className="faq-item">
      <summary>
        {titulo}
        <span className="faq-sinal" aria-hidden="true">
          +
        </span>
      </summary>
      {/* A âncora dentro dos detalhes revela a resposta até sem JavaScript. */}
      <div id={id} className="scroll-mt-24 px-5 pb-5 text-corpo">
        {children}
      </div>
    </details>
  );
}
export function Secoes({
  texto,
  interna = false,
  link,
}: {
  texto: Texto;
  interna?: boolean;
  link?: LinkContextual | undefined;
}) {
  const Titulo = interna ? "h3" : "h2";
  return (
    <>
      {texto.secoes.map((s) => {
        const [antes, depois] = s.texto.split(servicos);
        return (
          <section key={s.titulo} className="mt-7">
            <Titulo className="text-frase">{s.titulo}</Titulo>
            <p className="mt-2 whitespace-pre-line text-corpo text-tinta-suave">
              {antes}
              {depois !== undefined && (
                <>
                  <a href={municipio} className="link">
                    {servicos}
                  </a>
                  {depois}
                </>
              )}
            </p>
            <LinkNoTrecho titulo={s.titulo} link={link} />
          </section>
        );
      })}
    </>
  );
}

export function Perguntas({
  perguntas,
  link,
}: {
  perguntas: ConteudoPublicado["perguntas"];
  link?: LinkContextual | undefined;
}) {
  return (
    <div className="grid gap-3">
      {perguntas.map((p) => (
        <Item key={p.pergunta} id={p.id} titulo={p.pergunta}>
          <p className="whitespace-pre-line text-tinta-suave">{p.resposta}</p>
          <LinkNoTrecho titulo={p.pergunta} link={link} />
          <Fontes links={p.fontes} />
        </Item>
      ))}
    </div>
  );
}

function Textos({ textos, link }: { textos: readonly Texto[]; link?: LinkContextual | undefined }) {
  return (
    <div className="grid gap-3">
      {textos.map((t) => (
        <Item key={t.titulo} titulo={t.titulo}>
          <p>{t.introducao}</p>
          <Secoes texto={t} interna link={link} />
          <LinkNoTrecho titulo={t.titulo} link={link} />
          <Fontes links={t.fontes} />
        </Item>
      ))}
    </div>
  );
}

export function ComplementoDaPagina({
  conteudo,
  inicio = false,
}: {
  conteudo: ConteudoComLinkContextual | null;
  inicio?: boolean;
}) {
  if (!conteudo) return null;
  const { textos, perguntas, guiasDoTratamento } = conteudo;
  return (
    <>
      {guiasDoTratamento && (
        <GuiasDoTratamento titulo={guiasDoTratamento.titulo} guias={guiasDoTratamento.destinos} />
      )}
      <section
        id="orientacoes-e-duvidas"
        aria-label="Orientações e dúvidas"
        className="mx-auto my-12 w-[min(100%-2rem,48rem)] text-tinta"
      >
        <h2 className="text-frase">
          {inicio ? "Antes de vir à JP" : "Outras dúvidas sobre o assunto"}
        </h2>
        <div className="mt-5 grid gap-3">
          {inicio ? (
            <>
              <div className="mb-2 flex flex-wrap gap-x-5 gap-y-3 text-corpo">
                <a className="link" href="/primeira-consulta">
                  Primeira consulta
                </a>
                <a className="link" href="/atendimento-acessivel">
                  Acessibilidade
                </a>
                <a className="link" href={alinhadores}>
                  Alinhadores e Invisalign
                </a>
                <a className="link" href="/conteudo">
                  Guias de saúde bucal
                </a>
              </div>
              <Item titulo="Localização, contato e agendamento">
                <Textos textos={textos.slice(0, 2)} />
                <Perguntas perguntas={perguntas.slice(0, 11)} />
              </Item>
              <Item titulo="Convênios, pagamentos e recibos">
                <Textos textos={[...textos.slice(2, 4), ...textos.slice(11)]} />
                <Perguntas perguntas={perguntas.slice(11, 17)} />
              </Item>
              <Item titulo="Profissionais e equipe">
                <Textos textos={textos.slice(4, 11)} />
              </Item>
              <Item titulo="Dados de contato e uso do site">
                <Perguntas perguntas={perguntas.slice(17)} />
              </Item>
            </>
          ) : (
            <>
              <Textos textos={textos} link={conteudo.linkContextual} />
              <Perguntas perguntas={perguntas} link={conteudo.linkContextual} />
            </>
          )}
        </div>
        <Revisao data={conteudo.revisadoEm} />
      </section>
    </>
  );
}
