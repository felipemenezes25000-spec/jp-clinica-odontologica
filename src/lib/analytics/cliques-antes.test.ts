/**
 * A fila de cliques anteriores à hidratação (SCRIPT_CLIQUES_ANTES).
 *
 * O script vai inline no `<head>`; aqui ele roda contra um `document` mínimo
 * que só guarda ouvintes. O que importa provar: anota o link clicado, ignora
 * clique fora de link e, ao ser parado, devolve a fila UMA vez e deixa de ouvir.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { NOME_FILA_DE_CLIQUES, NOME_TOQUE_NO_MENU_ANTES, SCRIPT_CLIQUES_ANTES } from "./scripts";

type Ouvinte = (e: { target: unknown }) => void;

function ambiente(pathname?: string) {
  const ouvintes = new Set<Ouvinte>();
  const documento = {
    addEventListener: (_tipo: string, f: Ouvinte) => ouvintes.add(f),
    removeEventListener: (_tipo: string, f: Ouvinte) => ouvintes.delete(f),
  };
  const janela: Record<string, unknown> = pathname === undefined ? {} : { location: { pathname } };
  vi.stubGlobal("document", documento);
  vi.stubGlobal("window", janela);
  // O script é texto: roda como rodaria no <head>.
  new Function(SCRIPT_CLIQUES_ANTES)();
  const clicar = (alvo: unknown) => {
    for (const f of ouvintes) f({ target: alvo });
  };
  const parar = janela[NOME_FILA_DE_CLIQUES] as () => unknown[];
  const toqueNoMenu = janela[NOME_TOQUE_NO_MENU_ANTES] as () => boolean;
  return { ouvintes, clicar, parar, toqueNoMenu };
}

/** Um "elemento" cujo `closest` acha (ou não) um link; botão de menu nunca. */
const dentroDe = (link: object | null) => ({
  closest: (seletor: string) => (seletor.startsWith("a[") ? link : null),
});

/** O botão "Menu" do cabeçalho: `closest` só reconhece o seletor do botão. */
const botaoDoMenu = () => ({
  closest: (seletor: string) => (seletor.includes("menu-mobile") ? {} : null),
});

describe("SCRIPT_CLIQUES_ANTES", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("anota o link clicado antes de o React montar", () => {
    const { clicar, parar } = ambiente();
    const whatsapp = { href: "https://wa.me/5511976165117" };
    clicar(dentroDe(whatsapp));
    expect(parar()).toEqual([whatsapp]);
  });

  it("ignora clique fora de link", () => {
    const { clicar, parar } = ambiente();
    clicar(dentroDe(null));
    clicar({});
    expect(parar()).toEqual([]);
  });

  it("parar desliga a escuta e não devolve a mesma fila duas vezes", () => {
    const { ouvintes, clicar, parar } = ambiente();
    clicar(dentroDe({ href: "tel:+551139759902" }));
    expect(parar()).toHaveLength(1);
    expect(ouvintes.size).toBe(0);
    clicar(dentroDe({ href: "https://wa.me/1" }));
    expect(parar()).toEqual([]);
  });

  it("toque no botão do menu não entra na fila de links (não vira evento de contato)", () => {
    const { clicar, parar } = ambiente();
    clicar(botaoDoMenu());
    expect(parar()).toEqual([]);
  });

  it("expõe o toque no menu à parte, uma única vez", () => {
    const { clicar, toqueNoMenu } = ambiente();
    expect(toqueNoMenu()).toBe(false);
    clicar(botaoDoMenu());
    expect(toqueNoMenu()).toBe(true);
    // Consumido: o Header não reabre o menu uma segunda vez.
    expect(toqueNoMenu()).toBe(false);
  });

  it("dois toques no menu antes de hidratar se anulam (abriu e fechou)", () => {
    const { clicar, toqueNoMenu } = ambiente();
    clicar(botaoDoMenu());
    clicar(botaoDoMenu());
    expect(toqueNoMenu()).toBe(false);
  });

  it("link e toque no menu convivem: a fila só tem o link", () => {
    const { clicar, parar, toqueNoMenu } = ambiente();
    const tel = { href: "tel:+551139759902" };
    clicar(dentroDe(tel));
    clicar(botaoDoMenu());
    expect(parar()).toEqual([tel]);
    expect(toqueNoMenu()).toBe(true);
  });
});

describe("SCRIPT_CLIQUES_ANTES nas rotas internas", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(["/rh", "/rh/candidaturas", "/crc", "/crc/inbox"])(
    "em %s nem escuta cliques nem expõe a fila",
    (pathname) => {
      const { ouvintes } = ambiente(pathname);
      expect(ouvintes.size).toBe(0);
      expect(
        (globalThis as unknown as { window: Record<string, unknown> }).window[NOME_FILA_DE_CLIQUES],
      ).toBeUndefined();
    },
  );

  it.each(["/rhum", "/crc-vitrine", "/", "/carreiras"])(
    "em %s (pública) segue escutando",
    (pathname) => {
      const { ouvintes, clicar, parar } = ambiente(pathname);
      expect(ouvintes.size).toBe(1);
      clicar(dentroDe({ href: "https://wa.me/5511976165117" }));
      expect(parar()).toHaveLength(1);
    },
  );
});
