import { afterEach, describe, expect, it, vi } from "vitest";

import {
  criarLimite,
  criarLimiteCompartilhado,
  ipDoPedido,
  reiniciarAvisoDeSegredoParaTeste,
} from "./limite-de-taxa";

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

  it("prefere o cabeçalho da Vercel a um x-forwarded-for forjado pelo cliente", () => {
    const forjado = { "x-forwarded-for": "6.6.6.6, 1.2.3.4" };
    expect(
      ipDoPedido(new Request("https://x/", { headers: { ...forjado, "x-real-ip": "1.2.3.4" } })),
    ).toBe("1.2.3.4");
    expect(
      ipDoPedido(
        new Request("https://x/", {
          headers: { ...forjado, "x-real-ip": "9.9.9.9", "x-vercel-forwarded-for": "1.2.3.4" },
        }),
      ),
    ).toBe("1.2.3.4");
  });

  it("sem cabeçalho confiável, usa o primeiro IP do x-forwarded-for", () => {
    const r = new Request("https://x/", { headers: { "x-forwarded-for": "1.2.3.4, 10.0.0.1" } });
    expect(ipDoPedido(r)).toBe("1.2.3.4");
    expect(ipDoPedido(new Request("https://x/"))).toBe("desconhecido");
  });
});

describe("limite compartilhado", () => {
  it("manda ao banco um hash, nunca o IP", async () => {
    const vistos: string[] = [];
    const permitir = criarLimiteCompartilhado({
      nome: "lead",
      maximo: 3,
      janelaMs: 60_000,
      consumir: (chave, maximo, janela) => {
        vistos.push(chave);
        expect([maximo, janela]).toEqual([3, 60]);
        return Promise.resolve(false);
      },
    });
    expect(await permitir("1.2.3.4")).toBe(false);
    expect(vistos[0]).toMatch(/^[0-9a-f]{64}$/u);
    expect(vistos[0]).not.toContain("1.2.3.4");
  });

  it("se o banco falhar, cai no limite em memória", async () => {
    const permitir = criarLimiteCompartilhado({
      nome: "lead",
      maximo: 1,
      janelaMs: 60_000,
      consumir: () => Promise.reject(new Error("fora do ar")),
    });
    expect(await permitir("ip")).toBe(true);
    expect(await permitir("ip")).toBe(false);
  });
});
