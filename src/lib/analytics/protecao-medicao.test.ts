import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { protegerMedicao } from "./scripts";

function medir(pathname: string, search = "", escolha = "aceito", referrer = "", hash = "") {
  const ambiente = {
    window: { location: { pathname, search, hash }, addEventListener() {}, iniciou: false },
    document: { referrer },
    URL,
    localStorage: { getItem: () => escolha },
  };
  runInNewContext(protegerMedicao("window.iniciou=true;")[0]!.children, ambiente);
  return ambiente.window.iniciou;
}

describe("proteção antes da carga de tags externas", () => {
  it("exige página institucional, endereço limpo e aceite", () => {
    expect(medir("/sobre")).toBe(true);
    expect(medir("/", "", "recusado")).toBe(false);
    expect(medir("/", "", "")).toBe(false);
    expect(medir("/tratamentos/ortodontia")).toBe(false);
    expect(medir("/crc")).toBe(false);
    expect(medir("/", "?utm_campaign=ortodontia")).toBe(false);
    expect(medir("/", "", "aceito", "https://example.org/consulta")).toBe(false);
    expect(medir("/", "", "aceito", "", "#tratamentos")).toBe(false);
    expect(protegerMedicao(null)).toEqual([]);
  });
});
