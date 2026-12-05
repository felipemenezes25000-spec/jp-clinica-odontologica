import { runInNewContext } from "node:vm";

import { afterEach, describe, expect, it, vi } from "vitest";

import { scriptDoGTM } from "./scripts";

type Link = {
  href?: string;
  id?: string;
  className?: string;
  target?: string;
};
type Alvo = { closest?: (seletor: string) => unknown } | undefined;
type Opcoes = boolean | { passive?: boolean; capture?: boolean } | undefined;

function ambiente(
  readyState: "loading" | "complete",
  { semOciosidade = false, pathname }: { semOciosidade?: boolean; pathname?: string } = {},
) {
  const ouvintes: Record<string, ((e?: { target: Alvo }) => void)[]> = {};
  const opcoes: Record<string, Opcoes> = {};
  const anexados: { src: string }[] = [];
  const ociosos: { f: () => void; timeout?: number | undefined }[] = [];
  const w: Record<string, unknown> & {
    dataLayer?: Record<string, unknown>[];
    google_tag_manager?: Record<string, unknown>;
  } = {
    addEventListener: (e: string, f: (ev?: { target: Alvo }) => void, o?: Opcoes) => {
      (ouvintes[e] ??= []).push(f);
      opcoes[e] = o;
    },
  };
  if (pathname !== undefined) w["location"] = { pathname };
  // Guarda o callback: a ociosidade só "chega" quando o teste manda.
  if (!semOciosidade) {
    w["requestIdleCallback"] = (f: () => void, o?: { timeout?: number }) =>
      ociosos.push({ f, timeout: o?.timeout });
  }
  const d = {
    readyState,
    createElement: () => ({ async: false, src: "" }),
    head: { appendChild: (el: { src: string }) => anexados.push(el) },
  };
  return {
    w,
    d,
    anexados,
    ociosos,
    opcoes,
    disparar: (e: string, alvo?: Alvo) => ouvintes[e]?.forEach((f) => f({ target: alvo })),
    dispararSemEvento: (e: string) => ouvintes[e]?.forEach((f) => f()),
    rodarOciosidade: () => ociosos.splice(0).forEach((o) => o.f()),
  };
}

const rodar = (codigo: string, a: ReturnType<typeof ambiente>) =>
  runInNewContext(codigo.replace("(window,document,", "(w,d,"), {
    w: a.w,
    d: a.d,
    setTimeout,
  });

/** Um alvo dentro de um <a href>: `closest('a[href]')` devolve o link. */
const dentroDe = (link: Link): Alvo => ({ closest: (s) => (s === "a[href]" ? link : null) });
const LINK = dentroDe({ href: "https://www.jp.test/" });
const FORA_DE_LINK: Alvo = { closest: () => null };
const WHATSAPP: Link = {
  href: "https://wa.me/5511976165117",
  id: "cta-whats",
  className: "botao botao-acento",
  target: "_blank",
};

const cliquesNoDataLayer = (a: ReturnType<typeof ambiente>) =>
  (a.w.dataLayer ?? []).filter((x) => x["event"] === "gtm.linkClick");

describe("GTM adiado", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it("grava gtm.start na hora; o load sozinho não pede o gtm.js, só 8 s depois e na ociosidade", () => {
    vi.useFakeTimers();
    vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
    const codigo = scriptDoGTM();
    expect(codigo).not.toBeNull();
    const a = ambiente("loading");
    rodar(codigo ?? "", a);
    expect(a.w.dataLayer?.[0]).toMatchObject({ event: "gtm.js" });
    a.disparar("load");
    a.rodarOciosidade();
    expect(a.anexados).toHaveLength(0);
    vi.advanceTimersByTime(7999);
    a.rodarOciosidade();
    expect(a.anexados).toHaveLength(0);
    vi.advanceTimersByTime(1);
    expect(a.anexados).toHaveLength(0);
    expect(a.ociosos[0]?.timeout).toBe(2000);
    a.rodarOciosidade();
    expect(a.anexados).toHaveLength(1);
    expect(a.anexados[0]?.src).toContain("GTM-ABC1234");
  });

  it("documento já carregado também espera os 8 s", () => {
    vi.useFakeTimers();
    vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
    const a = ambiente("complete");
    rodar(scriptDoGTM() ?? "", a);
    expect(a.anexados).toHaveLength(0);
    vi.advanceTimersByTime(8000);
    a.rodarOciosidade();
    expect(a.anexados).toHaveLength(1);
  });

  it("sem requestIdleCallback (Safari), cai num setTimeout e carrega do mesmo jeito", () => {
    vi.useFakeTimers();
    vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
    const a = ambiente("complete", { semOciosidade: true });
    rodar(scriptDoGTM() ?? "", a);
    vi.advanceTimersByTime(8000);
    expect(a.anexados).toHaveLength(0);
    vi.advanceTimersByTime(1);
    expect(a.anexados).toHaveLength(1);
  });

  it("os ouvintes de interação são passivos e na fase de captura", () => {
    vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
    const a = ambiente("loading");
    rodar(scriptDoGTM() ?? "", a);
    for (const e of ["pointerdown", "keydown", "touchstart", "scroll"]) {
      expect(a.opcoes[e]).toEqual({ passive: true, capture: true });
    }
    expect(a.opcoes["click"]).toBe(true);
  });

  it("toque em link (WhatsApp, telefone) carrega na hora, e só uma vez", () => {
    vi.useFakeTimers();
    vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
    const a = ambiente("loading");
    rodar(scriptDoGTM() ?? "", a);
    a.disparar("pointerdown", LINK);
    expect(a.anexados).toHaveLength(1);
    a.disparar("load");
    a.disparar("scroll");
    a.disparar("keydown", LINK);
    vi.advanceTimersByTime(10_000);
    a.rodarOciosidade();
    expect(a.anexados).toHaveLength(1);
  });

  it("rolar ou tocar fora de link agenda para a ociosidade, uma vez só", () => {
    vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
    const a = ambiente("loading");
    rodar(scriptDoGTM() ?? "", a);
    a.disparar("scroll", undefined);
    a.disparar("scroll", undefined);
    a.disparar("touchstart", FORA_DE_LINK);
    expect(a.anexados).toHaveLength(0);
    expect(a.ociosos).toHaveLength(1);
    a.rodarOciosidade();
    expect(a.anexados).toHaveLength(1);
  });

  it("clique em link antes de o GTM rodar vira o mesmo gtm.linkClick do gatilho nativo", () => {
    vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
    const a = ambiente("loading");
    rodar(scriptDoGTM() ?? "", a);
    a.disparar("click", dentroDe(WHATSAPP));
    const cliques = cliquesNoDataLayer(a);
    expect(cliques).toHaveLength(1);
    expect(cliques[0]).toEqual({
      event: "gtm.linkClick",
      "gtm.element": WHATSAPP,
      "gtm.elementClasses": "botao botao-acento",
      "gtm.elementId": "cta-whats",
      "gtm.elementTarget": "_blank",
      "gtm.elementUrl": "https://wa.me/5511976165117",
    });
    // Sem `gtm.triggers`: o gatilho do contêiner aceita vazio (^$).
    expect(cliques[0]).not.toHaveProperty("gtm.triggers");
    expect(a.anexados).toHaveLength(1);
  });

  it("link sem id, classe ou alvo manda texto vazio, não undefined", () => {
    vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
    const a = ambiente("loading");
    rodar(scriptDoGTM() ?? "", a);
    a.disparar("click", dentroDe({ href: "tel:+551139759902" }));
    expect(cliquesNoDataLayer(a)[0]).toMatchObject({
      "gtm.elementUrl": "tel:+551139759902",
      "gtm.elementId": "",
      "gtm.elementClasses": "",
      "gtm.elementTarget": "",
    });
  });

  it("depois que o GTM roda, o clique fica com o ouvinte nativo: nada de contagem dupla", () => {
    vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
    const a = ambiente("loading");
    rodar(scriptDoGTM() ?? "", a);
    a.w.google_tag_manager = { "GTM-ABC1234": {} };
    a.disparar("click", dentroDe(WHATSAPP));
    expect(cliquesNoDataLayer(a)).toHaveLength(0);
  });

  it("clique fora de link ou sem alvo não empurra nada nem lança erro", () => {
    vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
    const a = ambiente("loading");
    rodar(scriptDoGTM() ?? "", a);
    a.disparar("click", FORA_DE_LINK);
    expect(() => a.dispararSemEvento("click")).not.toThrow();
    expect(cliquesNoDataLayer(a)).toHaveLength(0);
  });

  it("evento sem alvo não lança erro", () => {
    vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
    const a = ambiente("loading");
    rodar(scriptDoGTM() ?? "", a);
    expect(() => a.dispararSemEvento("scroll")).not.toThrow();
  });

  it("sem ID não gera nada", () => {
    vi.stubEnv("VITE_GTM_ID", "");
    expect(scriptDoGTM()).toBeNull();
  });

  it("gtm.elementUrl sai SEM query: nem ?text= (tratamento) nem telefone entram no dataLayer", () => {
    vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
    const a = ambiente("loading");
    rodar(scriptDoGTM() ?? "", a);
    const texto = encodeURIComponent(
      "Olá! Vi a página sobre Implantes dentários no site da JP e gostaria de agendar uma avaliação.\n\nRef.: IMP-G-A01",
    );
    a.disparar(
      "click",
      dentroDe({ ...WHATSAPP, href: `https://wa.me/5511976165117?text=${texto}#topo` }),
    );
    const url = cliquesNoDataLayer(a)[0]?.["gtm.elementUrl"];
    expect(url).toBe("https://wa.me/5511976165117");
    const tudo = JSON.stringify(
      (a.w.dataLayer ?? []).map((x) => ({ ...x, "gtm.element": undefined })),
    );
    expect(tudo).not.toMatch(/implante|text=|avalia|IMP-G/iu);
    // O gatilho do contêiner (regex sobre a Click URL) continua casando.
    expect(String(url)).toMatch(/wa\.me|whatsapp/u);
  });

  it("o gatilho tel: continua casando com a URL sem query", () => {
    vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
    const a = ambiente("loading");
    rodar(scriptDoGTM() ?? "", a);
    a.disparar("click", dentroDe({ href: "tel:+551139759902" }));
    expect(String(cliquesNoDataLayer(a)[0]?.["gtm.elementUrl"])).toMatch(/^tel:/u);
  });
});

describe("GTM desligado nas rotas internas (/rh, /crc)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it.each(["/rh", "/rh/candidaturas", "/crc", "/crc/inbox/abc"])(
    "em %s o GTM não carrega, não grava gtm.start e não empurra gtm.linkClick",
    (pathname) => {
      vi.useFakeTimers();
      vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
      const a = ambiente("complete", { pathname });
      rodar(scriptDoGTM() ?? "", a);
      a.disparar("pointerdown", dentroDe(WHATSAPP));
      a.disparar("click", dentroDe({ ...WHATSAPP, href: "https://wa.me/5511999990000?text=oi" }));
      vi.advanceTimersByTime(20_000);
      a.rodarOciosidade();
      expect(a.anexados).toHaveLength(0);
      expect(a.w.dataLayer).toBeUndefined();
    },
  );

  it.each(["/rhum", "/crc-vitrine", "/", "/tratamentos/ortodontia", "/carreiras"])(
    "em %s (pública) o GTM segue funcionando e o clique vira gtm.linkClick",
    (pathname) => {
      vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
      const a = ambiente("loading", { pathname });
      rodar(scriptDoGTM() ?? "", a);
      a.disparar("click", dentroDe(WHATSAPP));
      expect(cliquesNoDataLayer(a)).toHaveLength(1);
      expect(a.anexados).toHaveLength(1);
    },
  );

  it("navegação SPA da página pública para /rh: o snippet para de anotar cliques", () => {
    vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
    const a = ambiente("loading", { pathname: "/" });
    rodar(scriptDoGTM() ?? "", a);
    (a.w["location"] as { pathname: string }).pathname = "/rh/candidaturas";
    a.disparar("click", dentroDe(WHATSAPP));
    expect(cliquesNoDataLayer(a)).toHaveLength(0);
  });
});
