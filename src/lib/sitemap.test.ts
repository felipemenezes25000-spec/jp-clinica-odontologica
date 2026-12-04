import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { ARTIGOS } from "./conteudo/artigos";
import { SITE_URL, TRATAMENTOS } from "./jp";

/**
 * O sitemap é estático (public/sitemap.xml). Este teste é o que o mantém
 * honesto: tudo o que está nele precisa existir, ser público e canônico, e
 * todo tratamento com página precisa estar nele.
 */
const xml = readFileSync(join(process.cwd(), "public/sitemap.xml"), "utf8");
const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/gu)].map((m) => m[1] ?? "");
const caminhos = locs.map((l) => l.slice(SITE_URL.length) || "/");

/** Rotas com página própria indexável fora de /tratamentos/$slug. */
const FIXAS = ["/", "/tratamentos", "/como-chegar", "/politica-de-privacidade", "/carreiras"];

/** `<url>` por loc, para ler o lastmod de cada uma. */
const lastmodDe = (loc: string): string | undefined => {
  const bloco = xml.split("<url>").find((b) => b.includes(`<loc>${loc}</loc>`));
  return bloco?.match(/<lastmod>([^<]+)<\/lastmod>/u)?.[1];
};

describe("public/sitemap.xml", () => {
  it("só usa o domínio canônico, sem repetir URL", () => {
    for (const l of locs) expect(l.startsWith(SITE_URL)).toBe(true);
    expect(new Set(locs).size).toBe(locs.length);
  });

  it("tem exatamente a home, as páginas fixas e cada tratamento", () => {
    const esperado = [
      ...FIXAS,
      ...TRATAMENTOS.map((t) => `/tratamentos/${t.slug}`),
      ...(ARTIGOS.length > 0 ? ["/conteudo", ...ARTIGOS.map((a) => `/conteudo/${a.slug}`)] : []),
    ].sort();
    expect([...caminhos].sort()).toEqual(esperado);
  });

  it("não lista rota interna, noindex ou landing com canonical para outra URL", () => {
    const fora = /^\/(crc|rh|api|trabalhe-conosco|crc-vitrine|crc-institucional)\b/u;
    for (const c of caminhos) expect(c).not.toMatch(fora);
    const rotas = readdirSync(join(process.cwd(), "src/routes"))
      .filter((f) => f.endsWith(".tsx") && !f.startsWith("__") && f !== "index.tsx")
      .map((f) => `/${f.replace(/\.tsx$/u, "")}`);
    for (const r of rotas) {
      if (FIXAS.includes(r)) continue;
      expect(caminhos, `${r} é landing/interna e não deveria estar no sitemap`).not.toContain(r);
    }
  });
});

describe("lastmod do sitemap (SEOL-07, SEO-09)", () => {
  it("cada artigo tem lastmod igual ao revisadoEm da aprovação", () => {
    for (const a of ARTIGOS) expect(lastmodDe(`${SITE_URL}/conteudo/${a.slug}`)).toBe(a.revisadoEm);
  });

  it("/conteudo tem a maior data de revisão entre os artigos", () => {
    const maior = ARTIGOS.map((a) => a.revisadoEm)
      .sort()
      .at(-1);
    expect(lastmodDe(`${SITE_URL}/conteudo`)).toBe(maior);
  });

  it("só artigos e o índice têm lastmod: as demais páginas não têm data verificável", () => {
    const comLastmod = locs
      .filter((l) => lastmodDe(l) !== undefined)
      .map((l) => l.slice(SITE_URL.length));
    expect(comLastmod.sort()).toEqual(
      ["/conteudo", ...ARTIGOS.map((a) => `/conteudo/${a.slug}`)].sort(),
    );
  });

  it("a data é ISO válida e não está no futuro", () => {
    for (const l of locs) {
      const d = lastmodDe(l);
      if (d === undefined) continue;
      expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/u);
      expect(new Date(`${d}T00:00:00Z`).getTime()).toBeLessThanOrEqual(Date.now() + 864e5);
    }
  });
});

describe("canonical das landings pagas (SEO-08)", () => {
  const LANDINGS = [
    "implante-dentario",
    "clareamento-dental",
    "limpeza-dental",
    "ortodontia",
    "odontopediatria",
    "protese-dentaria",
    "restauracao-dentaria",
    "harmonizacao-facial",
  ];

  it("cada landing aponta o canonical para o tratamento orgânico, que está no sitemap", () => {
    for (const rota of LANDINGS) {
      const fonte = readFileSync(join(process.cwd(), `src/routes/${rota}.tsx`), "utf8");
      const slug = /const SLUG = "([a-z-]+)"/u.exec(fonte)?.[1];
      expect(slug, rota).toBeDefined();
      // Algumas landings escrevem o canonical por extenso, outras com ${SLUG}.
      const bruto = /const CANONICO = `([^`]+)`/u.exec(fonte)?.[1] ?? "";
      expect(bruto.replace("${SITE_URL}", SITE_URL).replace("${SLUG}", slug ?? ""), rota).toBe(
        `${SITE_URL}/tratamentos/${slug ?? ""}`,
      );
      expect(fonte, rota).toContain('links: [{ rel: "canonical", href: CANONICO }]');
      expect(locs, rota).toContain(`${SITE_URL}/tratamentos/${slug ?? ""}`);
    }
  });
});
