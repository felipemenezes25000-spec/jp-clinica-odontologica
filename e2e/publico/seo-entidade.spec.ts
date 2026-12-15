import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

/**
 * Entidade local no HTML do SERVIDOR: /como-chegar, o sitemap, as landings
 * pagas e os arquivos para agentes (llms.txt, llms-full.txt, robots.txt).
 * Só no desktop: o HTML do servidor é o mesmo nos dois projetos.
 */
const SITE = "https://www.jpclinicaodontologica.com.br";
const pegar = (html: string, re: RegExp) => [...html.matchAll(re)].map((m) => m[1] ?? "");

test.describe("entidade local", () => {
  test.skip(({ browserName, isMobile }) => isMobile || browserName !== "chromium");

  test("/como-chegar: indexável, canonical próprio, endereço, regiões e JSON-LD coerentes", async ({
    request,
  }) => {
    const r = await request.get("/como-chegar");
    expect(r.status()).toBe(200);
    const html = await r.text();

    expect(html).not.toMatch(/<meta name="robots" content="[^"]*noindex/u);
    expect(pegar(html, /<link rel="canonical" href="([^"]*)"/gu)).toEqual([`${SITE}/como-chegar`]);
    expect((html.match(/<h1[\s>]/gu) ?? []).length).toBe(1);
    const [titulo] = pegar(html, /<title>([^<]*)<\/title>/gu);
    expect((titulo ?? "").length).toBeLessThanOrEqual(60);

    // Endereço, regiões e botões de mapa; o iframe não carrega no início.
    expect(html).toContain("R. Rio Verde, 1029");
    for (const regiao of ["Freguesia do Ó", "Cachoeirinha", "Pirituba"]) {
      expect(html).toContain(regiao);
    }
    expect(html).toContain("Traçar rota");
    expect(html).not.toContain("<iframe");

    const blocos = pegar(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/gu);
    expect(blocos.length).toBeGreaterThan(0);
    const nos = blocos.flatMap((b) => {
      const grafo = JSON.parse(b) as { "@graph": Record<string, unknown>[] };
      return grafo["@graph"];
    });
    expect(nos).toContainEqual(
      expect.objectContaining({ "@type": "WebPage", url: `${SITE}/como-chegar` }),
    );
    const clinica = nos.find((n) => n["@id"] === `${SITE}/#clinica`);
    expect(clinica?.["@type"]).toEqual(
      expect.arrayContaining(["Dentist", "MedicalClinic", "MedicalBusiness"]),
    );
    expect(clinica?.["telephone"]).toBe("+5511976165117");
    expect(clinica?.["address"]).toMatchObject({
      streetAddress: "R. Rio Verde, 1029",
      postalCode: "02934-201",
    });
    // Nunca avaliação autorreferente.
    expect(JSON.stringify(nos)).not.toMatch(/aggregateRating|"review"/u);
  });

  test("sitemap: toda URL responde 200 com canonical igual a ela mesma", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    const locs = pegar(xml, /<loc>([^<]+)<\/loc>/gu);
    expect(locs).toContain(`${SITE}/como-chegar`);
    for (const loc of locs) {
      const caminho = loc.slice(SITE.length) || "/";
      const r = await request.get(caminho);
      expect(r.status(), caminho).toBe(200);
      const [canonical] = pegar(await r.text(), /<link rel="canonical" href="([^"]*)"/gu);
      expect((canonical ?? "").replace(/\/$/u, ""), caminho).toBe(loc.replace(/\/$/u, ""));
    }
  });

  test("landings pagas: canonical aponta para o tratamento orgânico, que está no sitemap", async ({
    request,
  }) => {
    const xml = readFileSync(join(process.cwd(), "public/sitemap.xml"), "utf8");
    const LANDINGS: Record<string, string> = {
      "/implante-dentario": "/tratamentos/implantes-dentarios",
      "/clareamento-dental": "/tratamentos/clareamento-dental",
      "/limpeza-dental": "/tratamentos/limpeza-profilaxia",
      "/ortodontia": "/tratamentos/ortodontia",
      "/odontopediatria": "/tratamentos/odontopediatria",
      "/protese-dentaria": "/tratamentos/proteses-dentarias",
      "/restauracao-dentaria": "/tratamentos/restauracoes",
      "/harmonizacao-facial": "/tratamentos/harmonizacao-orofacial",
    };
    for (const [landing, organico] of Object.entries(LANDINGS)) {
      const r = await request.get(landing);
      expect(r.status(), landing).toBe(200);
      const [canonical] = pegar(await r.text(), /<link rel="canonical" href="([^"]*)"/gu);
      expect(canonical, landing).toBe(`${SITE}${organico}`);
      expect(xml, landing).toContain(`<loc>${SITE}${organico}</loc>`);
    }
  });

  test("slug inexistente de /conteudo e /tratamentos devolve 404, e não um soft-404", async ({
    request,
  }) => {
    for (const rota of ["/conteudo/slug-que-nao-existe", "/tratamentos/slug-que-nao-existe"]) {
      expect((await request.get(rota)).status(), rota).toBe(404);
    }
  });

  test("llms.txt cita /como-chegar; llms-full.txt é noindex", async ({ request }) => {
    const llms = await (await request.get("/llms.txt")).text();
    expect(llms).toContain(`${SITE}/como-chegar`);

    const full = await request.get("/llms-full.txt");
    expect(full.status()).toBe(200);
    expect(full.headers()["x-robots-tag"]).toContain("noindex");
    const sitemap = await (await request.get("/sitemap.xml")).text();
    const urls = pegar(sitemap, /<loc>([^<]+)<\/loc>/gu);
    const secoes = pegar(await full.text(), /^URL: (\S+)/gmu);
    expect(urls).toContain(`${SITE}/como-chegar`);
    expect(new Set(secoes).size).toBe(secoes.length);
    expect(secoes.sort()).toEqual(urls.sort());
  });

  test("robots.txt tem grupos explícitos para os agentes de IA", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    for (const bot of ["OAI-SearchBot", "Perplexity-User", "Claude-User", "Applebot", "Bingbot"]) {
      expect(robots).toContain(`User-agent: ${bot}`);
    }
    expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });
});
