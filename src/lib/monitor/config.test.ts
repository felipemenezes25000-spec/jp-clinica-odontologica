import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { pendentes, validarConfig, type ConfigMonitor } from "./config";

const cfg = JSON.parse(
  readFileSync(join(process.cwd(), "scripts/monitor-concorrentes.json"), "utf8"),
) as ConfigMonitor;

describe("scripts/monitor-concorrentes.json", () => {
  it("URLs não nulas são https e sem duplicata", () => {
    expect(validarConfig(cfg)).toEqual([]);
    for (const c of cfg.concorrentes) {
      if (c.url !== null) expect(c.url.startsWith("https://")).toBe(true);
    }
  });

  it("os sem URL aparecem como pendentes (não são ignorados em silêncio)", () => {
    expect(pendentes(cfg)).toEqual([
      "OIT Odontologia",
      "Ridere",
      "Sensitive Odonto",
      "Odontomais",
      "C&P Odontologia",
    ]);
  });

  it("todo concorrente tem apelido explícito e nenhum é palavra genérica", () => {
    for (const c of cfg.concorrentes) {
      expect(c.apelidos?.length ?? 0).toBeGreaterThan(0);
      for (const a of c.apelidos ?? [])
        expect(["clínica", "oral", "odonto"]).not.toContain(a.toLowerCase());
    }
  });

  it("o homônimo JP Odonto está declarado, com domínios", () => {
    const h = cfg.homonimos?.find((x) => x.nome === "JP Odonto");
    expect(h?.dominios).toContain("jpodonto.com.br");
    expect(h?.cnpj).toBe("33.241.158/0001-02");
  });

  it("detecta URL http e duplicada", () => {
    const ruim: ConfigMonitor = {
      concorrentes: [
        { nome: "a", url: "http://x.test/p" },
        { nome: "b", url: "https://y.test/p" },
        { nome: "c", url: "https://y.test/p" },
      ],
    };
    expect(validarConfig(ruim)).toHaveLength(2);
  });
});
