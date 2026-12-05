import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  avisosConfig,
  pendentes,
  urlDoConcorrente,
  validarConfig,
  type ConfigMonitor,
} from "./config";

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
      "Clínica Passioli",
      "OIT Odontologia",
      "Ridere",
      "Sensitive Odonto",
      "Odontomais",
      "C&P Odontologia",
      "Gisela Borin",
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
    const erros = validarConfig(ruim);
    expect(erros.some((e) => e.startsWith("a: a URL precisa ser https"))).toBe(true);
    expect(erros.some((e) => e.includes("URL duplicada"))).toBe(true);
  });

  it("toda URL do catálogo tem tipo de fonte, fonte e data; a Passioli não tem URL", () => {
    for (const c of cfg.concorrentes) {
      expect(c.data_da_verificacao).toMatch(/^\d{4}-\d{2}-\d{2}$/u);
      if (urlDoConcorrente(c) !== null) {
        expect(c.tipo_fonte).toBe("site_oficial");
        expect(c.fonte?.length ?? 0).toBeGreaterThan(10);
        expect(c.endereco ?? "").not.toBe("");
      } else {
        expect(c.tipo_fonte).toBe("nenhuma");
      }
    }
    const passioli = cfg.concorrentes.find((c) => c.nome === "Clínica Passioli");
    expect(passioli?.url).toBeNull();
    expect(passioli?.observacao).toContain("não resolve");
    expect(cfg.concorrentes.some((c) => c.nome === "Gisela Borin")).toBe(true);
  });

  it("marcas de rede usam a URL da unidade e informam a unidade", () => {
    for (const c of cfg.concorrentes.filter((x) => x.rede === true)) {
      expect(new URL(c.url ?? "").pathname.length).toBeGreaterThan(1);
      expect(c.unidade).toBeTruthy();
    }
  });

  it("exige fonte e data quando há URL", () => {
    const erros = validarConfig({ concorrentes: [{ nome: "a", url: "https://a.test/p" }] });
    expect(erros.some((e) => e.includes("tipo_fonte"))).toBe(true);
    expect(erros.some((e) => e.includes("sem fonte"))).toBe(true);
    expect(erros.some((e) => e.includes("data_da_verificacao"))).toBe(true);
  });

  it("rejeita apelido genérico, nome duplicado e URL de rede sem unidade", () => {
    const base = {
      tipo_fonte: "site_oficial" as const,
      fonte: "site oficial da marca",
      data_da_verificacao: "2026-12-04",
    };
    const erros = validarConfig({
      concorrentes: [
        { nome: "A", url: "https://a.test/", rede: true, apelidos: ["Clínica"], ...base },
        { nome: "a", url: "https://b.test/x", apelidos: ["B"], ...base },
      ],
    });
    expect(erros.some((e) => e.includes("apelido genérico"))).toBe(true);
    expect(erros.some((e) => e.includes("nome duplicado"))).toBe(true);
    expect(erros.some((e) => e.includes("não da rede"))).toBe(true);
    expect(erros.some((e) => e.includes("informar a unidade"))).toBe(true);
  });

  it("avisa URL sem endereço e ficha de diretório", () => {
    const avisos = avisosConfig({
      concorrentes: [
        { nome: "a", url: "https://a.test/p", tipo_fonte: "ficha_diretorio" },
        { nome: "b", url: null },
      ],
    });
    expect(avisos).toHaveLength(2);
  });
});
