import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * A flag PUBLICAR_DEPOIMENTOS (jp.ts, item 2.6): com ela desligada, nenhum texto
 * de paciente vai ao ar e a seção fica com a nota e o link da ficha do Google.
 * O módulo de dados é trocado por um com a flag desligada; o componente é
 * reimportado depois da troca para ler a versão nova.
 */
afterEach(() => {
  vi.resetModules();
  vi.doUnmock("@/lib/jp");
});

async function renderizarAvaliacoes(publicar: boolean) {
  vi.resetModules();
  vi.doMock("@/lib/jp", async (original) => {
    const jp = await original<typeof import("@/lib/jp")>();
    return {
      ...jp,
      PUBLICAR_DEPOIMENTOS: publicar,
      DEPOIMENTOS_NO_SITE: publicar ? jp.DEPOIMENTOS : [],
    };
  });
  const { ReviewsSection } = await import("./ReviewsSection");
  const jp = await import("@/lib/jp");
  return { html: renderToStaticMarkup(createElement(ReviewsSection)), jp };
}

describe("PUBLICAR_DEPOIMENTOS", () => {
  it("ligada (o estado de hoje): os depoimentos aparecem", async () => {
    const { html, jp } = await renderizarAvaliacoes(true);
    expect(jp.PUBLICAR_DEPOIMENTOS).toBe(true);
    const primeiro = jp.DEPOIMENTOS[0];
    expect(primeiro).toBeDefined();
    expect(html).toContain(primeiro?.autor ?? "?");
  });

  it("desligada: nenhum texto de paciente, só a nota, o total e o link da ficha", async () => {
    const { html, jp } = await renderizarAvaliacoes(false);
    for (const d of jp.DEPOIMENTOS) {
      expect(html).not.toContain(d.autor);
    }
    expect(html).toContain(jp.PERFIL_GOOGLE.ficha);
    expect(html).toContain(String(jp.AVALIACOES.total));
  });
});
