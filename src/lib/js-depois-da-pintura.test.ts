import { runInNewContext } from "node:vm";

import { describe, expect, it, vi } from "vitest";

import {
  carregadorDepoisDaPintura,
  comJsDepoisDaPintura,
  criarReescrita,
  reescreverHtml,
  TETO_DA_ESPERA_MS,
} from "./js-depois-da-pintura";

const PRELOADS = [
  "/assets/index-BEBVSA2w.js",
  "/assets/routes-DgAP_74F.js",
  "/assets/Header-C3gqFupY.js",
];
const ENTRADA = "/assets/index-BEBVSA2w.js";

/** O formato que o TanStack Start emite hoje (conferido no build de 04/12/2026). */
const HTML = [
  '<!DOCTYPE html><html lang="pt-BR"><head><meta charSet="utf-8"/>',
  ...PRELOADS.map((p) => `<link rel="modulepreload" href="${p}"/>`),
  '<link rel="stylesheet" href="/assets/styles-S2uCY3ES.css"/>',
  "</head><body><main><h1>Dentista na Freguesia do Ó — ação, coração</h1></main>",
  `<script type="module" async="" src="${ENTRADA}"></script>`,
  "<script>document.currentScript.remove();/*$tsr-stream-boundary*/</script></body></html>",
].join("");

describe("reescreverHtml", () => {
  it("tira os modulepreload e troca o script de entrada pelo carregador", () => {
    const saida = reescreverHtml(HTML);
    expect(saida).not.toContain('rel="modulepreload"');
    expect(saida).not.toContain('<script type="module"');
    expect(saida).toContain(carregadorDepoisDaPintura(ENTRADA, PRELOADS));
    // O resto fica intacto, na mesma ordem.
    expect(saida).toContain('<link rel="stylesheet" href="/assets/styles-S2uCY3ES.css"/>');
    expect(saida).toContain("ação, coração");
    expect(saida.indexOf("<h1>")).toBeLessThan(saida.indexOf("PerformanceObserver"));
    expect(saida).toContain("$tsr-stream-boundary");
  });

  it("dá o mesmo resultado com o HTML cortado em qualquer ponto", () => {
    const esperado = reescreverHtml(HTML);
    for (let corte = 1; corte < HTML.length; corte += 7) {
      const r = criarReescrita();
      const saida = r.pedaco(HTML.slice(0, corte)) + r.pedaco(HTML.slice(corte)) + r.fim();
      expect(saida).toBe(esperado);
    }
  });

  it("dá o mesmo resultado com pedaços de 1 caractere", () => {
    const r = criarReescrita();
    let saida = "";
    for (const ch of HTML) saida += r.pedaco(ch);
    expect(saida + r.fim()).toBe(reescreverHtml(HTML));
  });

  it("sem script de entrada, só tira os preloads e não inventa carregador", () => {
    const semEntrada = HTML.replace(/<script type="module"[^]*?<\/script>/u, "");
    const saida = reescreverHtml(semEntrada);
    expect(saida).not.toContain("modulepreload");
    expect(saida).not.toContain("PerformanceObserver");
  });

  it("o orçamento de bundle continua achando todo o JS no HTML reescrito", () => {
    // A MESMA expressão de e2e/publico/orcamento.spec.ts e scripts/medir-bundle.mjs.
    // Se o carregador mudar de formato e ela parar de achar os arquivos, o teto
    // de JS da home passaria a medir zero sem ninguém perceber.
    const achar = (html: string) =>
      new Set(
        [
          ...html.matchAll(
            /(?:modulepreload" href=|<script[^>]*src=|[[,]|s\.src=)"(\/assets\/[^"]+\.js)"/gu,
          ),
        ].map((m) => m[1]),
      );
    expect(achar(reescreverHtml(HTML))).toEqual(achar(HTML));
    expect(achar(HTML).size).toBe(PRELOADS.length);
  });

  it("não toca em preload de outra origem nem em script que não é de /assets", () => {
    const outro =
      '<link rel="modulepreload" href="https://cdn.exemplo.com/x.js"/><script type="module" async="" src="https://cdn.exemplo.com/y.js"></script>';
    expect(reescreverHtml(outro)).toBe(outro);
  });
});

describe("carregadorDepoisDaPintura", () => {
  type Elemento = { rel?: string; href?: string; type?: string; src?: string };
  function ambiente({ comObservador = true } = {}) {
    const anexados: Elemento[] = [];
    const ouvintes: Record<string, () => void> = {};
    let aoPintar: ((l: { getEntriesByName: (n: string) => unknown[] }) => void) | undefined;
    const w: Record<string, unknown> = {
      document: {
        createElement: (): Elemento => ({}),
        head: { appendChild: (el: Elemento) => anexados.push(el) },
      },
      addEventListener: (t: string, f: () => void) => {
        ouvintes[t] = f;
      },
      setTimeout,
    };
    if (comObservador) {
      w["PerformanceObserver"] = function (f: typeof aoPintar) {
        aoPintar = f;
        return { observe: () => undefined };
      };
    }
    const codigo = carregadorDepoisDaPintura(ENTRADA, PRELOADS).replace(
      /^<script>|<\/script>$/gu,
      "",
    );
    runInNewContext(codigo, w);
    return {
      anexados,
      pintar: () =>
        aoPintar?.({ getEntriesByName: (n) => (n === "first-contentful-paint" ? [{}] : []) }),
      outraEntrada: () => aoPintar?.({ getEntriesByName: () => [] }),
      tocar: (t: string) => ouvintes[t]?.(),
    };
  }

  it("na primeira pintura com conteúdo, recoloca os preloads e o script, uma vez só", () => {
    const a = ambiente();
    a.outraEntrada();
    expect(a.anexados).toHaveLength(0);
    a.pintar();
    a.pintar();
    a.tocar("pointerdown");
    expect(a.anexados.slice(0, -1)).toEqual(
      PRELOADS.map((href) => ({ rel: "modulepreload", href })),
    );
    expect(a.anexados.at(-1)).toEqual({ type: "module", src: ENTRADA });
    expect(a.anexados).toHaveLength(PRELOADS.length + 1);
  });

  it("toque ou tecla antes da pintura carregam na hora", () => {
    for (const t of ["pointerdown", "keydown", "touchstart"]) {
      const a = ambiente();
      a.tocar(t);
      expect(a.anexados.at(-1)).toEqual({ type: "module", src: ENTRADA });
    }
  });

  it(`sem a pintura (ou sem PerformanceObserver), carrega em ${TETO_DA_ESPERA_MS} ms`, () => {
    vi.useFakeTimers();
    try {
      const a = ambiente({ comObservador: false });
      vi.advanceTimersByTime(TETO_DA_ESPERA_MS - 1);
      expect(a.anexados).toHaveLength(0);
      vi.advanceTimersByTime(1);
      expect(a.anexados).toHaveLength(PRELOADS.length + 1);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("comJsDepoisDaPintura", () => {
  const html = (extra: Record<string, string> = {}) =>
    new Response(HTML, { headers: { "content-type": "text/html; charset=utf-8", ...extra } });

  it("reescreve a home e tira o content-length", async () => {
    const r = comJsDepoisDaPintura(
      new Request("https://www.jp.test/"),
      html({ "content-length": String(HTML.length) }),
    );
    expect(r.headers.has("content-length")).toBe(false);
    expect(r.headers.get("content-type")).toContain("text/html");
    expect(await r.text()).toBe(reescreverHtml(HTML));
  });

  it("HTML grande, com emoji e acento, em pedaços de bytes de tamanhos variados: sai idêntico", async () => {
    // Caracteres de 2, 3 e 4 bytes em UTF-8 (o emoji é um par UTF-16)
    // espalhados, e as tags no meio do texto. Pedaços de tamanho primo cortam
    // bytes no meio de um caractere e a retenção no meio de um par.
    const montar = (paragrafos: number, emojis: number) =>
      HTML.replace(
        "<main>",
        `<main>${Array.from(
          { length: paragrafos },
          (_, i) => `<p>Sorriso ${String(i)} 😀 ação — ✓ ${"x".repeat(i % 13)}</p>`,
        ).join("")}`,
      ).replace(
        '<link rel="stylesheet"',
        `<style>/*${"😀".repeat(emojis)}*/</style><link rel="stylesheet"`,
      );
    // Byte a byte num HTML de ~3 KB (sobre 60 KB a passada levava 3 s e
    // estourava o tempo no CI); os demais tamanhos passam pelos ~60 KB.
    const casos: [number, string][] = [
      [1, montar(60, 25)],
      ...[7, 97, 401, 997, 4093].map((t): [number, string] => [t, montar(1200, 500)]),
    ];
    for (const [tamanho, grande] of casos) {
      const bytes = new TextEncoder().encode(grande);
      const corpo = new ReadableStream<Uint8Array>({
        start(c) {
          for (let i = 0; i < bytes.length; i += tamanho) c.enqueue(bytes.slice(i, i + tamanho));
          c.close();
        },
      });
      const r = comJsDepoisDaPintura(
        new Request("https://www.jp.test/"),
        new Response(corpo, { headers: { "content-type": "text/html; charset=utf-8" } }),
      );
      const saida = await r.text();
      expect(saida, `pedaços de ${String(tamanho)} bytes`).toBe(reescreverHtml(grande));
      expect(saida).not.toContain(String.fromCharCode(0xfffd));
    }
  });

  it("não toca em outras rotas, em POST, em erro, em não-HTML nem em resposta comprimida", async () => {
    const casos: [Request, Response][] = [
      [new Request("https://www.jp.test/tratamentos/implantes-dentarios"), html()],
      [new Request("https://www.jp.test/", { method: "POST", body: "x" }), html()],
      [
        new Request("https://www.jp.test/"),
        new Response(HTML, { status: 404, headers: { "content-type": "text/html" } }),
      ],
      [
        new Request("https://www.jp.test/"),
        new Response(HTML, { headers: { "content-type": "application/json" } }),
      ],
      [new Request("https://www.jp.test/"), html({ "content-encoding": "br" })],
    ];
    for (const [req, res] of casos) expect(comJsDepoisDaPintura(req, res)).toBe(res);
  });
});
