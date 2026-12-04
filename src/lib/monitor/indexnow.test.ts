import { describe, expect, it } from "vitest";

import {
  LIMITE_LOTE,
  SITE_INDEXNOW,
  decodificarEntidadesXml,
  interpretarStatus,
  lerSitemap,
  montarCorpo,
  selecionarUrls,
  validarCorpo,
  type EntradaSitemap,
} from "./indexnow";

const u = (p: string, lastmod: string | null = "2026-12-03"): EntradaSitemap => ({
  loc: `${SITE_INDEXNOW}${p}`,
  lastmod,
});

describe("sitemap e entidades XML", () => {
  it("decodifica &amp; e entidades numéricas", () => {
    expect(decodificarEntidadesXml("a?x=1&amp;y=2&#38;z=&#x33;")).toBe("a?x=1&y=2&z=3");
    const xml = `<urlset><url><loc>${SITE_INDEXNOW}/a?x=1&amp;y=2</loc><lastmod>2026-12-03</lastmod></url></urlset>`;
    expect(lerSitemap(xml)).toEqual([{ loc: `${SITE_INDEXNOW}/a?x=1&y=2`, lastmod: "2026-12-03" }]);
  });
});

describe("seleção de URLs", () => {
  const entradas = [
    u("/a", "2026-12-01"),
    u("/b", "2026-12-03"),
    u("/c", "2026-12-04"),
    u("/d", null),
  ];

  it("--desde envia só o lastmod igual ou mais novo", () => {
    const s = selecionarUrls(entradas, { desde: "2026-12-03" });
    expect(s.enviar).toEqual([`${SITE_INDEXNOW}/b`, `${SITE_INDEXNOW}/c`]);
    expect(s.descartadas.map((d) => d.url)).toEqual([`${SITE_INDEXNOW}/d`]); // sem lastmod: não dá para saber
  });

  it("sem critério nada é enviado; --tudo envia todas (menos as sem host válido)", () => {
    expect(selecionarUrls(entradas, {}).enviar).toEqual([]);
    expect(selecionarUrls(entradas, { tudo: true }).enviar).toHaveLength(4);
  });

  it("lista explícita aceita caminho relativo", () => {
    expect(selecionarUrls([], { lista: ["/conteudo/x", `${SITE_INDEXNOW}/`] }).enviar).toEqual([
      `${SITE_INDEXNOW}/conteudo/x`,
      `${SITE_INDEXNOW}/`,
    ]);
  });

  it("descarta e reporta host de fora, http e área interna", () => {
    const s = selecionarUrls(
      [
        { loc: "https://outro.com/x", lastmod: "2026-12-03" },
        { loc: "http://www.jpclinicaodontologica.com.br/x", lastmod: "2026-12-03" },
        u("/rh"),
        u("/rh/vagas"),
        u("/api/x"),
        u("/crc"),
        u("/tratamentos/ortodontia"),
      ],
      { tudo: true },
    );
    expect(s.enviar).toEqual([`${SITE_INDEXNOW}/tratamentos/ortodontia`]);
    expect(s.descartadas).toHaveLength(6);
    expect(s.descartadas[0]?.motivo).toContain("host canônico");
  });

  it("respeita o Disallow do robots.txt do próprio site", () => {
    const s = selecionarUrls([u("/privado/x"), u("/ok")], {
      tudo: true,
      robotsTexto: "User-agent: *\nDisallow: /privado",
    });
    expect(s.enviar).toEqual([`${SITE_INDEXNOW}/ok`]);
  });

  it("deduplica e remove fragmento", () => {
    const s = selecionarUrls([u("/a"), { loc: `${SITE_INDEXNOW}/a#topo`, lastmod: "2026-12-03" }], {
      tudo: true,
    });
    expect(s.enviar).toEqual([`${SITE_INDEXNOW}/a`]);
  });

  it("10.050 URLs viram 10.000", () => {
    const muitas = Array.from({ length: 10_050 }, (_, i) => u(`/p/${String(i)}`));
    const s = selecionarUrls(muitas, { tudo: true });
    expect(s.enviar).toHaveLength(LIMITE_LOTE);
    expect(s.truncadas).toBe(50);
  });
});

describe("corpo e status", () => {
  const chave = "0123456789abcdef0123456789abcdef";

  it("montarCorpo declara host, chave e keyLocation no host canônico", () => {
    const c = montarCorpo(chave, `${chave}.txt`, [`${SITE_INDEXNOW}/`]);
    expect(c).toEqual({
      host: "www.jpclinicaodontologica.com.br",
      key: chave,
      keyLocation: `${SITE_INDEXNOW}/${chave}.txt`,
      urlList: [`${SITE_INDEXNOW}/`],
    });
    expect(validarCorpo(c)).toEqual([]);
  });

  it("validarCorpo barra host de fora, chave curta, lote vazio e grande", () => {
    const base = montarCorpo(chave, `${chave}.txt`, [`${SITE_INDEXNOW}/`]);
    expect(validarCorpo({ ...base, urlList: ["https://outro.com/x"] })).toHaveLength(1);
    expect(validarCorpo({ ...base, key: "curta" })).toHaveLength(1);
    expect(validarCorpo({ ...base, urlList: [] })).toHaveLength(1);
    expect(validarCorpo({ ...base, keyLocation: "https://outro.com/k.txt" })).toHaveLength(1);
    expect(
      validarCorpo({
        ...base,
        urlList: Array.from({ length: LIMITE_LOTE + 1 }, () => `${SITE_INDEXNOW}/`),
      }),
    ).not.toEqual([]);
  });

  it("200/202 ok; 403/422/429 falham com a causa", () => {
    expect(interpretarStatus(200).ok).toBe(true);
    expect(interpretarStatus(202).ok).toBe(true);
    for (const s of [400, 403, 422, 429]) expect(interpretarStatus(s).ok).toBe(false);
    expect(interpretarStatus(403).mensagem).toContain("chave");
    expect(interpretarStatus(500).mensagem).toContain("inesperado");
  });
});
