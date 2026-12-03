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
const FIXAS = ["/", "/politica-de-privacidade", "/carreiras"];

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
