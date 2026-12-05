/**
 * O QUE SÓ A PÁGINA ORGÂNICA TEM — trilha, dúvidas relacionadas e outros caminhos.
 *
 * Este arquivo existe para que as DUAS landings premium (implante e clareamento)
 * e a página genérica de tratamento montem o modo orgânico com as mesmas peças,
 * sem copiar JSX. No modo anúncio nada daqui é montado: quem clicou num anúncio
 * pago não ganha saídas (ver `ModoDaPagina` em PaginaDeTratamento).
 */
import { ArrowUpRight } from "lucide-react";

import { Trilha } from "@/components/site/conteudo/Trilha";
// Alias de propósito: o corpo do componente segue chamando resumoDoArtigo(a) (a assinatura
// do sitemap lê o corpo), mas o resumo vem pronto do índice leve, sem o texto do artigo.
import { resumoDoIndice as resumoDoArtigo } from "@/lib/conteudo/indice";
import { artigosDoTratamento } from "@/lib/conteudo/relacionados";
import { TRATAMENTOS, type Tratamento } from "@/lib/jp";
import { OutrosCaminhos } from "./Secoes";
import { itensDaTrilhaDoTratamento, outrosDoTratamento } from "./organico-dados";

export function TrilhaDoTratamento({ slug, className }: { slug: string; className?: string }) {
  const tratamento = TRATAMENTOS.find((t) => t.slug === slug);
  if (tratamento === undefined) return null;
  return (
    <Trilha
      itens={itensDaTrilhaDoTratamento(tratamento)}
      {...(className === undefined ? {} : { className })}
    />
  );
}

/**
 * "Dúvidas de saúde bucal sobre <tratamento>" — só quando a RT ligou algum
 * artigo publicado àquele tratamento. Sem artigo, a seção não existe: nada de
 * bloco vazio nem de relação inventada. O texto do link é a PERGUNTA real do
 * paciente, não uma palavra-chave repetida.
 */
export function ArtigosDoTratamento({ tratamento }: { tratamento: Tratamento }) {
  const artigos = artigosDoTratamento(tratamento.slug);
  if (artigos.length === 0) return null;

  return (
    <section className="secao-curta" aria-labelledby="tt-duvidas">
      <div className="quadro">
        <h2 id="tt-duvidas" className="text-titulo max-w-[40rem]">
          Dúvidas de saúde bucal sobre {tratamento.titulo.toLowerCase()}
        </h2>
        <ul className="mt-[var(--ritmo-2)] grid gap-4 md:grid-cols-2">
          {artigos.map((a) => (
            <li key={a.slug} className="cartao p-5">
              <h3 className="text-frase">
                <a href={`/conteudo/${a.slug}`} className="link">
                  {a.pergunta}
                </a>
              </h3>
              <p className="text-pequeno mt-2 text-tinta-suave">{resumoDoArtigo(a)}</p>
            </li>
          ))}
        </ul>
        <p className="mt-[var(--ritmo-2)]">
          <a href="/conteudo" className="link inline-flex items-center gap-1">
            Ver todas as dúvidas <ArrowUpRight aria-hidden="true" className="size-4" />
          </a>
        </p>
      </div>
    </section>
  );
}

/** Os blocos de fim de página do modo orgânico: dúvidas relacionadas e outros tratamentos. */
export function BlocosOrganicos({ slug }: { slug: string }) {
  const tratamento = TRATAMENTOS.find((t) => t.slug === slug);
  if (tratamento === undefined) return null;
  const outros = outrosDoTratamento(slug);
  return (
    <>
      <ArtigosDoTratamento tratamento={tratamento} />
      {outros.length > 0 && <OutrosCaminhos outros={outros} />}
    </>
  );
}
