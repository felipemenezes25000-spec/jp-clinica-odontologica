import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

/**
 * TODA PERGUNTA DO JSON-LD ESTÁ NA TELA.
 *
 * O Google só aceita marcação de FAQ que reflita o conteúdo visível da página.
 * Até 05/12/2026, `/tratamentos/clareamento-dental` e `/clareamento-dental`
 * publicavam no `FAQPage` as 5 perguntas aprovadas pela RT (jp.ts), mas a tela
 * mostrava outra lista, escrita à mão na landing: o dado estruturado mentia e o
 * texto aprovado ficava escondido. Os testes de unidade não viam, porque cada
 * lado estava certo sozinho.
 *
 * Confere no HTML do SERVIDOR (o que o robô recebe), em cada URL do sitemap e
 * nas duas landings pagas: o nome de cada `Question` e o texto de cada `Answer`
 * aparecem no texto da página. Resposta dentro de acordeão fechado conta, porque
 * está no HTML.
 */
const ROTAS = [
  ...[
    ...readFileSync(join(process.cwd(), "public", "sitemap.xml"), "utf8").matchAll(
      /<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/gu,
    ),
  ].map((m) => m[1] || "/"),
  "/clareamento-dental",
  "/implante-dentario",
];

const decodificar = (s: string) =>
  s
    .replace(/&#x27;|&#39;/gu, "'")
    .replace(/&quot;/gu, '"')
    .replace(/&lt;/gu, "<")
    .replace(/&gt;/gu, ">")
    .replace(/&nbsp;/gu, " ")
    .replace(/&amp;/gu, "&");
const normalizar = (s: string) => decodificar(s).replace(/\s+/gu, " ").trim();

type No = Record<string, unknown>;
function perguntasDoJsonLd(html: string): { nome: string; resposta: string }[] {
  const achadas: { nome: string; resposta: string }[] = [];
  const andar = (o: unknown): void => {
    if (Array.isArray(o)) {
      o.forEach(andar);
      return;
    }
    if (o === null || typeof o !== "object") return;
    const no = o as No;
    if (no["@type"] === "Question") {
      const resposta = (no["acceptedAnswer"] as No | undefined)?.["text"];
      achadas.push({
        nome: String(no["name"] ?? ""),
        resposta: typeof resposta === "string" ? resposta : "",
      });
    }
    Object.values(no).forEach(andar);
  };
  for (const m of html.matchAll(
    /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gu,
  )) {
    andar(JSON.parse(m[1] ?? "null"));
  }
  return achadas;
}

const textoDaPagina = (html: string) =>
  normalizar(
    html
      .replace(/<script\b[\s\S]*?<\/script>/giu, " ")
      .replace(/<style\b[\s\S]*?<\/style>/giu, " ")
      .replace(/<[^>]+>/gu, " "),
  );

test.describe("FAQ do JSON-LD visível na página", () => {
  test.skip(({ browserName, isMobile }) => isMobile || browserName !== "chromium");

  test("cada pergunta e resposta do FAQPage aparece no HTML do servidor", async ({ request }) => {
    let paginasComFaq = 0;
    const faltando: string[] = [];
    for (const rota of ROTAS) {
      const r = await request.get(rota);
      expect(r.status(), rota).toBe(200);
      const html = await r.text();
      const perguntas = perguntasDoJsonLd(html);
      if (perguntas.length === 0) continue;
      paginasComFaq += 1;
      const texto = textoDaPagina(html);
      for (const p of perguntas) {
        if (!texto.includes(normalizar(p.nome))) faltando.push(`${rota}: pergunta "${p.nome}"`);
        if (p.resposta && !texto.includes(normalizar(p.resposta)))
          faltando.push(`${rota}: resposta de "${p.nome}"`);
      }
    }
    // Piso: home, os 8 tratamentos e as 2 landings têm FAQ. Se cair, a marcação sumiu.
    expect(paginasComFaq).toBeGreaterThanOrEqual(11);
    expect(faltando).toEqual([]);
  });
});
