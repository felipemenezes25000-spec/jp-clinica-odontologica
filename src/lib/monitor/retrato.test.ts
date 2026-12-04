import { describe, expect, it } from "vitest";

import {
  classificarRetrato,
  cobertura,
  compararRetratos,
  hashCampo,
  lacunasPersistentes,
  normalizarCorpo,
  type Retrato,
} from "./retrato";

const html = (titulo: string, h1: string, corpo = "Texto da página") =>
  `<html><head><title>${titulo}</title><meta name="description" content="desc"></head><body><h1>${h1}</h1><h2>a</h2><p>${corpo}</p></body></html>`;

const ok = (h = html("T", "H")) =>
  classificarRetrato({ url: "https://a.test/", status: 200, html: h });

describe("retrato de concorrente", () => {
  it("403 é lacuna, sem hash", () => {
    const r = classificarRetrato({ url: "https://a.test/", status: 403, html: "" });
    expect(r.estado).toBe("lacuna");
    expect(r).not.toHaveProperty("hashCorpo");
    expect(r.estado === "lacuna" && r.motivoLacuna).toBe("HTTP 403");
  });

  it("200 com corpo vazio, erro de rede e robots negado são lacuna", () => {
    expect(classificarRetrato({ url: "u", status: 200, html: "  " }).estado).toBe("lacuna");
    expect(classificarRetrato({ url: "u", status: null }).estado).toBe("lacuna");
    const r = classificarRetrato({ url: "u", status: null, lacuna: "robots.txt não permite" });
    expect(r.estado === "lacuna" && r.motivoLacuna).toBe("robots.txt não permite");
  });

  it("lacuna x ok não gera 'mudou' (nos dois sentidos)", () => {
    const lac = classificarRetrato({ url: "u", status: 403 });
    expect(compararRetratos(ok(), lac)).toEqual([]);
    expect(compararRetratos(lac, ok())).toEqual([]);
    expect(compararRetratos(null, ok())).toEqual([]);
  });

  it("ok x ok com h1 diferente muda exatamente o h1", () => {
    const m = compararRetratos(ok(html("T", "A")), ok(html("T", "B")));
    expect(m.map((x) => x.campo)).toEqual(["h1"]);
  });

  it("script com fechamento fora do padrão (</script foo>) não entra no corpo", () => {
    const comScript = (codigo: string) =>
      html("T", "H").replace("</body>", `<script>${codigo}</script\n foo></body>`);
    expect(compararRetratos(ok(comScript("var a = 1")), ok(comScript("var b = 2")))).toEqual([]);
  });

  it("ok x ok idênticos: nada muda", () => {
    expect(compararRetratos(ok(), ok())).toEqual([]);
  });

  it("o retrato serializado não contém o texto do título nem do corpo", () => {
    const r = ok(html("Título Secreto do Concorrente", "Chamada Única", "Corpo exclusivo"));
    const s = JSON.stringify(r);
    expect(s).not.toContain("Secreto");
    expect(s).not.toContain("Chamada");
    expect(s).not.toContain("exclusivo");
  });

  it("cobertura: 3 ok e 1 lacuna = 3/4", () => {
    const l = classificarRetrato({ url: "u", status: 403 });
    const c = cobertura({ a: ok(), b: ok(), c: ok(), d: l });
    expect(c).toEqual({ lidos: 3, total: 4, texto: "3/4" });
  });

  it("lacuna em N rodadas seguidas vira pendência manual", () => {
    const l = classificarRetrato({ url: "u", status: 403 });
    const hist: Record<string, Retrato>[] = [
      { s: l, o: ok() },
      { s: l, o: l },
      { s: l, o: ok() },
    ];
    expect(lacunasPersistentes(hist, 3)).toEqual(["s"]);
    expect(lacunasPersistentes(hist.slice(1), 3)).toEqual([]);
  });
});

describe("normalização e hash", () => {
  it("datas e contadores não mudam o hash do corpo", () => {
    expect(normalizarCorpo("Hoje 03/12/2026, 15 vagas")).toBe(
      normalizarCorpo("Hoje 04/12/2026, 9 vagas"),
    );
    const a = ok(html("T", "H", "Hoje 03/12/2026, 15 vagas"));
    const b = ok(html("T", "H", "Hoje 04/12/2026, 9 vagas"));
    expect(compararRetratos(a, b)).toEqual([]);
  });

  it("hashCampo é estável e tem 16 hex", () => {
    expect(hashCampo("  Olá   mundo ")).toBe(hashCampo("Olá mundo"));
    expect(hashCampo("x")).toMatch(/^[0-9a-f]{16}$/u);
    expect(hashCampo("x")).not.toBe(hashCampo("y"));
  });
});
