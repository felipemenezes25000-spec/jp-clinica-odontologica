import { describe, expect, it } from "vitest";

import { jsonLdSeguro } from "./jsonLd";

describe("jsonLdSeguro", () => {
  it("não deixa </script> fechar o bloco, e o valor volta idêntico no parse", () => {
    const hostil = { name: "x</script><script>alert(1)</script>", a: "A & B <b>" };
    const saida = jsonLdSeguro(hostil);
    expect(saida).not.toMatch(/[<>&]/u);
    expect(saida.toLowerCase()).not.toContain("</script");
    expect(JSON.parse(saida)).toEqual(hostil);
  });

  it("escapa U+2028 e U+2029", () => {
    const saida = jsonLdSeguro({ t: "a\u2028b\u2029c" });
    expect(saida).not.toMatch(/[\u2028\u2029]/u);
    expect(JSON.parse(saida)).toEqual({ t: "a\u2028b\u2029c" });
  });

  it("mantém acentos e a estrutura de um JSON comum", () => {
    expect(jsonLdSeguro({ n: "Clínica", l: [1, 2] })).toBe('{"n":"Clínica","l":[1,2]}');
  });

  it("recusa valor que não serializa", () => {
    expect(() => jsonLdSeguro(undefined)).toThrow(TypeError);
  });
});
