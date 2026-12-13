import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

import { expect, test } from "@playwright/test";

/**
 * ORÇAMENTO DE CARREGAMENTO — o que cada página pede antes de qualquer
 * interação, em KB gzip, contra o teto de scripts/orcamento-de-bundle.json.
 * Mesma conta de scripts/medir-bundle.mjs, que serve para medir produção.
 */
type Teto = { jsKbGz: number; cssKbGz: number; htmlKbGz: number };
const ORCAMENTO = JSON.parse(
  readFileSync(join(process.cwd(), "scripts/orcamento-de-bundle.json"), "utf8"),
) as Record<string, Teto | string>;

/**
 * Nomes de propriedade do corpo de um artigo (a minificação os preserva). Se um
 * import estático devolver o corpo ao JS de entrada, toda página paga ~14 KB gzip.
 */
const MARCAS_DO_CORPO = ["quandoProcurarAvaliacao", "perguntasRelacionadas"];

test.describe("orçamento de carregamento", () => {
  test.skip(({ isMobile }) => isMobile);

  for (const [rota, teto] of Object.entries(ORCAMENTO)) {
    if (typeof teto === "string") continue;
    test(`${rota} cabe no orçamento`, async ({ request }) => {
      const resposta = await request.get(rota);
      // 404/500 com HTML pequeno cabe em qualquer teto: só 200 vale como medição.
      expect(resposta.status(), `${rota} precisa responder 200`).toBe(200);
      const html = await resposta.text();
      const js = [
        ...new Set(
          [
            // Arquivos locais da página, incluindo os da raiz e a lista do carregador TanStack.
            ...html.matchAll(
              /(?:<link\b(?=[^>]*\srel="modulepreload")[^>]*\shref=|<script\b[^>]*\ssrc=|[[,]|s\.src=)"(\/(?!\/)[^"\s]+\.js(?:\?[^"\s]*)?)"/gu,
            ),
          ].map((m) => m[1] ?? ""),
        ),
      ];
      const css = [
        ...new Set(
          [
            ...html.matchAll(
              /<link\b(?=[^>]*\srel="stylesheet")[^>]*\shref="(\/(?!\/)[^"\s]+\.css(?:\?[^"\s]*)?)"/gu,
            ),
          ].map((m) => m[1] ?? ""),
        ),
      ];
      // Lista vazia = a regex parou de casar: 0 KB passaria em qualquer teto.
      expect(js.length, `${rota}: nenhum .js achado no HTML (medição zerada)`).toBeGreaterThan(0);
      expect(css.length, `${rota}: nenhum .css achado no HTML (medição zerada)`).toBeGreaterThan(0);
      const kb = async (lista: string[], javascript = false) => {
        let total = 0;
        for (const a of lista) {
          const arquivo = await request.get(a);
          expect(arquivo.status(), a).toBe(200);
          expect(arquivo.headers()["content-type"], a).toMatch(
            javascript ? /javascript/iu : /text\/css/iu,
          );
          const corpo = await arquivo.body();
          total += gzipSync(corpo).length;
          // O corpo dos artigos só pode estar no pacote de /conteudo/<slug>.
          if (!javascript || /^\/conteudo\/[^/]+$/u.test(rota)) continue;
          const texto = corpo.toString("utf8");
          for (const marca of MARCAS_DO_CORPO)
            expect(
              texto,
              `${rota}: ${a} não pode conter o corpo dos artigos (${marca})`,
            ).not.toContain(marca);
        }
        return Math.round(total / 1024);
      };
      const medido = {
        jsKbGz: await kb(js, true),
        cssKbGz: await kb(css),
        htmlKbGz: Math.round(gzipSync(html).length / 1024),
      };
      for (const k of ["jsKbGz", "cssKbGz", "htmlKbGz"] as const) {
        expect(medido[k], `${rota} ${k}`).toBeLessThanOrEqual(teto[k]);
      }
    });
  }
});
