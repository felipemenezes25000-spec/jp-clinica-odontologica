import { describe, expect, it } from "vitest";

import { criarLimite, ipDoPedido } from "./limite-de-taxa";

describe("limite de taxa", () => {
  it("deixa passar até o máximo e bloqueia o seguinte, por chave", () => {
    let t = 0;
    const permitir = criarLimite({ maximo: 2, janelaMs: 1000, agora: () => t });
    expect(permitir("a")).toBe(true);
    expect(permitir("a")).toBe(true);
    expect(permitir("a")).toBe(false);
    expect(permitir("b")).toBe(true);
    t = 1001;
    expect(permitir("a")).toBe(true);
  });

  it("lê o primeiro IP do x-forwarded-for", () => {
    const r = new Request("https://x/", { headers: { "x-forwarded-for": "1.2.3.4, 10.0.0.1" } });
    expect(ipDoPedido(r)).toBe("1.2.3.4");
    expect(ipDoPedido(new Request("https://x/"))).toBe("desconhecido");
  });
});
