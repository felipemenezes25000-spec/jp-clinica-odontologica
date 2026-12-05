import { describe, expect, it } from "vitest";

import {
  dadosDoComoChegar,
  dadosDoHubDeTratamentos,
  dadosDoSobre,
  dadosDoTratamento,
  dadosDaUrgencia,
} from "../dadosEstruturados";
import { SITE_URL, TRATAMENTOS } from "../jp";
import {
  analisarPagina,
  atributosDaTag,
  blocosJsonLd,
  conferirBreadcrumb,
  conferirGrafoJsonLd,
  conferirImagemSocial,
  conferirQueryDeCampanha,
  idsSoltos,
  metaDoHtml,
  textoVisivel,
} from "./pagina";

const TEXTO = "Atendimento odontológico na Freguesia do Ó, em São Paulo. ".repeat(8);
const TITULO = "Implante dentário na Freguesia do Ó | JP Clínica";
const DESCRICAO =
  "Implante dentário com avaliação individual na JP Clínica Odontológica, na Vila Bruna, região da Freguesia do Ó, São Paulo.";

type Opcoes = {
  lang?: string | null;
  titulo?: string;
  descricao?: string;
  canonical?: string;
  ogUrl?: string;
  h1?: string;
  texto?: string;
  jsonLd?: unknown[];
  semOgImagem?: boolean;
  semTwitter?: boolean;
  robots?: string;
  /** embaralha a ordem dos atributos de meta e link */
  invertido?: boolean;
};

/** HTML mínimo mas COMPLETO de uma página do sitemap, com ganchos para estragar uma coisa de cada vez. */
function html(url: string, o: Opcoes = {}): string {
  const meta = (chave: string, content: string, atributo = "property") =>
    o.invertido === true
      ? `<meta content="${content}" ${atributo}="${chave}">`
      : `<meta ${atributo}="${chave}" content="${content}">`;
  const link = (rel: string, href: string) =>
    o.invertido === true
      ? `<link href="${href}" rel="${rel}">`
      : `<link rel="${rel}" href="${href}">`;
  const lang = o.lang === null ? "" : ` lang="${o.lang ?? "pt-BR"}"`;
  const imagem = `${SITE_URL}/og.png`;
  return [
    `<!DOCTYPE html><html${lang}><head>`,
    `<title>${o.titulo ?? TITULO}</title>`,
    meta("description", o.descricao ?? DESCRICAO, "name"),
    link("canonical", o.canonical ?? url),
    ...(o.robots === undefined ? [] : [meta("robots", o.robots, "name")]),
    meta("og:title", TITULO),
    meta("og:description", DESCRICAO),
    meta("og:url", o.ogUrl ?? url),
    ...(o.semOgImagem === true
      ? []
      : [
          meta("og:image", imagem),
          meta("og:image:width", "1200"),
          meta("og:image:height", "630"),
          meta("og:image:alt", "Fachada da clínica"),
        ]),
    ...(o.semTwitter === true
      ? []
      : [
          meta("twitter:card", "summary_large_image", "name"),
          meta("twitter:image", imagem, "name"),
        ]),
    ...(o.jsonLd ?? []).map(
      (j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`,
    ),
    `</head><body><header><nav>menu</nav></header><main>`,
    o.h1 === "" ? "<h1></h1>" : `<h1>${o.h1 ?? "Implante dentário"}</h1>`,
    `<p>${o.texto ?? TEXTO}</p></main><script>window.__x = "texto de script que nao conta"</script></body></html>`,
  ].join("");
}

const PRIMEIRO = TRATAMENTOS[0];
if (PRIMEIRO === undefined) throw new Error("sem tratamento");
const URL_TRATAMENTO = `${SITE_URL}/tratamentos/${PRIMEIRO.slug}`;
const analisar = (h: string, url: string, extra = {}) =>
  analisarPagina(h, { caminho: new URL(url).pathname, loc: url, noSitemap: true, ...extra });

describe("analisarPagina: fixtures por tipo de rota", () => {
  const t = PRIMEIRO;

  it("home: sem breadcrumb exigido", () => {
    const url = `${SITE_URL}/`;
    expect(analisar(html(url), url).problemas).toEqual([]);
  });

  it("tratamento: breadcrumb do JSON-LD real", () => {
    expect(
      analisar(html(URL_TRATAMENTO, { jsonLd: [dadosDoTratamento(t)] }), URL_TRATAMENTO).problemas,
    ).toEqual([]);
  });

  it("hub, sobre, como-chegar e urgência: breadcrumb dos construtores reais", () => {
    const casos: [string, unknown][] = [
      [`${SITE_URL}/tratamentos`, dadosDoHubDeTratamentos()],
      [`${SITE_URL}/sobre`, dadosDoSobre()],
      [`${SITE_URL}/como-chegar`, dadosDoComoChegar()],
      [`${SITE_URL}/urgencia-odontologica`, dadosDaUrgencia()],
    ];
    for (const [url, dados] of casos)
      expect(analisar(html(url, { jsonLd: [dados] }), url).problemas, url).toEqual([]);
  });

  it("artigo: breadcrumb esperado mas ausente reprova", () => {
    const url = `${SITE_URL}/conteudo/tratamento-de-canal`;
    expect(analisar(html(url), url).problemas).toEqual([
      "/conteudo/tratamento-de-canal: sem BreadcrumbList no JSON-LD",
    ]);
  });
});

describe("analisarPagina: casos negativos", () => {
  const url = URL_TRATAMENTO;
  const ld = [dadosDoTratamento(PRIMEIRO)];
  const so = (o: Opcoes) => analisar(html(url, { jsonLd: ld, ...o }), url).problemas;

  it("canonical em http, no apex ou relativo (sem lançar exceção)", () => {
    const naoAbsoluto = expect.arrayContaining([
      expect.stringContaining("canonical não é absoluto https"),
    ]);
    expect(so({ canonical: url.replace("https://", "http://") })).toEqual(naoAbsoluto);
    expect(so({ canonical: url.replace("://www.", "://") }).join()).toContain("esperado");
    expect(so({ canonical: new URL(url).pathname })).toEqual(naoAbsoluto);
    expect(so({ canonical: "https://outro.test/x" }).join()).toContain("esperado");
  });

  it("canonical com barra final é tolerado", () => {
    expect(so({ canonical: `${url}/`, ogUrl: `${url}/` })).toEqual([]);
  });

  it("lang ausente ou diferente de pt-BR", () => {
    expect(so({ lang: null })).toEqual([expect.stringContaining('<html lang="pt-BR">')]);
    expect(so({ lang: "en" })).toHaveLength(1);
  });

  it("title de 61 caracteres reprova e o de 60 passa", () => {
    expect(so({ titulo: "x".repeat(61) })).toEqual([expect.stringContaining("title com 61")]);
    expect(so({ titulo: "x".repeat(60) })).toEqual([]);
  });

  it("description fora de 110-160", () => {
    expect(so({ descricao: "x".repeat(109) })).toHaveLength(1);
    expect(so({ descricao: "x".repeat(161) })).toHaveLength(1);
    expect(so({ descricao: "x".repeat(110) })).toEqual([]);
    expect(so({ descricao: "x".repeat(160) })).toEqual([]);
  });

  it("H1 vazio e pouco texto visível no HTML bruto", () => {
    expect(so({ h1: "" })).toEqual([expect.stringContaining("<h1> vazio")]);
    expect(so({ texto: "curto" })).toEqual([expect.stringContaining("texto visível")]);
  });

  it("noindex numa URL do sitemap", () => {
    expect(so({ robots: "noindex, nofollow" })).toEqual([expect.stringContaining("noindex")]);
  });

  it("og:url diferente do canonical, og:image sem dimensões e sem twitter", () => {
    expect(so({ ogUrl: `${SITE_URL}/outra` })).toEqual([expect.stringContaining("og:url")]);
    const p = so({ semOgImagem: true, semTwitter: true });
    expect(p).toEqual(
      expect.arrayContaining([
        expect.stringContaining("sem og:image"),
        expect.stringContaining("sem twitter:card"),
        expect.stringContaining("sem twitter:image"),
      ]),
    );
  });

  it("og:url da home sem a barra final é aceito (só a barra difere)", () => {
    const home = `${SITE_URL}/`;
    expect(analisar(html(home, { ogUrl: SITE_URL }), home).problemas).toEqual([]);
  });

  it("atributos em ordem inversa dão o mesmo resultado", () => {
    expect(so({ invertido: true })).toEqual(so({}));
    expect(so({ invertido: true })).toEqual([]);
    expect(so({ invertido: true, canonical: "https://outro.test/x" }).join()).toContain("esperado");
  });

  it("página fora do sitemap não exige og nem canonical, só avisa da imagem", () => {
    const r = analisarPagina(html(url, { semOgImagem: true, canonical: "https://x.test/" }), {
      caminho: "/landing",
      noSitemap: false,
    });
    expect(r.problemas).toEqual([]);
    expect(r.avisos).toEqual(["/landing: sem og:image"]);
  });
});

describe("conferirBreadcrumb", () => {
  const item = (position: number, url: string) => ({
    "@type": "ListItem",
    position,
    name: "n",
    item: url,
  });
  const lista = (...itens: unknown[]) => ({ "@type": "BreadcrumbList", itemListElement: itens });
  const url = `${SITE_URL}/sobre`;
  const op = { rotulo: "/sobre", url, exigido: true };

  it("home primeiro, página por último, posições 1..n", () => {
    expect(conferirBreadcrumb([lista(item(1, `${SITE_URL}/`), item(2, url))], op)).toEqual([]);
  });
  it("buraco nas posições, 1º item que não é a home e último que não é a página", () => {
    expect(conferirBreadcrumb([lista(item(1, `${SITE_URL}/`), item(3, url))], op)).toHaveLength(1);
    expect(conferirBreadcrumb([lista(item(1, `${SITE_URL}/x`), item(2, url))], op)).toHaveLength(1);
    expect(
      conferirBreadcrumb([lista(item(1, `${SITE_URL}/`), item(2, `${SITE_URL}/outra`))], op),
    ).toHaveLength(1);
  });
  it("aceita breadcrumb dentro de @graph e de propriedade da página", () => {
    const dentro = { "@type": "WebPage", breadcrumb: lista(item(1, `${SITE_URL}/`), item(2, url)) };
    expect(conferirBreadcrumb([{ "@graph": [dentro] }], op)).toEqual([]);
  });
  it("sem lista: reprova só se exigido", () => {
    expect(conferirBreadcrumb([], op)).toHaveLength(1);
    expect(conferirBreadcrumb([], { ...op, exigido: false })).toEqual([]);
  });
});

describe("integridade do grafo JSON-LD (idsSoltos)", () => {
  const pagina = {
    "@type": "WebPage",
    "@id": "https://x.test/a#pagina",
    isPartOf: { "@id": "https://x.test/#site" },
  };
  const site = { "@type": "WebSite", "@id": "https://x.test/#site", url: "https://x.test" };

  it("@id definido no próprio documento não é solto", () => {
    expect(idsSoltos([{ ...pagina, isPartOf: { ...site } }])).toEqual([]);
  });
  it("@id solto é listado", () => {
    expect(idsSoltos([pagina])).toEqual(["https://x.test/#site"]);
  });
  it("@id definido em OUTRO documento da página: ok na página, solto se lido isolado", () => {
    expect(idsSoltos([pagina, site])).toEqual([]);
    expect(idsSoltos([pagina, site], { isolado: true })).toEqual(["https://x.test/#site"]);
  });
  it("@graph e listas são percorridos", () => {
    expect(idsSoltos([{ "@graph": [pagina, site] }])).toEqual([]);
  });
  it("mensagem por página a partir do HTML", () => {
    const h = `<script type="application/ld+json">${JSON.stringify(pagina)}</script>`;
    expect(conferirGrafoJsonLd(h, "/a")).toEqual([
      "/a: JSON-LD referencia https://x.test/#site sem defini-lo na página",
    ]);
  });
});

describe("utilitários de parsing", () => {
  it("atributosDaTag independe da ordem, de aspas e de entidades", () => {
    expect(atributosDaTag(`<meta content='a &amp; b' name="x">`)).toEqual({
      content: "a & b",
      name: "x",
    });
  });
  it("textoVisivel ignora script, style, comentário e tags", () => {
    expect(
      textoVisivel(
        `<html><head><style>a{}</style></head><body><!-- c --><p>Olá <b>mundo</b></p><script>x()</script></body></html>`,
      ),
    ).toBe("Olá mundo");
  });
  it("blocosJsonLd conta o inválido e lê o tipo em qualquer ordem de atributos", () => {
    const h = `<script data-x="1" type="application/ld+json">{"a":1}</script><script type="application/ld+json">{quebrado</script>`;
    expect(blocosJsonLd(h)).toEqual({ blocos: [{ a: 1 }], invalidos: 1 });
  });
  it("metaDoHtml lê name e property", () => {
    expect(metaDoHtml(`<meta content="v" property="og:title">`, "og:title")).toBe("v");
  });
});

describe("og:image e query de campanha", () => {
  it("imagem social: 200 e image/*", () => {
    expect(conferirImagemSocial({ status: 200, tipo: "image/png" }, "/")).toEqual([]);
    expect(conferirImagemSocial({ status: 404, tipo: "text/html" }, "/")).toHaveLength(1);
    expect(conferirImagemSocial({ status: 200, tipo: "text/html" }, "/")).toHaveLength(1);
  });

  it("canonical e og:url limpos com utm, gclid e fbclid; query suja reprova", () => {
    const url = `${SITE_URL}/`;
    const op = { rotulo: "/ com query", urlLimpa: url };
    expect(conferirQueryDeCampanha(html(url), op)).toEqual([]);
    const suja = html(`${url}?utm_source=google&utm_medium=organic&utm_campaign=gbp`);
    expect(conferirQueryDeCampanha(suja, op).length).toBeGreaterThanOrEqual(2);
    expect(conferirQueryDeCampanha(html(url, { robots: "noindex" }), op)).toHaveLength(1);
  });
});
