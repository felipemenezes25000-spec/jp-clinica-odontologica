import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import type { ConteudoComLinkContextual } from "./links-contextuais";

// O navegador recebe só o material da página solicitada, inclusive nas transições.
export const obterConteudo = createServerFn({ method: "GET" })
  .validator((entrada: unknown): string => (typeof entrada === "string" ? entrada : ""))
  .handler(async ({ data }): Promise<ConteudoComLinkContextual | null> => {
    const { bibliotecaPublicada } = await import("../biblioteca-descoberta");
    const conteudo = Object.hasOwn(bibliotecaPublicada, data) ? bibliotecaPublicada[data] : null;
    if (!conteudo) return null;
    const { DESTINOS_COMPLEMENTARES_PUBLICADOS } = await import("./destinos-complementares");
    const { linksContextuais } = await import("./links-contextuais");
    const linkContextual = linksContextuais[data];
    const pagina = linkContextual ? { ...conteudo, linkContextual } : conteudo;
    if (!DESTINOS_COMPLEMENTARES_PUBLICADOS.some((d) => d.caminho === data)) {
      if (!data.startsWith("/tratamentos/")) return pagina;
      const { GUIAS_DE_TRATAMENTOS_PUBLICADOS } = await import("./indice-de-guias-de-tratamentos");
      const guiasDoTratamento = GUIAS_DE_TRATAMENTOS_PUBLICADOS.filter(
        (guia) => `/tratamentos/${guia.tratamento}` === data,
      ).map(({ caminho, titulo }) => ({ caminho, titulo }));
      return guiasDoTratamento.length ? { ...pagina, guiasDoTratamento } : pagina;
    }
    const { linksDeLeitura } = await import("./links-de-leitura");
    return { ...pagina, linksDeLeitura: linksDeLeitura(data) };
  });

export async function carregarGuia(caminho: string) {
  const conteudo = await obterConteudo({ data: caminho });
  if (!conteudo?.linksDeLeitura || !conteudo.textos.length) throw notFound();
  return { guia: true as const, caminho, conteudo };
}
