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
    const { DESTINOS_PUBLICADOS } = await import("./destinos-publicados");
    const { GUIAS_CLINICOS_PUBLICADOS, TEMAS_DE_GUIAS_CLINICOS } =
      await import("./indice-de-guias-clinicos");
    const { linksContextuais } = await import("./links-contextuais");
    const linkContextual = linksContextuais[data];
    const pagina: ConteudoComLinkContextual = linkContextual
      ? { ...conteudo, linkContextual }
      : { ...conteudo };
    if (data === "/conteudo") pagina.temasDosGuias = TEMAS_DE_GUIAS_CLINICOS;
    const tema = TEMAS_DE_GUIAS_CLINICOS.find(({ caminho }) => caminho === data);
    if (tema) {
      pagina.guiasDoTratamento = {
        titulo: tema.titulo,
        destinos: GUIAS_CLINICOS_PUBLICADOS.filter((guia) => guia.tema.caminho === data).map(
          ({ caminho, titulo }) => ({ caminho, titulo }),
        ),
      };
    } else if (data.startsWith("/tratamentos/")) {
      const { GUIAS_DE_TRATAMENTOS_PUBLICADOS, TRATAMENTOS_COM_GUIAS } =
        await import("./indice-de-guias-de-tratamentos");
      const tratamento = TRATAMENTOS_COM_GUIAS.find(({ slug }) => `/tratamentos/${slug}` === data);
      if (tratamento) {
        pagina.guiasDoTratamento = {
          titulo: tratamento.titulo,
          destinos: GUIAS_DE_TRATAMENTOS_PUBLICADOS.filter(
            (guia) => guia.tratamento === tratamento.slug,
          ).map(({ caminho, titulo }) => ({ caminho, titulo })),
        };
      }
    }
    if (!DESTINOS_PUBLICADOS.some((d) => d.caminho === data)) return pagina;
    const { linksDeLeitura } = await import("./links-de-leitura");
    return { ...pagina, linksDeLeitura: linksDeLeitura(data) };
  });

export async function carregarGuia(caminho: string) {
  const conteudo = await obterConteudo({ data: caminho });
  if (!conteudo?.linksDeLeitura || !conteudo.textos.length) throw notFound();
  return { guia: true as const, caminho, conteudo };
}
