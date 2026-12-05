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

describe("segredo só com espaços", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    reiniciarAvisoDeSegredoParaTeste();
  });

  it("cai no SHA-256 simples e avisa, como se o segredo não existisse", async () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const comEspacos = await chaveDe(" \t\n  ");
    expect(aviso).toHaveBeenCalledTimes(1);
    reiniciarAvisoDeSegredoParaTeste();
    const semSegredo = await chaveDe(undefined);
    expect(comEspacos).toBe(semSegredo);
  });
});

describe("concorrência e fallback em memória", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    reiniciarAvisoDeSegredoParaTeste();
  });

  it("com contador atômico simulado, N chamadas paralelas aceitam no máximo `maximo`", async () => {
    const contadores = new Map<string, number>();
    const permitir = criarLimiteCompartilhado({
      nome: "lead",
      maximo: 5,
      janelaMs: 60_000,
      segredo: "segredo-a",
      // Síncrono por dentro, como o upsert atômico do Postgres: lê e incrementa
      // sem ceder o controle entre os dois passos.
      consumir: (chave, maximo) => {
        const n = (contadores.get(chave) ?? 0) + 1;
        contadores.set(chave, n);
        return Promise.resolve(n <= maximo);
      },
    });
    const r = await Promise.all(Array.from({ length: 40 }, () => permitir("9.9.9.9")));
    expect(r.filter(Boolean)).toHaveLength(5);
  });

  it("banco fora do ar: o limite em memória segura o excesso sob Promise.all", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const permitir = criarLimiteCompartilhado({
      nome: "lead",
      maximo: 3,
      janelaMs: 60_000,
      segredo: "segredo-a",
      consumir: () => Promise.reject(new Error("banco fora do ar")),
    });
    const r = await Promise.all(Array.from({ length: 20 }, () => permitir("9.9.9.9")));
    expect(r.filter(Boolean)).toHaveLength(3);
  });

  it("o fallback gera UMA linha agregada por limite, sem IP, chave, hash nem segredo", async () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    const erro = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const SEGREDO = "segredo-super-secreto-xyz";
    const IP = "203.0.113.77";
    const permitir = criarLimiteCompartilhado({
      nome: "lead",
      maximo: 100,
      janelaMs: 60_000,
      segredo: SEGREDO,
      // O erro do banco pode citar valores; nada dele pode ir ao log.
      consumir: (chave) => Promise.reject(new Error(`falhou com ${chave} ${IP} ${SEGREDO}`)),
    });
    await Promise.all(Array.from({ length: 10 }, () => permitir(IP)));
    expect(aviso).toHaveBeenCalledTimes(1);
    const saida = [aviso, log, erro]
      .flatMap((m) => m.mock.calls.map((c) => c.join(" ")))
      .join("\n");
    expect(saida).toContain("limite-de-taxa");
    expect(saida).not.toContain(IP);
    expect(saida).not.toContain(SEGREDO);
    expect(saida).not.toMatch(/[0-9a-f]{64}/u);
    expect(saida).not.toContain("banco fora");
  });

  it("os logs de um segredo ausente também não trazem IP nem chave", async () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const IP = "198.51.100.9";
    await chaveDe(undefined, "lead", IP);
    const saida = aviso.mock.calls.map((c) => c.join(" ")).join("\n");
    expect(saida).not.toContain(IP);
    expect(saida).not.toMatch(/[0-9a-f]{64}/u);
  });
});
