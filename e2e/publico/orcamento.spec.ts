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
            // `[`, `,` e `s.src=`: a lista do carregador da home, que pede o JS
            // depois da primeira pintura (src/lib/js-depois-da-pintura.ts).
            ...html.matchAll(
              /(?:modulepreload" href=|<script[^>]*src=|[[,]|s\.src=)"(\/assets\/[^"]+\.js)"/gu,
            ),
          ].map((m) => m[1] ?? ""),
        ),
      ];
      const css = [
        ...new Set(
          [...html.matchAll(/<link rel="stylesheet" href="(\/assets\/[^"]+\.css)"/gu)].map(
            (m) => m[1] ?? "",
          ),
        ),
      ];
      const kb = async (lista: string[]) => {
        let total = 0;
        for (const a of lista) total += gzipSync(await (await request.get(a)).body()).length;
        return Math.round(total / 1024);
      };
      const medido = {
        jsKbGz: await kb(js),
        cssKbGz: await kb(css),
        htmlKbGz: Math.round(gzipSync(html).length / 1024),
      };
      for (const k of ["jsKbGz", "cssKbGz", "htmlKbGz"] as const) {
        expect(medido[k], `${rota} ${k}`).toBeLessThanOrEqual(teto[k]);
      }
    });
  }
});
