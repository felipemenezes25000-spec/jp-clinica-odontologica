import { use } from "react";

import type { Artigo } from "./artigos";
import { publicarTexto } from "./publicacao";
import type { Rascunho } from "./rascunhos";

/*
 * UM PACOTE POR TEXTO — a página de um artigo baixa só o texto dela.
 *
 * Cada arquivo de textos/ vira um pacote próprio no build. O loader da rota
 * /conteudo/$slug chama `carregarArtigo` (no servidor e na navegação pelo
 * site) e o componente lê o resultado com `useArtigo`:
 *
 * - no servidor, o loader já carregou o texto: o componente o lê na hora e o
 *   HTML sai completo;
 * - na hidratação, o navegador ainda não tem o pacote: `use()` suspende, o
 *   React mantém o HTML do servidor na tela e hidrata quando o pacote chega
 *   (sem tela em branco nem deslocamento);
 * - na navegação pelo site, o loader carrega o pacote antes de a página
 *   aparecer.
 *
 * A regra de publicação é a de `ARTIGOS`: texto sem aprovação da versão atual
 * devolve null (publicacao.ts).
 */
const TEXTOS = import.meta.glob<Rascunho>("./textos/*.ts", { import: "default" });

/** null = o texto não existe ou não está publicado nesta versão. */
const prontos = new Map<string, Artigo | null>();
const pendentes = new Map<string, Promise<Artigo | null>>();

export function carregarArtigo(slug: string): Promise<Artigo | null> {
  const pronto = prontos.get(slug);
  if (pronto !== undefined) return Promise.resolve(pronto);
  const pendente = pendentes.get(slug);
  if (pendente !== undefined) return pendente;
  const carregar = TEXTOS[`./textos/${slug}.ts`];
  const promessa = (carregar === undefined ? Promise.resolve(undefined) : carregar()).then(
    (texto) => {
      const artigo = texto === undefined ? null : (publicarTexto(texto) ?? null);
      prontos.set(slug, artigo);
      return artigo;
    },
  );
  pendentes.set(slug, promessa);
  // Falha de rede: esquece a promessa para a próxima tentativa baixar de novo.
  promessa.catch(() => pendentes.delete(slug));
  return promessa;
}

/** O artigo já carregado, ou suspende até o pacote dele chegar. */
export function useArtigo(slug: string): Artigo | null {
  const pronto = prontos.get(slug);
  return pronto !== undefined ? pronto : use(carregarArtigo(slug));
}
