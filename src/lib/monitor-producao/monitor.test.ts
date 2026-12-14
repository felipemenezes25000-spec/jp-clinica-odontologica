import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { ARTIGOS } from "../conteudo/artigos";
import { bibliotecaPublicada } from "../biblioteca-descoberta";
import { headDoGuia } from "../conteudo/cabecalho-guia";
import { dadosDoArtigo } from "../conteudo/dados-do-artigo";
import { paginaIndexavel } from "../conteudo/indexacao";
import { DESTINOS_PUBLICADOS } from "../conteudo/destinos-publicados";
import { dadosDoTratamento } from "../dadosEstruturados";
import { CACHE_DE_PAGINA_PUBLICA, comCacheDePaginaPublica } from "../../server";
import { SITE_URL, TRATAMENTOS } from "../jp";
import { gerarLlmsFullTxt, gerarLlmsTxt } from "../llms";
import { verificarProducao } from "./executar";
import {
  caminhoDe,
  conferirBuild,
  conferirCabecalhos,
  conferirCache,
  conferirCadeiaParaWww,
  conferirCanonical,
  conferirJsonLd,
  conferirLlms,
  conferirRobots,
  conferirSitemap,
  conferirSitemapTexto,
  conferirUrlsPrivadas,
  conferirXRobots,
  ehRotaCacheavel,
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

  it("todo artigo e todo tratamento indexável do código está no sitemap publicado", () => {
    const caminhos = new Set(conferirSitemap(sitemapReal).locs.map(caminhoDe));
    const faltando = [
      ...ARTIGOS.map((a) => `/conteudo/${a.slug}`),
      ...TRATAMENTOS.map((t) => `/tratamentos/${t.slug}`),
      ...DESTINOS_PUBLICADOS.map((d) => d.caminho),
    ].filter((c) => paginaIndexavel(c) && !caminhos.has(c));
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

describe("conferirSitemapTexto", () => {
  const { locs } = conferirSitemap(sitemapReal);
  it("aceita as URLs canônicas em qualquer ordem, com LF ou CRLF", () => {
    expect(conferirSitemapTexto([...locs].reverse().join("\r\n") + "\r\n", locs)).toEqual([]);
  });
  it("reprova linhas extras, ausentes, duplicadas, privadas e conteúdo que não seja URL", () => {
    for (const errado of [
      locs.slice(1),
      [...locs, locs[0]],
      [`${SITE_URL}/rh`, ...locs.slice(1)],
      ["# Título", ...locs],
    ]) {
      expect(conferirSitemapTexto(errado.join("\n"), locs)).toHaveLength(1);
    }
  });
});

describe("conferirLlms", () => {
  const locs = [...sitemapReal.matchAll(/<loc>([^<]+)<\/loc>/gu)].map((m) => m[1] ?? "");
  it("o llms.txt gerado lista todo tratamento e artigo do sitemap", () => {
    expect(conferirLlms(gerarLlmsTxt(), locs)).toEqual([]);
  });
  it("exige TODAS as URLs do sitemap, inclusive as institucionais e a home", () => {
    const sem = gerarLlmsTxt().replaceAll(`${SITE_URL}/sobre`, "");
    expect(conferirLlms(sem, locs)).toContain("llms.txt não lista /sobre");
    expect(conferirLlms("# JP", locs)).toContain("llms.txt não lista /como-chegar");
    expect(conferirLlms("# JP", locs)).toContain("llms.txt não lista /urgencia-odontologica");
  });
  it("não confunde /conteudo com /conteudo/<slug> nem a home com outra URL", () => {
    const so = `${SITE_URL}/conteudo/algum-artigo`;
    expect(conferirLlms(so, [`${SITE_URL}/conteudo`])).toEqual(["llms.txt não lista /conteudo"]);
    expect(conferirLlms(`[home](${SITE_URL})`, [`${SITE_URL}/`])).toEqual([]);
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
    expect(tiposEsperados("/")).toContain("MedicalBusiness");
    expect(tiposEsperados("/conteudo/x")).toBeUndefined();
    expect(tiposEsperados("/conteudo/tratamento-de-canal")).toEqual(["MedicalWebPage"]);
    expect(tiposEsperados("/conteudo/alcance-da-escovacao")).toEqual(["MedicalWebPage"]);
    expect(tiposEsperados("/tratamentos/periodontia")).toEqual(["MedicalWebPage"]);
    expect(tiposEsperados("/primeira-consulta")).toEqual(["WebPage"]);
    expect(tiposEsperados("/conteudo")).toEqual(["CollectionPage"]);
    expect(tiposEsperados("/tratamentos")).toEqual(["CollectionPage"]);
    expect(tiposEsperados("/como-chegar")).toEqual(["WebPage"]);
    expect(tiposEsperados("/convenios")).toEqual(["WebPage"]);
    expect(tiposEsperados("/duvidas")).toEqual(["WebPage"]);
    expect(tiposEsperados("/urgencia-odontologica")).toEqual(["WebPage"]);
    // sem JSON-LD de propósito (lista vazia) x rota que ninguém mapeou (undefined)
    expect(tiposEsperados("/carreiras")).toEqual([]);
    expect(tiposEsperados("/politica-de-privacidade")).toEqual([]);
    expect(tiposEsperados("/pagina-nova")).toBeUndefined();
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

describe("regras novas do monitor (funções puras)", () => {
  const h = (o: Record<string, string>) => new Headers(o);

  it("X-Robots-Tag: noindex exigido no llms-full e proibido nas páginas", () => {
    expect(
      conferirXRobots(h({ "x-robots-tag": "noindex" }), { rotulo: "/a", noindex: true }),
    ).toEqual([]);
    expect(conferirXRobots(h({}), { rotulo: "/llms-full.txt", noindex: true })).toEqual([
      "/llms-full.txt: sem X-Robots-Tag: noindex",
    ]);
    expect(conferirXRobots(h({}), { rotulo: "/", noindex: false })).toEqual([]);
    expect(
      conferirXRobots(h({ "x-robots-tag": "noindex, nofollow" }), { rotulo: "/", noindex: false }),
    ).toHaveLength(1);
  });

  it("cache: página pública com s-maxage ou marca da borda; 404 e /carreiras fora da borda", () => {
    const pub = { rotulo: "/", cacheavel: true };
    expect(conferirCache(h({ "cache-control": CACHE_DE_PAGINA_PUBLICA }), pub)).toEqual([]);
    // a Vercel tira o s-maxage ao responder, mas deixa X-Vercel-Cache
    expect(
      conferirCache(h({ "cache-control": "public, max-age=0", "x-vercel-cache": "STALE" }), pub),
    ).toEqual([]);
    expect(conferirCache(h({ "cache-control": "public, max-age=0" }), pub)).toHaveLength(1);
    expect(conferirCache(h({ "cache-control": "private, no-store" }), pub)).toHaveLength(1);
    expect(conferirCache(h({}), pub)).toHaveLength(1);
    const fora = { rotulo: "/nao-existe", cacheavel: false };
    expect(
      conferirCache(h({ "cache-control": "public, max-age=0, must-revalidate" }), fora),
    ).toEqual([]);
    expect(conferirCache(h({ "cache-control": CACHE_DE_PAGINA_PUBLICA }), fora)).toHaveLength(1);
  });

  it("a lista de rotas cacheáveis do monitor bate com a de src/server.ts", () => {
    const get = (caminho: string) =>
      comCacheDePaginaPublica(
        new Request(`${SITE_URL}${caminho}`),
        new Response("<html></html>", { status: 200, headers: { "content-type": "text/html" } }),
      ).headers.get("cache-control");
    for (const l of conferirSitemap(sitemapReal).locs) {
      const c = caminhoDe(l);
      expect(get(c) === CACHE_DE_PAGINA_PUBLICA, c).toBe(ehRotaCacheavel(c));
    }
  });

  it("apex→www: cadeia 308 absoluta aceita; sem redirect, 302 e destino errado reprovam", () => {
    const destino = `${SITE_URL}/`;
    const opcoes = { rotulo: "http://apex", destino };
    const apex = SITE_URL.replace("://www.", "://");
    const ok = [
      { url: `http://${apex.slice(8)}/`, status: 308, location: `${apex}/` },
      { url: `${apex}/`, status: 308, location: destino },
      { url: destino, status: 200, location: null },
    ];
    expect(conferirCadeiaParaWww(ok, opcoes)).toEqual([]);
    expect(
      conferirCadeiaParaWww([{ url: `${apex}/`, status: 200, location: null }], opcoes),
    ).toHaveLength(1);
    expect(
      conferirCadeiaParaWww([{ url: `${apex}/`, status: 302, location: destino }], opcoes),
    ).toHaveLength(1);
    expect(
      conferirCadeiaParaWww([{ url: `${apex}/`, status: 308, location: "/" }], opcoes).length,
    ).toBeGreaterThan(0);
    expect(
      conferirCadeiaParaWww([{ url: `${apex}/`, status: 308, location: `${apex}/` }], opcoes),
    ).toHaveLength(1);
    expect(conferirCadeiaParaWww([], opcoes)).toEqual(["http://apex: sem resposta"]);
  });

  it("URLs privadas e *.vercel.app em sitemap e llms*.txt", () => {
    expect(conferirUrlsPrivadas(sitemapReal, "sitemap.xml")).toEqual([]);
    expect(conferirUrlsPrivadas(gerarLlmsTxt(), "llms.txt")).toEqual([]);
    const sujo = `[a](${SITE_URL}/rh/vagas) [b](${SITE_URL}/crc-vitrine) [c](${SITE_URL}/api/x) [d](https://jp-x.vercel.app/)`;
    const p = conferirUrlsPrivadas(sujo, "llms.txt");
    expect(p).toHaveLength(4);
    expect(p.join("\n")).toContain("/rh/vagas");
    expect(p.join("\n")).toContain("jp-x.vercel.app");
  });

  it("build: sem esperado só informa; com esperado a divergência reprova; prefixo vale", () => {
    expect(conferirBuild(null)).toEqual({
      problemas: [],
      avisos: ["build não identificado (sem cabeçalho X-JP-Build)"],
      build: null,
    });
    expect(conferirBuild("3783ed0f521c").problemas).toEqual([]);
    expect(
      conferirBuild("3783ed0f521c", "3783ed0f521c03029b4a44f0a10866178fd2cb12").problemas,
    ).toEqual([]);
    expect(conferirBuild("3783ed0", "3783ed0f521c03029b4a44f0a10866178fd2cb12").problemas).toEqual(
      [],
    );
    expect(conferirBuild("aaaaaaa1111", "3783ed0f521c").problemas).toHaveLength(1);
    // pedir um SHA e não ter marcador não prova nada: reprova
    expect(conferirBuild(null, "3783ed0").problemas).toHaveLength(1);
    expect(conferirBuild("3783ed0", "xyz").problemas).toEqual(["SHA esperado inválido: xyz"]);
  });
});

/** Site falso construído a partir do que o repositório publica (OP-10). */
type DefeitosDoSite = {
  semArtigoNoHtml?: string;
  llms?: string;
  status404?: number;
  /** o apex responde 200 em vez de redirecionar */
  apexSemRedirect?: boolean;
  llmsFullSemNoindex?: boolean;
  /** páginas sem marca de cache */
  semCache?: boolean;
  /** 404 com cache de borda */
  cache404?: boolean;
  /** cabeçalho X-JP-Build (SHA curto); sem ele o cabeçalho não existe */
  build?: string;
  /** JSON-LD da página referencia um @id que ninguém define */
  jsonLdSolto?: boolean;
  /** acrescenta esta URL ao sitemap, sem tipo de JSON-LD mapeado */
  rotaNova?: string;
  /** o alias *.vercel.app responde assim (status e X-Robots-Tag) */
  alias?: { status: number; noindex: boolean };
};

const schemasPublicados = new Map<string, string>([
  ...ARTIGOS.map((a) => [`/conteudo/${a.slug}`, JSON.stringify(dadosDoArtigo(a))] as const),
  ...TRATAMENTOS.map(
    (t) => [`/tratamentos/${t.slug}`, JSON.stringify(dadosDoTratamento(t))] as const,
  ),
  ...DESTINOS_PUBLICADOS.map(
    ({ caminho }) =>
      [caminho, headDoGuia(caminho, bibliotecaPublicada[caminho]!).scripts[0]!.children] as const,
  ),
]);

it.each([
  ["/conteudo/alcance-da-escovacao", "@context", "contexto schema.org"],
  ["/tratamentos/periodontia", "hasPart", "guia sem FAQPage"],
  ["/primeira-consulta", "reviewedBy", "sem revisor"],
  ["/conteudo/tratamento-de-canal", "datePublished", "artigo sem autoria ou datas"],
  ["/tratamentos/ortodontia", "about", "tratamento sem MedicalProcedure"],
])("reprova o perfil de %s quando falta %s", (caminho, campo, mensagem) => {
  const schema = JSON.parse(schemasPublicados.get(caminho)!) as Record<string, unknown>;
  delete schema[campo];
  const html = `<script type="application/ld+json">${JSON.stringify(schema)}</script>`;
  expect(conferirJsonLd(html, caminho, tiposEsperados(caminho), SITE_URL + caminho)).toEqual([
    expect.stringContaining(mensagem),
  ]);
});

function siteFalso(opcoes: DefeitosDoSite = {}) {
  const sitemapXml =
    opcoes.rotaNova === undefined
      ? sitemapReal
      : sitemapReal.replace(
          "</urlset>",
          `<url><loc>${SITE_URL}${opcoes.rotaNova}</loc></url></urlset>`,
        );
  const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/gu)].map((m) => m[1] ?? "");
  const chamadas: string[] = [];
  const apex = SITE_URL.replace("://www.", "://");
  const comBuild: Record<string, string> =
    opcoes.build === undefined ? {} : { "x-jp-build": opcoes.build };
  const resposta = (corpo: string | null, init: ResponseInit) =>
    Promise.resolve(
      new Response(corpo, {
        ...init,
        headers: { ...comBuild, ...(init.headers as Record<string, string> | undefined) },
      }),
    );
  const buscar = (url: string): Promise<Response> => {
    chamadas.push(url);
    const u = new URL(url);
    const caminho = u.pathname.replace(/\/+$/u, "") || "/";
    if (u.host.endsWith(".vercel.app"))
      return resposta("<html></html>", {
        status: opcoes.alias?.status ?? 200,
        headers: opcoes.alias?.noindex === true ? { "x-robots-tag": "noindex, nofollow" } : {},
      });
    // redirecionamentos: http→https no mesmo host; apex→www em https
    if (u.protocol === "http:")
      return resposta(null, { status: 308, headers: { location: `https://${u.host}/` } });
    if (url.startsWith(apex))
      return opcoes.apexSemRedirect === true
        ? resposta("ok", { status: 200 })
        : resposta(null, { status: 308, headers: { location: `${SITE_URL}/` } });
    if (caminho === "/sitemap.xml") return resposta(sitemapXml, { status: 200 });
    if (caminho === "/sitemap.txt") return resposta(locs.join("\n") + "\n", { status: 200 });
    if (caminho === "/robots.txt") return resposta(robotsReal, { status: 200 });
    if (caminho === "/llms.txt")
      return resposta(opcoes.llms ?? gerarLlmsTxt(), {
        status: 200,
        headers: { "cache-control": "public, max-age=3600" },
      });
    if (caminho === "/llms-full.txt")
      return resposta(gerarLlmsFullTxt(), {
        status: 200,
        headers: opcoes.llmsFullSemNoindex === true ? {} : { "x-robots-tag": "noindex" },
      });
    if (caminho.includes("nao-existe-"))
      return resposta("nada", {
        status: opcoes.status404 ?? 404,
        headers: {
          "cache-control":
            opcoes.cache404 === true
              ? CACHE_DE_PAGINA_PUBLICA
              : "public, max-age=0, must-revalidate",
        },
      });
    const loc = locs.find((l) => caminhoDe(l) === caminho);
    if (loc === undefined || caminho === `/conteudo/${opcoes.semArtigoNoHtml ?? "\0"}`)
      return resposta("nada", { status: 404 });
    const tipo = tiposEsperados(caminho)?.[0];
    const schema =
      schemasPublicados.get(caminho) ?? (tipo ? JSON.stringify({ "@type": tipo }) : null);
    const solto =
      opcoes.jsonLdSolto === true
        ? `<script type="application/ld+json">{"isPartOf":{"@id":"${SITE_URL}/#nao-definido"}}</script>`
        : "";
    const ld = (schema ? `<script type="application/ld+json">${schema}</script>` : "") + solto;
    return resposta(`<html><head><link rel="canonical" href="${loc}">${ld}</head></html>`, {
      status: 200,
      headers: {
        "content-type": "text/html",
        ...CABECALHOS_OK,
        ...(opcoes.semCache === true
          ? {}
          : {
              "cache-control": ehRotaCacheavel(caminho)
                ? CACHE_DE_PAGINA_PUBLICA
                : "public, max-age=0, must-revalidate",
            }),
      },
    });
  };
  return { buscar, chamadas, locs };
}

const rapido = { esperar: () => Promise.resolve(), pausaMs: 0, sufixo: "abc" };

describe("verificarProducao (contrato com o que o repositório publica)", () => {
  it("o monitor aprova o site que o sitemap, o llms.txt e os artigos descrevem", async () => {
    const s = siteFalso({ build: "3783ed0f521c" });
    const r = await verificarProducao({ base: SITE_URL, buscar: s.buscar, ...rapido });
    expect(r.problemas).toEqual([]);
    expect(r.build).toBe("3783ed0f521c");
    // uma requisição por URL + sitemap XML e TXT + 3 slugs 404 + robots + llms + llms-full
    // + http→https + apex (http: 3 saltos; https: 2 saltos)
    expect(r.verificadas).toBe(s.locs.length + 2 + 3 + 3 + 1 + 5);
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
    expect(r.problemas).toContain("llms.txt não lista /sobre");
  });

  it("llms.txt com URL /rh reprova", async () => {
    const s = siteFalso({ llms: `${gerarLlmsTxt()}\n- [vagas](${SITE_URL}/rh/vagas)\n` });
    const r = await verificarProducao({ base: SITE_URL, buscar: s.buscar, ...rapido });
    expect(r.problemas).toContain("llms.txt: URL privada listada (/rh/vagas)");
  });

  it("apex sem redirect reprova (http e https)", async () => {
    const s = siteFalso({ apexSemRedirect: true });
    const r = await verificarProducao({ base: SITE_URL, buscar: s.buscar, ...rapido });
    expect(r.problemas.filter((p) => p.includes("→ www"))).toHaveLength(2);
  });

  it("llms-full.txt sem noindex reprova", async () => {
    const s = siteFalso({ llmsFullSemNoindex: true });
    const r = await verificarProducao({ base: SITE_URL, buscar: s.buscar, ...rapido });
    expect(r.problemas).toContain("/llms-full.txt: sem X-Robots-Tag: noindex");
  });

  it("página sem cache público e 404 com cache de borda reprovam", async () => {
    const sem = await verificarProducao({
      base: SITE_URL,
      buscar: siteFalso({ semCache: true }).buscar,
      ...rapido,
    });
    expect(sem.problemas.some((p) => p.includes("Cache-Control não é público"))).toBe(true);
    const c404 = await verificarProducao({
      base: SITE_URL,
      buscar: siteFalso({ cache404: true }).buscar,
      ...rapido,
    });
    expect(
      c404.problemas.filter((p) => p.includes("fora da borda saiu com Cache-Control")),
    ).toHaveLength(3);
  });

  it("rota nova no sitemap sem tipo de JSON-LD mapeado reprova com mensagem clara", async () => {
    const s = siteFalso({ rotaNova: "/pagina-nova" });
    const r = await verificarProducao({ base: SITE_URL, buscar: s.buscar, ...rapido });
    expect(
      r.problemas.some((p) => p.startsWith("/pagina-nova: rota nova sem tipo de JSON-LD")),
    ).toBe(true);
  });

  it("@id solto no JSON-LD reprova por padrão e, com grafoComoFalha: false, vira aviso", async () => {
    const padrao = await verificarProducao({
      base: SITE_URL,
      buscar: siteFalso({ jsonLdSolto: true }).buscar,
      ...rapido,
    });
    expect(padrao.problemas.some((p) => p.includes("#nao-definido"))).toBe(true);
    const aviso = await verificarProducao({
      base: SITE_URL,
      buscar: siteFalso({ jsonLdSolto: true }).buscar,
      grafoComoFalha: false,
      ...rapido,
    });
    expect(aviso.problemas).toEqual([]);
    expect(aviso.avisos.some((a) => a.includes("#nao-definido"))).toBe(true);
  });

  it("build: sem cabeçalho só avisa; com --esperar-sha reprova se divergir ou faltar", async () => {
    const sem = await verificarProducao({
      base: SITE_URL,
      buscar: siteFalso().buscar,
      ...rapido,
    });
    expect(sem.problemas).toEqual([]);
    expect(sem.build).toBeNull();
    expect(sem.avisos).toContain("build não identificado (sem cabeçalho X-JP-Build)");

    const igual = await verificarProducao({
      base: SITE_URL,
      buscar: siteFalso({ build: "3783ed0f521c" }).buscar,
      esperarSha: "3783ed0f521c03029b4a44f0a10866178fd2cb12",
      ...rapido,
    });
    expect(igual.problemas).toEqual([]);

    const diverge = await verificarProducao({
      base: SITE_URL,
      buscar: siteFalso({ build: "aaaaaaa11111" }).buscar,
      esperarSha: "3783ed0f521c03029b4a44f0a10866178fd2cb12",
      ...rapido,
    });
    expect(diverge.problemas).toEqual(["build no ar é aaaaaaa11111, esperado 3783ed0f521c"]);

    const ausente = await verificarProducao({
      base: SITE_URL,
      buscar: siteFalso().buscar,
      esperarSha: "3783ed0",
      ...rapido,
    });
    expect(ausente.problemas).toHaveLength(1);
  });

  it("alias *.vercel.app: noindex aprova, sem noindex reprova, protegido só avisa", async () => {
    const alias = "https://jp-clinica.vercel.app";
    const rodar = (a: { status: number; noindex: boolean }) =>
      verificarProducao({
        base: SITE_URL,
        buscar: siteFalso({ alias: a }).buscar,
        aliasVercel: alias,
        ...rapido,
      });
    expect((await rodar({ status: 200, noindex: true })).problemas).toEqual([]);
    expect((await rodar({ status: 200, noindex: false })).problemas).toEqual([
      `alias ${alias}: sem X-Robots-Tag: noindex`,
    ]);
    const protegido = await rodar({ status: 302, noindex: true });
    expect(protegido.problemas).toEqual([]);
    expect(protegido.avisos.some((a) => a.startsWith(`alias ${alias}: HTTP 302`))).toBe(true);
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

  it("em base local (http) não confere apex nem https", async () => {
    const local = "http://127.0.0.1:3234";
    const s = siteFalso();
    const vistas: string[] = [];
    const buscar = (u: string) => {
      vistas.push(u);
      return s.buscar(u.replace(local, SITE_URL));
    };
    const r = await verificarProducao({ base: local, buscar, ...rapido });
    expect(vistas.every((u) => u.startsWith(local))).toBe(true);
    expect(r.problemas.filter((p) => p.includes("→ www"))).toEqual([]);
  });
});
