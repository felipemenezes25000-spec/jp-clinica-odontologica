import { afterEach, describe, expect, it, vi } from "vitest";

import { criarLimiteCompartilhado, reiniciarAvisoDeSegredoParaTeste } from "./limite-de-taxa";

/** Devolve a chave que iria ao banco para um IP, dado o segredo. */
async function chaveDe(segredo: string | undefined, nome = "lead", ip = "1.2.3.4") {
  const vistos: string[] = [];
  const permitir = criarLimiteCompartilhado({
    nome,
    maximo: 3,
    janelaMs: 60_000,
    segredo,
    consumir: (chave) => {
      vistos.push(chave);
      return Promise.resolve(true);
    },
  });
  await permitir(ip);
  return vistos[0] ?? "";
}

describe("chave do limite com segredo (HMAC)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    reiniciarAvisoDeSegredoParaTeste();
  });

  it("a mesma chave com dois segredos gera hashes diferentes, e ambos têm 64 hex", async () => {
    const a = await chaveDe("segredo-a");
    const b = await chaveDe("segredo-b");
    expect(a).toMatch(/^[0-9a-f]{64}$/u);
    expect(b).toMatch(/^[0-9a-f]{64}$/u);
    expect(a).not.toBe(b);
    expect(a).toBe(await chaveDe("segredo-a"));
  });

  it("com segredo, não é o SHA-256 simples (não dá para reverter sem o segredo)", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect(await chaveDe("segredo-a")).not.toBe(await chaveDe(undefined));
  });

  it("sem segredo mantém o SHA-256 de antes e avisa uma vez só", async () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const antes = await chaveDe(undefined);
    await chaveDe(undefined, "lead", "5.6.7.8");
    await chaveDe("   ");
    expect(antes).toMatch(/^[0-9a-f]{64}$/u);
    expect(aviso).toHaveBeenCalledTimes(1);
    expect(String(aviso.mock.calls[0]?.[0])).toContain("LIMITE_DE_TAXA_SEGREDO");
    expect(String(aviso.mock.calls[0]?.[0])).not.toContain("1.2.3.4");
  });

  it("com segredo não avisa", async () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    await chaveDe("segredo-a");
    expect(aviso).not.toHaveBeenCalled();
  });

  it("lê LIMITE_DE_TAXA_SEGREDO do ambiente quando não vem por opção", async () => {
    vi.stubEnv("LIMITE_DE_TAXA_SEGREDO", "do-ambiente");
    const vistos: string[] = [];
    await criarLimiteCompartilhado({
      nome: "lead",
      maximo: 1,
      janelaMs: 1000,
      consumir: (c) => {
        vistos.push(c);
        return Promise.resolve(true);
      },
    })("1.2.3.4");
    expect(vistos[0]).toBe(await chaveDe("do-ambiente"));
  });
});
