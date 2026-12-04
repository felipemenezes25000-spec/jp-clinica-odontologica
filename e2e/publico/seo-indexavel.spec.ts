import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

/**
 * O que o robô recebe do SERVIDOR, sem executar JavaScript: status, title,
 * description, H1, canonical, JSON-LD e links internos. Roda só no projeto
 * desktop — o HTML do servidor é o mesmo nos dois.
 */
/*
 * A LISTA VEM DO SITEMAP PUBLICADO, e não de uma cópia: artigo ou página nova
 * entra no sitemap e passa a ser conferida aqui sem ninguém lembrar de editar
 * este arquivo (OP-10/E-02). O piso de 18 URLs pega o sitemap esvaziado.
 */
const INDEXAVEIS = [
  ...readFileSync(join(process.cwd(), "public", "sitemap.xml"), "utf8").matchAll(
    /<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/gu,
  ),
].map((m) => m[1] || "/");

test("o sitemap tem as páginas que o site publica", () => {
  expect(INDEXAVEIS.length).toBeGreaterThanOrEqual(18);
  expect(INDEXAVEIS).toContain("/");
  expect(INDEXAVEIS).toContain("/como-chegar");
  expect(INDEXAVEIS.filter((r) => r.startsWith("/conteudo/")).length).toBeGreaterThanOrEqual(5);
});

const pegar = (html: string, re: RegExp) => [...html.matchAll(re)].map((m) => m[1] ?? "");

test.describe("SEO no HTML do servidor", () => {
  test.skip(({ browserName, isMobile }) => isMobile || browserName !== "chromium");

  test("cada página indexável: 200, title e description únicos, um H1, canonical próprio, JSON-LD válido", async ({
    request,
  }) => {
    const titulos = new Set<string>();
    const descricoes = new Set<string>();
    for (const rota of INDEXAVEIS) {
      const r = await request.get(rota);
      expect(r.status(), rota).toBe(200);
      const html = await r.text();

      const [titulo] = pegar(html, /<title>([^<]*)<\/title>/gu);
      const [descricao] = pegar(html, /<meta name="description" content="([^"]*)"/gu);
      expect(titulo, rota).toBeTruthy();
      expect(descricao, rota).toBeTruthy();
      expect(titulos.has(titulo ?? ""), `title repetido em ${rota}`).toBe(false);
      expect(descricoes.has(descricao ?? ""), `description repetida em ${rota}`).toBe(false);
      titulos.add(titulo ?? "");
      descricoes.add(descricao ?? "");

      expect((html.match(/<h1[\s>]/gu) ?? []).length, rota).toBe(1);
      expect(html, rota).not.toMatch(/<meta name="robots" content="[^"]*noindex/u);

      const [canonical] = pegar(html, /<link rel="canonical" href="([^"]*)"/gu);
      expect(new URL(canonical ?? "").pathname.replace(/\/$/u, "") || "/", rota).toBe(
        rota.replace(/\/$/u, "") || "/",
      );

      for (const bloco of pegar(
        html,
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/gu,
      )) {
        expect(() => JSON.parse(bloco), rota).not.toThrow();
      }
    }
  });

  test("nenhum link interno quebrado a partir das páginas indexáveis", async ({ request }) => {
    const vistos = new Set<string>();
    for (const rota of INDEXAVEIS) {
      const html = await (await request.get(rota)).text();
      for (const href of pegar(html, /href="(\/[^"#?]*)/gu)) {
        if (href.startsWith("//") || href.startsWith("/assets/") || vistos.has(href)) continue;
        vistos.add(href);
        const r = await request.get(href);
        expect(r.status(), `${href} (linkado de ${rota})`).toBeLessThan(400);
      }
    }
    expect(vistos.size).toBeGreaterThan(5);
  });

  test("cabeçalhos de segurança, robots.txt e llms.txt", async ({ request }) => {
    const home = await request.get("/");
    expect(home.headers()["x-content-type-options"]).toBe("nosniff");
    expect(home.headers()["content-security-policy-report-only"]).toContain("default-src 'self'");

    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("Sitemap:");

    const llms = await request.get("/llms.txt");
    expect(llms.status()).toBe(200);
    expect(llms.headers()["content-type"]).toContain("text/markdown");
    expect(await llms.text()).toContain("# JP Clínica Integrada Odontológica");
  });
});
