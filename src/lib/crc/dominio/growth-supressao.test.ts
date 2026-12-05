import { describe, expect, it } from "vitest";

import {
  LIMITE_DE_SUPRESSAO,
  suprimirCelulas,
  suprimirContagem,
  TEXTO_SUPRIMIDO,
} from "./growth-supressao";

describe("supressão de células pequenas", () => {
  it("o limite é 5: a célula 4 é suprimida e a 5 aparece", () => {
    expect(LIMITE_DE_SUPRESSAO).toBe(5);
    expect(suprimirContagem(4)).toEqual({ valor: null, exibicao: TEXTO_SUPRIMIDO });
    expect(suprimirContagem(5)).toEqual({ valor: 5, exibicao: "5" });
    expect(suprimirContagem(1).valor).toBeNull();
  });

  it("zero continua sendo zero: não há ninguém a proteger", () => {
    expect(suprimirContagem(0)).toEqual({ valor: 0, exibicao: "0" });
  });

  it("valor inválido vira zero, nunca NaN nem negativo", () => {
    expect(suprimirContagem(Number.NaN).exibicao).toBe("0");
    expect(suprimirContagem(-3).exibicao).toBe("0");
  });

  it("o número suprimido nunca está no objeto de saída", () => {
    const r = suprimirCelulas([
      { chave: "a", valor: 4 },
      { chave: "b", valor: 30 },
      { chave: "c", valor: 12 },
    ]);
    const a = r.celulas.find((c) => c.chave === "a");
    expect(a?.valor).toBeNull();
    expect(a?.exibicao).toBe("menos de 5");
    expect(JSON.stringify(r)).not.toMatch(/"valor":4\b/u);
  });

  it("supressão complementar: com uma célula oculta e o total à mostra, a menor visível também some", () => {
    const r = suprimirCelulas([
      { chave: "a", valor: 3 },
      { chave: "b", valor: 30 },
      { chave: "c", valor: 12 },
    ]);
    const motivos = Object.fromEntries(r.celulas.map((c) => [c.chave, c.motivo]));
    expect(motivos).toEqual({ a: "menos_de_5", b: null, c: "complementar" });
    // Com duas ocultas, 3 + 12 não se separam por subtração.
    expect(r.total).toBe(45);
  });

  it("se não há outra célula para ocultar, é o total que some", () => {
    const r = suprimirCelulas([
      { chave: "a", valor: 2 },
      { chave: "b", valor: 0 },
    ]);
    expect(r.total).toBeNull();
    expect(r.totalSuprimido).toBe(true);
  });

  it("duas células pequenas já bastam: não há complementar", () => {
    const r = suprimirCelulas([
      { chave: "a", valor: 2 },
      { chave: "b", valor: 3 },
      { chave: "c", valor: 40 },
    ]);
    expect(r.celulas.filter((c) => c.motivo === "complementar")).toHaveLength(0);
    expect(r.total).toBe(45);
  });

  it("sem células pequenas, nada é oculto e o total aparece", () => {
    const r = suprimirCelulas([
      { chave: "a", valor: 5 },
      { chave: "b", valor: 9 },
    ]);
    expect(r.celulas.every((c) => !c.suprimida)).toBe(true);
    expect(r.total).toBe(14);
    expect(r.totalSuprimido).toBe(false);
  });

  it("um total pequeno também é ocultado", () => {
    const vazio = suprimirCelulas([
      { chave: "a", valor: 0 },
      { chave: "b", valor: 0 },
    ]);
    expect(vazio.total).toBe(0);

    // 2 + 2: cada célula é pequena e o total (4) também.
    const pequeno = suprimirCelulas([
      { chave: "a", valor: 2 },
      { chave: "b", valor: 2 },
    ]);
    expect(pequeno.total).toBeNull();
    expect(pequeno.totalSuprimido).toBe(true);
  });

  it("sem mostrar total, a regra complementar não é necessária", () => {
    const r = suprimirCelulas(
      [
        { chave: "a", valor: 3 },
        { chave: "b", valor: 30 },
      ],
      false,
    );
    expect(r.total).toBeNull();
    expect(r.celulas.find((c) => c.chave === "b")?.valor).toBe(30);
  });

  it("é determinística: empate entre células visíveis desempata pelo nome", () => {
    const entrada = [
      { chave: "z", valor: 7 },
      { chave: "a", valor: 7 },
      { chave: "x", valor: 2 },
    ];
    const um = suprimirCelulas(entrada);
    const dois = suprimirCelulas([...entrada].reverse());
    const suprimidas = (r: typeof um) =>
      r.celulas
        .filter((c) => c.suprimida)
        .map((c) => c.chave)
        .sort();
    expect(suprimidas(um)).toEqual(suprimidas(dois));
    expect(suprimidas(um)).toEqual(["a", "x"]);
  });
});
