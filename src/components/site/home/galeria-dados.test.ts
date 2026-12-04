import { describe, expect, it } from "vitest";

import { conjuntoDeFontes, GALLERY, tamanhosDoLadrilho } from "./galeria-dados";

describe("galeria da estrutura: fontes responsivas (PERF-07)", () => {
  it("toda foto da grade tem versão menor, em ordem crescente e abaixo da largura real", () => {
    for (const item of GALLERY) {
      const imagem = item.forma === "alto" && item.capa ? item.capa : item;
      const larguras = (item.menores ?? []).map(([, w]) => w);
      expect(larguras.length, item.title).toBeGreaterThan(0);
      expect(
        [...larguras].sort((a, b) => a - b),
        item.title,
      ).toEqual(larguras);
      expect(Math.max(...larguras), item.title).toBeLessThan(imagem.largura);
    }
  });

  it("o srcset termina no arquivo original com a largura declarada no width", () => {
    expect(
      conjuntoDeFontes("/a.webp", 1200, [
        ["/a-480.webp", 480],
        ["/a-800.webp", 800],
      ]),
    ).toBe("/a-480.webp 480w, /a-800.webp 800w, /a.webp 1200w");
    expect(conjuntoDeFontes("/b.webp", 665)).toBe("/b.webp 665w");
  });

  it("o ladrilho grande pede mais largura que o comum, no celular e no desktop", () => {
    expect(tamanhosDoLadrilho("grande")).toBe("(min-width: 1024px) 50vw, 100vw");
    expect(tamanhosDoLadrilho(undefined)).toBe("(min-width: 1024px) 25vw, 50vw");
  });
});
