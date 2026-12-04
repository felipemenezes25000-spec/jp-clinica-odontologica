import { describe, expect, it } from "vitest";

import { TRATAMENTOS } from "@/lib/jp";

import { FAQ_EM_REVISAO, TRATAMENTOS_EM_REVISAO } from "./tratamentos-em-revisao";
import { URGENCIA_TEXTO } from "./urgencia";

/**
 * Os rascunhos clínicos fora dos artigos (04/12/2026). Os que ainda esperam a
 * RT não vão ao ar (o teste de artigos trava o import do arquivo pelo site).
 * Aqui: cada tratamento existe, e nenhum texto traz preço, promessa ou
 * superlativo (CFO 196/2019). O texto da urgência, já publicado, segue na
 * mesma varredura.
 */
const RISCO =
  /R\$\s?\d|\b(o|a) melhor\b|\bmelhores\b|garantid|\bgarantia\b|sem dor|indolor|perfeit|gratuit|grátis|definitiv|100\s?%|resultado imediato/iu;

const textos = [
  ...TRATAMENTOS_EM_REVISAO.flatMap((t) => [
    t.respostaDireta,
    t.quantoCusta,
    ...t.perguntas.flatMap((p) => [p.q, p.a]),
  ]),
  ...FAQ_EM_REVISAO.flatMap((f) => [f.q, f.a]),
  URGENCIA_TEXTO.respostaDireta,
  URGENCIA_TEXTO.sinaisDeAlarme,
  ...URGENCIA_TEXTO.secoes.flatMap((s) => [s.titulo, s.texto]),
];

describe("rascunhos de tratamentos, FAQ e urgência", () => {
  it("um rascunho por tratamento com página, e nenhum slug inventado", () => {
    expect(TRATAMENTOS_EM_REVISAO.map((t) => t.slug).sort()).toEqual(
      TRATAMENTOS.map((t) => t.slug).sort(),
    );
  });

  it("toda referência é https e tem fonte", () => {
    const refs = [
      ...TRATAMENTOS_EM_REVISAO.flatMap((t) => t.referencias),
      ...URGENCIA_TEXTO.referencias,
    ];
    for (const r of refs) {
      expect(r.url.startsWith("https://"), r.url).toBe(true);
      expect(r.fonte.length).toBeGreaterThan(0);
    }
  });

  it("sem preço, promessa ou superlativo", () => {
    expect(textos.filter((t) => RISCO.test(t))).toEqual([]);
  });
});
