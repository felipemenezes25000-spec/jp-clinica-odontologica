import { describe, expect, it } from "vitest";

import { coletarConcorrente, lerSitemap } from "./coleta";

type Rota = () => Response;

/** fetch falso: devolve a rota pelo URL exato e registra tudo que foi pedido. */
function falso(rotas: Record<string, Rota>) {
  const pedidos: string[] = [];
  const fetchImpl = ((url: string | URL | Request) => {
    const u = String(url);
    pedidos.push(u);
    const r = rotas[u];
    return Promise.resolve(r === undefined ? new Response("", { status: 404 }) : r());
  }) as typeof fetch;
  return { fetchImpl, pedidos };
}

const HTML =
  "<html><head><title>Unidade</title></head><body><h1>Implantes</h1><p>Texto</p></body></html>";
const redir =
  (para: string, status = 301): Rota =>
  () =>
    new Response(null, { status, headers: { location: para } });

const pausas: number[] = [];
const base = (fetchImpl: typeof fetch) => ({
  agente: "JPClinicaMonitor/1.0",
  fetchImpl,
  pausa: (ms: number) => {
    pausas.push(ms);
    return Promise.resolve();
  },
  tentativas: 1,
});

describe("coletarConcorrente (fetch injetado)", () => {
  it("coleta página e sitemap quando o robots permite", async () => {
    pausas.length = 0;
    const { fetchImpl, pedidos } = falso({
      "https://a.test/robots.txt": () =>
        new Response("User-agent: *\nDisallow: /privado\nSitemap: https://a.test/s.xml"),
      "https://a.test/u": () => new Response(HTML),
      "https://a.test/s.xml": () =>
        new Response(
          "<urlset><url><loc>https://a.test/implantes</loc><lastmod>2026-10-01</lastmod></url></urlset>",
        ),
    });
    const r = await coletarConcorrente("https://a.test/u", base(fetchImpl));
    expect(r.retrato.estado).toBe("ok");
    if (r.retrato.estado === "ok") {
      expect(r.retrato.urlsNoSitemap).toBe(1);
      expect(r.retrato.sitemapLastmodMax).toBe("2026-10-01");
      // Página na raiz do host: sem prefixo de unidade, nada do sitemap é atribuído.
      expect(r.retrato.servicosNoSitemap).toEqual([]);
    }
    expect(pedidos).toEqual([
      "https://a.test/robots.txt",
      "https://a.test/u",
      "https://a.test/s.xml",
    ]);
    expect(pausas.every((p) => p >= 1000)).toBe(true);
  });

  it("sitemap de rede: só URLs sob o caminho da unidade contam para os serviços", async () => {
    const { fetchImpl } = falso({
      "https://a.test/robots.txt": () =>
        new Response("User-agent: *\nSitemap: https://a.test/s.xml"),
      "https://a.test/unidade/freguesia": () => new Response(HTML),
      "https://a.test/s.xml": () =>
        new Response(
          "<urlset><url><loc>https://a.test/unidade/freguesia/implantes</loc></url><url><loc>https://a.test/unidade/lapa/ortodontia</loc></url></urlset>",
        ),
    });
    const r = await coletarConcorrente("https://a.test/unidade/freguesia", base(fetchImpl));
    if (r.retrato.estado !== "ok") throw new Error("esperava ok");
    expect(r.retrato.urlsNoSitemap).toBe(2);
    expect(r.retrato.servicosNoSitemap).toEqual(["implantes"]);
  });

  it("robots 403, 401, 429 e 503: lacuna e a página NUNCA é requisitada", async () => {
    for (const st of [401, 403, 429, 503]) {
      const { fetchImpl, pedidos } = falso({
        "https://a.test/robots.txt": () => new Response("", { status: st }),
        "https://a.test/u": () => new Response(HTML),
      });
      const r = await coletarConcorrente("https://a.test/u", base(fetchImpl));
      expect(r.retrato.estado).toBe("lacuna");
      expect(pedidos).toEqual(["https://a.test/robots.txt"]);
    }
  });

  it("robots 404 = sem regras: coleta", async () => {
    const { fetchImpl } = falso({ "https://a.test/u": () => new Response(HTML) });
    const r = await coletarConcorrente("https://a.test/u", base(fetchImpl));
    expect(r.retrato.estado).toBe("ok");
  });

  it("redirecionamento da página para caminho proibido pelo robots: lacuna, destino não requisitado", async () => {
    const { fetchImpl, pedidos } = falso({
      "https://a.test/robots.txt": () => new Response("User-agent: *\nDisallow: /privado"),
      "https://a.test/u": redir("/privado/x"),
      "https://a.test/privado/x": () => new Response(HTML),
    });
    const r = await coletarConcorrente("https://a.test/u", base(fetchImpl));
    expect(r.retrato.estado === "lacuna" && r.retrato.motivoLacuna).toContain(
      "não permite o destino",
    );
    expect(pedidos).not.toContain("https://a.test/privado/x");
  });

  it("redirecionamento para outro host é lacuna", async () => {
    const { fetchImpl } = falso({
      "https://a.test/u": redir("https://outro.test/u"),
    });
    const r = await coletarConcorrente("https://a.test/u", base(fetchImpl));
    expect(r.retrato.estado === "lacuna" && r.retrato.motivoLacuna).toContain("outro host");
  });

  it("destino final em outro caminho do mesmo host: lacuna (escopo), barra final é ok", async () => {
    const { fetchImpl } = falso({
      "https://a.test/u": redir("/home"),
      "https://a.test/home": () => new Response(HTML),
    });
    const r = await coletarConcorrente("https://a.test/u", base(fetchImpl));
    expect(r.retrato.estado === "lacuna" && r.retrato.motivoLacuna).toContain("outro caminho");
    const { fetchImpl: f2 } = falso({
      "https://a.test/u": redir("/u/"),
      "https://a.test/u/": () => new Response(HTML),
    });
    expect((await coletarConcorrente("https://a.test/u", base(f2))).retrato.estado).toBe("ok");
  });

  it("robots no apex redireciona para www: segue (mesmo site)", async () => {
    const { fetchImpl } = falso({
      "https://a.test/robots.txt": redir("https://www.a.test/robots.txt"),
      "https://www.a.test/robots.txt": () => new Response("User-agent: *\nDisallow:"),
      "https://a.test/u": () => new Response(HTML),
    });
    expect((await coletarConcorrente("https://a.test/u", base(fetchImpl))).retrato.estado).toBe(
      "ok",
    );
  });

  it("Crawl-delay do grupo vira a pausa mínima; acima de 60 s vira lacuna", async () => {
    pausas.length = 0;
    const { fetchImpl } = falso({
      "https://a.test/robots.txt": () => new Response("User-agent: *\nCrawl-delay: 7"),
      "https://a.test/u": () => new Response(HTML),
    });
    const r = await coletarConcorrente("https://a.test/u", base(fetchImpl));
    expect(pausas[0]).toBe(7000);
    expect(r.notas.join(" ")).toContain("Crawl-delay de 7 s");
    const { fetchImpl: f2 } = falso({
      "https://a.test/robots.txt": () => new Response("User-agent: *\nCrawl-delay: 600"),
    });
    expect((await coletarConcorrente("https://a.test/u", base(f2))).retrato.estado).toBe("lacuna");
  });

  it("HTML gigante é truncado em 2 MiB e avisado", async () => {
    const gigante = `${HTML}${"x".repeat(3 * 1024 * 1024)}`;
    const { fetchImpl } = falso({ "https://a.test/u": () => new Response(gigante) });
    const r = await coletarConcorrente("https://a.test/u", base(fetchImpl));
    expect(r.retrato.estado).toBe("ok");
    expect(r.notas.join(" ")).toContain("2 MiB");
  });

  it("403 na página é lacuna sem contornar (um único GET da página)", async () => {
    const { fetchImpl, pedidos } = falso({
      "https://a.test/u": () => new Response("", { status: 403 }),
    });
    const r = await coletarConcorrente("https://a.test/u", base(fetchImpl));
    expect(r.retrato.estado === "lacuna" && r.retrato.motivoLacuna).toBe("HTTP 403");
    expect(pedidos.filter((p) => p === "https://a.test/u")).toHaveLength(1);
  });

  it("robots que proíbe o caminho da unidade: lacuna e nenhuma requisição à página", async () => {
    const { fetchImpl, pedidos } = falso({
      "https://a.test/robots.txt": () => new Response("User-agent: *\nDisallow: /u"),
      "https://a.test/u": () => new Response(HTML),
    });
    const r = await coletarConcorrente("https://a.test/u", base(fetchImpl));
    expect(r.retrato.estado === "lacuna" && r.retrato.motivoLacuna).toBe("robots.txt não permite");
    expect(pedidos).toEqual(["https://a.test/robots.txt"]);
  });
});

describe("lerSitemap", () => {
  it("conta <loc> e acha o maior lastmod", () => {
    expect(
      lerSitemap(
        "<urlset><url><loc>https://a.test/1</loc><lastmod>2026-01-02T00:00:00Z</lastmod></url><url><loc>https://a.test/2</loc><lastmod>2026-03-04</lastmod></url></urlset>",
      ),
    ).toEqual({ locs: ["https://a.test/1", "https://a.test/2"], lastmodMax: "2026-03-04" });
    expect(lerSitemap("").lastmodMax).toBeNull();
  });
});
