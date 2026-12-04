import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { ARTIGOS } from "../conteudo/artigos";
import { SITE_URL, TRATAMENTOS } from "../jp";
import { gerarLlmsTxt } from "../llms";
import { verificarProducao } from "./executar";
import {
  caminhoDe,
  conferirCabecalhos,
  conferirCanonical,
  conferirJsonLd,
  conferirLlms,
  conferirRobots,
  conferirSitemap,
  montarCorpoDaIssue,
  tiposEsperados,
} from "./verificacoes";

const sitemapReal = readFileSync(join(process.cwd(), "public/sitemap.xml"), "utf8");
const robotsReal = readFileSync(join(process.cwd(), "public/robots.txt"), "utf8");

const CABECALHOS_OK = {
  "x-content-type-options": "nosniff",
  "strict-transport-security": "max-age=63072000",
  "x-frame-options": "SAMEORIGIN",
  "content-security-policy-report-only": "default-src 'self'; report-uri /api/csp-relatorio",
};

describe("conferirSitemap", () => {
  it("aceita o sitemap publicado", () => {
    expect(conferirSitemap(sitemapReal).problemas).toEqual([]);
  });

  it("todo artigo e todo tratamento do código está no sitemap publicado", () => {
    const caminhos = new Set(conferirSitemap(sitemapReal).locs.map(caminhoDe));
    const faltando = [
      ...ARTIGOS.map((a) => `/conteudo/${a.slug}`),
      ...TRATAMENTOS.map((t) => `/tratamentos/${t.slug}`),
    ].filter((c) => !caminhos.has(c));
    expect(faltando).toEqual([]);
  });

  it("reprova quando /conteudo e os artigos somem", () => {
    const sem = sitemapReal.replace(/<url><loc>[^<]*\/conteudo[^<]*<\/loc>.*<\/url>\r?\n/gu, "");
    const p = conferirSitemap(sem).problemas;
    expect(p).toContain("sitemap.xml sem /conteudo");
    expect(p).toContain("sitemap.xml sem nenhum artigo em /conteudo/<slug>");
  });

  it("reprova URL repetida, domínio misturado e XML vazio", () => {
    const xml = `<urlset><url><loc>https://a.test/</loc></url><url><loc>https://a.test/</loc></url><url><loc>https://b.test/x</loc></url></urlset>`;
    const p = conferirSitemap(xml).problemas;
    expect(p).toContain("sitemap.xml com URL repetida");
    expect(p.some((x) => x.includes("mistura domínios"))).toBe(true);
    expect(conferirSitemap("<urlset/>").problemas).toHaveLength(1);
  });
});

describe("conferirRobots", () => {
  it("aceita o robots.txt publicado", () => {
    expect(conferirRobots(robotsReal)).toEqual([]);
  });
  it("reprova Disallow: / e falta de Sitemap", () => {
    expect(conferirRobots("User-agent: *\nDisallow: /\n")).toHaveLength(2);
    expect(
      conferirRobots("User-agent: *\nDisallow: /rh\nSitemap: https://x.test/sitemap.xml"),
    ).toEqual([]);
  });
});

describe("conferirLlms", () => {
  const locs = [...sitemapReal.matchAll(/<loc>([^<]+)<\/loc>/gu)].map((m) => m[1] ?? "");
  it("o llms.txt gerado lista todo tratamento e artigo do sitemap", () => {
    expect(conferirLlms(gerarLlmsTxt(), locs)).toEqual([]);
  });
  it("reprova quando um artigo some do llms.txt", () => {
    const slug = ARTIGOS[0]?.slug ?? "x";
    const sem = gerarLlmsTxt().replaceAll(`/conteudo/${slug}`, "/conteudo/removido");
    expect(conferirLlms(sem, locs)).toEqual([`llms.txt não lista /conteudo/${slug}`]);
  });
});

describe("conferirCabecalhos", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  it("aceita o conjunto completo", () => {
    expect(conferirCabecalhos(h(CABECALHOS_OK), { rotulo: "/", exigirHsts: true })).toEqual([]);
  });
  it("reprova CSP-RO sem report-uri, sem nosniff e com Set-Cookie", () => {
    const p = conferirCabecalhos(
      h({
        ...CABECALHOS_OK,
        "content-security-policy-report-only": "default-src 'self'",
        "x-content-type-options": "",
        "set-cookie": "a=b",
      }),
      { rotulo: "/", exigirHsts: true },
    );
    expect(p).toHaveLength(3);
  });
  it("só exige HSTS quando a base é https", () => {
    const { "strict-transport-security": _, ...semHsts } = CABECALHOS_OK;
    expect(conferirCabecalhos(h(semHsts), { rotulo: "/", exigirHsts: false })).toEqual([]);
    expect(conferirCabecalhos(h(semHsts), { rotulo: "/", exigirHsts: true })).toHaveLength(1);
  });
});

describe("canonical e JSON-LD", () => {
  it("canonical tolera barra final e acusa outra URL ou ausência", () => {
    const html = `<link rel="canonical" href="https://x.test/a/">`;
    expect(conferirCanonical(html, "https://x.test/a", "/a")).toEqual([]);
    expect(conferirCanonical(html, "https://x.test/b", "/b")).toHaveLength(1);
    expect(conferirCanonical("<html></html>", "https://x.test/b", "/b")).toEqual([
      "/b: sem canonical",
    ]);
  });
  it("lê @type de topo, de lista e de @graph; acusa JSON inválido e tipo ausente", () => {
    const bloco = (j: string) => `<script type="application/ld+json">${j}</script>`;
    expect(
      conferirJsonLd(bloco('{"@type":["Dentist","MedicalClinic"]}'), "/", ["Dentist"]),
    ).toEqual([]);
    expect(
      conferirJsonLd(bloco('{"@graph":[{"@type":"BlogPosting"}]}'), "/a", [
        "Article",
        "BlogPosting",
      ]),
    ).toEqual([]);
    expect(conferirJsonLd(bloco("{quebrado"), "/a")).toEqual(["/a: JSON-LD inválido"]);
    expect(conferirJsonLd(bloco('{"@type":"WebPage"}'), "/a", ["MedicalWebPage"])).toHaveLength(1);
  });
  it("define o tipo esperado por rota", () => {
    expect(tiposEsperados("/")).toContain("Dentist");
    expect(tiposEsperados("/conteudo/x")).toContain("MedicalWebPage");
    expect(tiposEsperados("/conteudo")).toEqual(["CollectionPage"]);
    expect(tiposEsperados("/tratamentos")).toEqual(["CollectionPage"]);
    expect(tiposEsperados("/como-chegar")).toEqual([]);
    expect(tiposEsperados("/urgencia-odontologica")).toEqual(["WebPage"]);
  });
});

describe("corpo da issue", () => {
  it("lista os problemas, linka a execução e limita o tamanho", () => {
    const muitos = Array.from({ length: 50 }, (_, i) => `p${String(i)}`);
    const c = montarCorpoDaIssue(muitos, {
      site: "https://x.test",
      execucao: "https://gh/run/1",
      verificadas: 20,
    });
    expect(c).toContain("50 problema(s)");
    expect(c).toContain("... e mais 10");
    expect(c).toContain("https://gh/run/1");
  });
});

/** Site falso construído a partir do que o repositório publica (OP-10). */
function siteFalso(opcoes: { semArtigoNoHtml?: string; llms?: string; status404?: number } = {}) {
  const locs = [...sitemapReal.matchAll(/<loc>([^<]+)<\/loc>/gu)].map((m) => m[1] ?? "");
  const chamadas: string[] = [];
  const buscar = (url: string): Promise<Response> => {
    chamadas.push(url);
    const { pathname } = new URL(url);
    const caminho = pathname.replace(/\/+$/u, "") || "/";
    if (url.startsWith("http://"))
      return Promise.resolve(
        new Response(null, { status: 308, headers: { location: SITE_URL + "/" } }),
      );
    if (caminho === "/sitemap.xml")
      return Promise.resolve(new Response(sitemapReal, { status: 200 }));
    if (caminho === "/robots.txt")
      return Promise.resolve(new Response(robotsReal, { status: 200 }));
    if (caminho === "/llms.txt")
      return Promise.resolve(new Response(opcoes.llms ?? gerarLlmsTxt(), { status: 200 }));
    if (caminho.includes("nao-existe-"))
      return Promise.resolve(new Response("nada", { status: opcoes.status404 ?? 404 }));
    const loc = locs.find((l) => caminhoDe(l) === caminho);
    if (loc === undefined || caminho === `/conteudo/${opcoes.semArtigoNoHtml ?? "\0"}`)
      return Promise.resolve(new Response("nada", { status: 404 }));
    const tipo = tiposEsperados(caminho)[0];
    const ld =
      tipo === undefined ? "" : `<script type="application/ld+json">{"@type":"${tipo}"}</script>`;
    return Promise.resolve(
      new Response(`<html><head><link rel="canonical" href="${loc}">${ld}</head></html>`, {
        status: 200,
        headers: { "content-type": "text/html", ...CABECALHOS_OK },
      }),
    );
  };
  return { buscar, chamadas, locs };
}

const rapido = { esperar: () => Promise.resolve(), pausaMs: 0, sufixo: "abc" };

describe("verificarProducao (contrato com o que o repositório publica)", () => {
  it("o monitor aprova o site que o sitemap, o llms.txt e os artigos descrevem", async () => {
    const s = siteFalso();
    const r = await verificarProducao({ base: SITE_URL, buscar: s.buscar, ...rapido });
    expect(r.problemas).toEqual([]);
    // uma requisição por URL do sitemap + sitemap + 3 slugs 404 + robots + llms + http→https
    expect(r.verificadas).toBe(s.locs.length + 1 + 3 + 2 + 1);
    // cobre todo artigo e todo tratamento publicados em código
    for (const a of ARTIGOS) expect(s.chamadas).toContain(`${SITE_URL}/conteudo/${a.slug}`);
    for (const t of TRATAMENTOS) expect(s.chamadas).toContain(`${SITE_URL}/tratamentos/${t.slug}`);
  });

  it("um sitemap com 6 artigos e site com só 5 reprova", async () => {
    const sexto = `<url><loc>${SITE_URL}/conteudo/sexto-artigo</loc></url></urlset>`;
    const s = siteFalso();
    const buscar = (url: string) =>
      url.endsWith("/sitemap.xml")
        ? Promise.resolve(new Response(sitemapReal.replace("</urlset>", sexto), { status: 200 }))
        : s.buscar(url);
    const r = await verificarProducao({ base: SITE_URL, buscar, ...rapido });
    expect(r.problemas).toContain("/conteudo/sexto-artigo: HTTP 404 (esperado 200)");
  });

  it("slug inexistente que responde 200 (soft-404) reprova", async () => {
    const s = siteFalso({ status404: 200 });
    const r = await verificarProducao({ base: SITE_URL, buscar: s.buscar, ...rapido });
    expect(r.problemas.filter((p) => p.includes("esperado 404"))).toHaveLength(3);
  });

  it("llms.txt sem os artigos reprova", async () => {
    const s = siteFalso({ llms: "# JP\n" });
    const r = await verificarProducao({ base: SITE_URL, buscar: s.buscar, ...rapido });
    expect(r.problemas.some((p) => p.startsWith("llms.txt não lista /conteudo/"))).toBe(true);
  });

  it("tenta de novo em erro de rede e em 5xx, e não passa em silêncio se persistir", async () => {
    let n = 0;
    const s = siteFalso();
    const buscar = (url: string) => {
      if (url.endsWith("/sitemap.xml") && n++ < 2) return Promise.reject(new Error("timeout"));
      return s.buscar(url);
    };
    const ok = await verificarProducao({ base: SITE_URL, buscar, ...rapido });
    expect(ok.problemas).toEqual([]);
    const fora = await verificarProducao({
      base: "http://127.0.0.1:1",
      buscar: () => Promise.reject(new Error("ECONNREFUSED")),
      ...rapido,
    });
    expect(fora.problemas[0]).toContain("sem resposta (ECONNREFUSED)");
  });

  it("respeita o teto de URLs: sitemap maior que o limite reprova em vez de pular", async () => {
    const s = siteFalso();
    const r = await verificarProducao({ base: SITE_URL, buscar: s.buscar, maxUrls: 3, ...rapido });
    expect(r.problemas.some((p) => p.includes("no máximo 3"))).toBe(true);
    expect(
      s.chamadas.filter(
        (u) => /\/(conteudo|tratamentos)\/[a-z-]+$/u.test(u) && !u.includes("nao-existe"),
      ).length,
    ).toBeLessThanOrEqual(3);
  });
});
