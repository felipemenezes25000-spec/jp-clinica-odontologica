import { runInNewContext } from "node:vm";

import { afterEach, describe, expect, it, vi } from "vitest";

import { scriptDoGTM } from "./scripts";

function ambiente(readyState: "loading" | "complete") {
  const ouvintes: Record<string, (() => void)[]> = {};
  const anexados: { src: string }[] = [];
  const w = {
    dataLayer: undefined as unknown[] | undefined,
    __jpGtm: undefined as number | undefined,
    addEventListener: (e: string, f: () => void) => (ouvintes[e] ??= []).push(f),
    requestIdleCallback: (f: () => void) => f(),
  };
  const d = {
    readyState,
    createElement: () => ({ async: false, src: "" }),
    head: { appendChild: (el: { src: string }) => anexados.push(el) },
  };
  return { w, d, ouvintes, anexados, disparar: (e: string) => ouvintes[e]?.forEach((f) => f()) };
}

const rodar = (codigo: string, a: ReturnType<typeof ambiente>) =>
  runInNewContext(codigo.replace("(window,document,", "(w,d,"), { w: a.w, d: a.d, setTimeout });

describe("GTM adiado", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("grava gtm.start na hora e só pede o gtm.js depois do load", () => {
    vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
    const codigo = scriptDoGTM();
    expect(codigo).not.toBeNull();
    const a = ambiente("loading");
    rodar(codigo ?? "", a);
    expect(a.w.dataLayer?.[0]).toMatchObject({ event: "gtm.js" });
    expect(a.anexados).toHaveLength(0);
    a.disparar("load");
    expect(a.anexados).toHaveLength(1);
    expect(a.anexados[0]?.src).toContain("GTM-ABC1234");
  });

  it("a primeira interação carrega na hora, e só uma vez", () => {
    vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
    const a = ambiente("loading");
    rodar(scriptDoGTM() ?? "", a);
    a.disparar("pointerdown");
    a.disparar("load");
    a.disparar("scroll");
    expect(a.anexados).toHaveLength(1);
  });

  it("sem ID não gera nada", () => {
    vi.stubEnv("VITE_GTM_ID", "");
    expect(scriptDoGTM()).toBeNull();
  });
});
