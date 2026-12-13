import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import type { ConteudoComLinksDeLeitura } from "./links-de-leitura";

// O navegador recebe só o material da página solicitada, inclusive nas transições.
export const obterConteudo = createServerFn({ method: "GET" })
  .validator((entrada: unknown): string => (typeof entrada === "string" ? entrada : ""))
  .handler(async ({ data }): Promise<ConteudoComLinksDeLeitura | null> => {
    const { bibliotecaPublicada } = await import("../biblioteca-descoberta");
    const conteudo = Object.hasOwn(bibliotecaPublicada, data) ? bibliotecaPublicada[data] : null;
    if (!conteudo) return null;
    const { DESTINOS_COMPLEMENTARES_PUBLICADOS } = await import("./destinos-complementares");
    if (!DESTINOS_COMPLEMENTARES_PUBLICADOS.some((d) => d.caminho === data)) return conteudo;
    const { linksDeLeitura } = await import("./links-de-leitura");
    return { ...conteudo, linksDeLeitura: linksDeLeitura(data) };
  });

export async function carregarGuia(caminho: string) {
  const conteudo = await obterConteudo({ data: caminho });
  if (!conteudo?.linksDeLeitura || !conteudo.textos.length) throw notFound();
  return { guia: true as const, caminho, conteudo };
}
