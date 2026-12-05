import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ErroFatalCredencial,
  ErroHttp,
  ErroTimeout,
  buscarComRetry,
  esperaDoBackoff,
  lerRetryAfter,
  lerTextoLimitado,
} from "./http";

const resp = (status: number, headers: Record<string, string> = {}) =>
  new Response(status === 200 ? "{}" : "x", { status, headers });

afterEach(() => {
  vi.useRealTimers();
});

describe("buscarComRetry", () => {
  it("429 depois 200: devolve após 1 retry, com espera registrada", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(resp(429))
      .mockResolvedValueOnce(resp(200));
    const dormir = vi.fn(() => Promise.resolve());
    const r = await buscarComRetry(
      "https://x.test/",
      {},
      { fetchImpl, dormir, aleatorio: () => 0 },
    );
    expect(r.status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(dormir).toHaveBeenCalledTimes(1);
    expect(dormir).toHaveBeenCalledWith(2000);
  });

  it("503 em todas as tentativas: falha com o status, com espera crescente", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(() => Promise.resolve(resp(503)));
    const esperas: number[] = [];
    const dormir = (ms: number) => {
      esperas.push(ms);
      return Promise.resolve();
    };
    const erro = await buscarComRetry(
      "https://x.test/",
      {},
      { fetchImpl, dormir, aleatorio: () => 0 },
    ).catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(ErroHttp);
    expect((erro as ErroHttp).status).toBe(503);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(esperas).toEqual([2000, 4000]);
  });

  it("respeita Retry-After", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(resp(429, { "retry-after": "7" }))
      .mockResolvedValueOnce(resp(200));
    const dormir = vi.fn(() => Promise.resolve());
    await buscarComRetry("https://x.test/", {}, { fetchImpl, dormir });
    expect(dormir).toHaveBeenCalledWith(7000);
  });

  it("401 lança ErroFatalCredencial com uma única chamada e sem vazar a chave", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(() => Promise.resolve(resp(401)));
    const erro = await buscarComRetry(
      "https://x.test/",
      { headers: { authorization: "Bearer sk-teste" }, body: '{"k":"sk-teste"}' },
      { fetchImpl, dormir: () => Promise.resolve() },
    ).catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(ErroFatalCredencial);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(String((erro as Error).message)).not.toContain("sk-teste");
    expect(JSON.stringify(erro)).not.toContain("sk-teste");
  });

  it("400 é definitivo: sem retry", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(() => Promise.resolve(resp(400)));
    await expect(buscarComRetry("https://x.test/", {}, { fetchImpl })).rejects.toBeInstanceOf(
      ErroHttp,
    );
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("aceitarStatus devolve o 4xx como Response", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(() => Promise.resolve(resp(404)));
    const r = await buscarComRetry("https://x.test/", {}, { fetchImpl, aceitarStatus: [404] });
    expect(r.status).toBe(404);
  });

  it("timeout aborta a chamada pendurada", async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(
      (_u, init) =>
        new Promise((_ok, falha) => {
          init?.signal?.addEventListener("abort", () => falha(new Error("abortado")));
        }),
    );
    const p = buscarComRetry("https://x.test/", {}, { fetchImpl, tentativas: 1, timeoutMs: 1000 });
    const visto = p.catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(1001);
    expect(await visto).toBeInstanceOf(ErroTimeout);
  });
});

describe("auxiliares", () => {
  it("backoff exponencial com teto", () => {
    expect(esperaDoBackoff(1, 1000, 30000, () => 0)).toBe(1000);
    expect(esperaDoBackoff(3, 1000, 30000, () => 0)).toBe(4000);
    expect(esperaDoBackoff(10, 1000, 30000, () => 1)).toBe(30000);
  });
  it("Retry-After em segundos, em data e inválido", () => {
    expect(lerRetryAfter("3")).toBe(3000);
    expect(lerRetryAfter(null)).toBeNull();
    expect(lerRetryAfter("lixo")).toBeNull();
    const agora = Date.parse("2026-12-04T10:00:00Z");
    expect(lerRetryAfter("Fri, 04 Dec 2026 10:00:10 GMT", agora)).toBe(10000);
  });
});

describe("lerTextoLimitado", () => {
  it("corpo menor que o teto vem inteiro", async () => {
    const r = await lerTextoLimitado(new Response("olá"), 100);
    expect(r).toEqual({ texto: "olá", truncado: false });
  });

  it("corpo gigante é cortado no teto e para de ler", async () => {
    let lidos = 0;
    const corpo = new ReadableStream<Uint8Array>({
      pull(ctl) {
        lidos++;
        ctl.enqueue(new Uint8Array(1024).fill(97));
        if (lidos > 100_000) ctl.close();
      },
    });
    const r = await lerTextoLimitado(new Response(corpo), 4096);
    expect(r.texto).toHaveLength(4096);
    expect(r.truncado).toBe(true);
    expect(lidos).toBeLessThan(100);
  });
});
