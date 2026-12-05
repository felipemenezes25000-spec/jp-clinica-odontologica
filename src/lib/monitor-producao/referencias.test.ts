import { describe, expect, it } from "vitest";

import {
  REFERENCIAS_PERECIVEIS,
  avisosDeReferencias,
  referenciasVencidas,
  type ReferenciaPerecivel,
} from "./referencias";

const REF: ReferenciaPerecivel = {
  id: "x",
  trecho: "trecho",
  onde: "lugar",
  conferidoEm: "2026-12-04",
  revisarAte: "2027-02-01",
  fonteOficialUrl: null,
  conferir: "conferir tal coisa.",
  evidencia: "evidência qualquer.",
};

describe("referências perecíveis: vencimento vira aviso, não falha", () => {
  it("antes da data não há aviso", () => {
    expect(avisosDeReferencias("2027-01-31", [REF])).toEqual([]);
  });

  it("na data e depois dela há um aviso com o que conferir e onde", () => {
    for (const hoje of ["2027-02-01", "2027-06-10"]) {
      const avisos = avisosDeReferencias(hoje, [REF]);
      expect(avisos).toHaveLength(1);
      expect(avisos[0]).toContain("venceu em 2027-02-01");
      expect(avisos[0]).toContain("conferir tal coisa.");
      expect(avisos[0]).toContain("lugar");
    }
  });

  it("data mal formatada conta como vencida (não some em silêncio)", () => {
    expect(referenciasVencidas("2026-12-05", [{ ...REF, revisarAte: "01/02/2027" }])).toHaveLength(
      1,
    );
  });

  it("a evidência datada da conferência fica registrada nos dados reais", () => {
    const metro = REFERENCIAS_PERECIVEIS.find((r) => r.id === "metro-penteado");
    expect(metro?.evidencia).toContain("87,7%");
    expect(metro?.evidencia).toContain("fim de 2026");
  });

  it("os dados reais não vencem hoje (se vencerem, o monitor avisa; o CI não cai)", () => {
    expect(REFERENCIAS_PERECIVEIS.length).toBeGreaterThan(0);
    // Função pura: não lê o relógio, então este teste é estável para sempre.
    expect(referenciasVencidas("2026-12-05")).toEqual([]);
    expect(referenciasVencidas("2027-02-01")).toHaveLength(REFERENCIAS_PERECIVEIS.length);
  });
});
