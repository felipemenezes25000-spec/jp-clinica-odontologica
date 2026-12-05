import { describe, expect, it, vi } from "vitest";

import { ErroTetoUsd, buscarComRetry } from "./http";
import { classificarRetrato, compararRetratos } from "./retrato";
import {
  MAX_SALTOS_ROBOTS,
  mesmoSiteRobots,
  motivoRobotsIndisponivel,
  politicaPorStatus,
} from "./robots";

const resp = (status: number) => new Response(status === 200 ? "{}" : "x", { status });
const base = { dormir: () => Promise.resolve(), aleatorio: () => 0 };

describe("API paga: onTentativa e somente429", () => {
  it("onTentativa roda antes de CADA tentativa (429 repetido = 3 chamadas)", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(() => Promise.resolve(resp(429)));
    const vistas: number[] = [];
    await expect(
      buscarComRetry(
        "https://x.test/",
        { method: "POST" },
        { ...base, fetchImpl, somente429: true, onTentativa: (n) => vistas.push(n) },
      ),
    ).rejects.toMatchObject({ status: 429 });
    expect(vistas).toEqual([1, 2, 3]);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("onTentativa que lança impede a requisição e o erro sobe", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(() => Promise.resolve(resp(429)));
    await expect(
      buscarComRetry(
        "https://x.test/",
        {},
        {
          ...base,
          fetchImpl,
          onTentativa: (n) => {
            if (n === 2) throw new ErroTetoUsd();
          },
        },
      ),
    ).rejects.toBeInstanceOf(ErroTetoUsd);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("somente429: 503 e erro de rede NÃO repetem", async () => {
    const f503 = vi.fn<typeof fetch>().mockImplementation(() => Promise.resolve(resp(503)));
    await expect(
      buscarComRetry("https://x.test/", {}, { ...base, fetchImpl: f503, somente429: true }),
    ).rejects.toMatchObject({ status: 503 });
    expect(f503).toHaveBeenCalledTimes(1);

    const fRede = vi.fn<typeof fetch>().mockRejectedValue(new Error("x"));
    await expect(
      buscarComRetry("https://x.test/", {}, { ...base, fetchImpl: fRede, somente429: true }),
    ).rejects.toThrow(/falha de rede/u);
    expect(fRede).toHaveBeenCalledTimes(1);
  });

  it("somente429: 429 depois 200 repete uma vez", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(resp(429))
      .mockResolvedValueOnce(resp(200));
    const r = await buscarComRetry("https://x.test/", {}, { ...base, fetchImpl, somente429: true });
    expect(r.status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("sem somente429 o 503 continua repetindo (comportamento dos GETs do monitor)", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(resp(503))
      .mockResolvedValueOnce(resp(200));
    await buscarComRetry("https://x.test/", {}, { ...base, fetchImpl });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});

describe("robots.txt: 429 e redirecionamento", () => {
  it("401, 403 e 429 são indisponíveis (bloqueado); 404 segue permitido", () => {
    expect(politicaPorStatus(429)).toBe("bloqueado");
    expect(politicaPorStatus(403)).toBe("bloqueado");
    expect(politicaPorStatus(401)).toBe("bloqueado");
    expect(politicaPorStatus(404)).toBe("permitido");
  });

  it("apex <-> www do mesmo domínio é o mesmo site; outro domínio não", () => {
    expect(mesmoSiteRobots("https://a.com.br/robots.txt", "https://www.a.com.br/robots.txt")).toBe(
      true,
    );
    expect(mesmoSiteRobots("https://www.a.com.br/robots.txt", "https://a.com.br/robots.txt")).toBe(
      true,
    );
    expect(mesmoSiteRobots("https://a.com.br/", "https://b.com.br/")).toBe(false);
    expect(mesmoSiteRobots("https://a.com.br/", "https://a.com.br.evil.test/")).toBe(false);
    expect(MAX_SALTOS_ROBOTS).toBe(5);
  });

  it("o motivo da lacuna diz por quê", () => {
    expect(motivoRobotsIndisponivel(429)).toContain("429");
    expect(motivoRobotsIndisponivel(301, "redirecionamento para outro host")).toContain(
      "outro host",
    );
    expect(motivoRobotsIndisponivel(null, "timeout após 20000 ms")).toContain("timeout");
    expect(motivoRobotsIndisponivel(null)).toContain("sem resposta");
  });
});

describe("urlsNoSitemap na comparação", () => {
  const pagina = "<html><head><title>T</title></head><body><h1>H</h1><p>corpo</p></body></html>";
  const comSitemap = (n: number | null) =>
    classificarRetrato({ url: "https://a.test/", status: 200, html: pagina, urlsNoSitemap: n });

  it("null x número (nos dois sentidos) não é mudança", () => {
    expect(compararRetratos(comSitemap(null), comSitemap(120))).toEqual([]);
    expect(compararRetratos(comSitemap(120), comSitemap(null))).toEqual([]);
  });

  it("número x número diferente é mudança", () => {
    expect(compararRetratos(comSitemap(100), comSitemap(120))).toEqual([
      { campo: "urlsNoSitemap", de: "100", para: "120" },
    ]);
  });
});
