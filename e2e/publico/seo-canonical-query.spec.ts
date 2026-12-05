import { expect, test } from "@playwright/test";

import { analisarPagina, conferirQueryDeCampanha } from "../../src/lib/monitor-producao/pagina";

/**
 * O HTML que o servidor entrega para quem chega por link de campanha (Perfil
 * da Empresa, anúncio) tem de manter canonical e og:url da URL LIMPA, sem
 * noindex. E o marcador de versão (X-JP-Build) precisa sair do build de
 * verdade. Roda só no desktop: o HTML do servidor é o mesmo nos dois projetos.
 */
const SITE = "https://www.jpclinicaodontologica.com.br";
const QUERIES = [
  "?utm_source=google&utm_medium=organic&utm_campaign=gbp",
  "?utm_source=google&utm_medium=organic&utm_campaign=gbp&gclid=teste",
  "?fbclid=teste",
];
const ROTAS: [string, string][] = [
  ["/", `${SITE}/`],
  ["/como-chegar", `${SITE}/como-chegar`],
  ["/tratamentos/implantes-dentarios", `${SITE}/tratamentos/implantes-dentarios`],
];

test.describe("canonical limpo com query de campanha", () => {
  test.skip(({ browserName, isMobile }) => isMobile || browserName !== "chromium");

  for (const [rota, limpa] of ROTAS) {
    for (const query of QUERIES) {
      test(`${rota}${query}: canonical, og:url e indexável`, async ({ request }) => {
        const r = await request.get(`${rota}${query}`);
        expect(r.status()).toBe(200);
        expect(r.headers()["x-robots-tag"] ?? "").not.toMatch(/noindex/u);
        const html = await r.text();
        expect(conferirQueryDeCampanha(html, { rotulo: rota, urlLimpa: limpa })).toEqual([]);
        // e a mesma página, limpa, passa nas regras do auditor
        const analise = analisarPagina(html, { caminho: rota, loc: limpa, noSitemap: true });
        expect(analise.problemas).toEqual([]);
      });
    }
  }

  test("X-JP-Build: SHA curto em hex, igual em páginas e em 404", async ({ request }) => {
    const a = await request.get("/");
    const b = await request.get("/nao-existe-xyz");
    expect(b.status()).toBe(404);
    const sha = a.headers()["x-jp-build"];
    expect(sha).toMatch(/^[0-9a-f]{7,12}$/u);
    expect(b.headers()["x-jp-build"]).toBe(sha);
  });
});
