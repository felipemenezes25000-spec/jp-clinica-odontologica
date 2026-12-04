/**
 * O PIXEL DA META — a decisão de carregar, provada sem navegador.
 *
 * O Pixel manda a URL inteira (`dl`) e o referrer a cada evento; numa página
 * que revela saúde isso é inferência de saúde entregue a um terceiro de
 * publicidade. Estes testes fixam: (1) a decisão pura; (2) que o script inline
 * toma a MESMA decisão, rodando-o de verdade num contexto isolado; (3) que o
 * `autoConfig` sai antes do `init`.
 */
import { runInNewContext } from "node:vm";

import { afterEach, describe, expect, it, vi } from "vitest";

import { ROTAS_PAGAS } from "./rotas";
import { decidirCargaDoPixel, scriptDoPixel } from "./scripts";

type Chamada = unknown[];

function executar(codigo: string, pathname: string, search = "", consentimento?: string) {
  const inseridos: string[] = [];
  const sandbox: Record<string, unknown> = {
    location: { pathname, search },
    localStorage: {
      getItem: (k: string) => (k === "jp:consentimento" ? (consentimento ?? null) : null),
    },
    document: {
      createElement: () => ({ async: false, src: "" }),
      getElementsByTagName: () => [
        {
          parentNode: {
            insertBefore: (el: { src: string }) => inseridos.push(el.src),
          },
        },
      ],
    },
  };
  sandbox["window"] = sandbox;
  runInNewContext(codigo, sandbox);
  const fbq = sandbox["fbq"] as { queue: { [i: number]: unknown }[] } | undefined;
  const fila: Chamada[] = fbq ? fbq.queue.map((a) => Array.from(a as ArrayLike<unknown>)) : [];
  return { inseridos, fila };
}

const URLS: [string, string][] = [
  ["/", ""],
  ["/", "?utm_source=google&utm_medium=cpc"],
  ["/sobre", ""],
  ["/contato", ""],
  ["/conteudo", ""],
  ["/conteudo/gengiva-sangrando", ""],
  ["/conteudo/dor-na-mandibula-dtm/", ""],
  ["/tratamentos/implantes-dentarios", ""],
  ["/tratamentos/qualquer-coisa-que-nao-existe", ""],
  ["/urgencia-odontologica", ""],
  ["/tratamentos", ""],
  ["/implante-dentario", "?gclid=abc"],
  ["/harmonizacao-facial/", ""],
  ["/ortodontia", ""],
  ["/", "?utm_term=implante%20dentario"],
  ["/sobre", "?x=1&utm_term=gengiva"],
  ["/conteudos-outros", ""],
];

describe("decisão de carregar o Pixel", () => {
  it("fica de fora de /conteudo, /tratamentos e das oito URLs de anúncio", () => {
    for (const rota of Object.keys(ROTAS_PAGAS)) {
      expect(decidirCargaDoPixel(rota)).toEqual({ carregar: false, motivo: "pagina_sensivel" });
    }
    expect(decidirCargaDoPixel("/conteudo/gengiva-sangrando").carregar).toBe(false);
    expect(decidirCargaDoPixel("/conteudo").carregar).toBe(false);
    expect(decidirCargaDoPixel("/tratamentos/implantes-dentarios").carregar).toBe(false);
    // 404 dentro do prefixo também não pode vazar o que foi digitado.
    expect(decidirCargaDoPixel("/tratamentos/xyz").carregar).toBe(false);
    // A URL de urgência revela interesse de saúde como as de tratamento (04/12/2026).
    expect(decidirCargaDoPixel("/urgencia-odontologica").carregar).toBe(false);
    expect(decidirCargaDoPixel("/tratamentos").carregar).toBe(false);
  });

  it("fica de fora de qualquer URL com utm_term, mesmo na home", () => {
    expect(decidirCargaDoPixel("/", "?utm_term=implante")).toEqual({
      carregar: false,
      motivo: "utm_term",
    });
    expect(decidirCargaDoPixel("/", "?a=1&utm_term=x").carregar).toBe(false);
  });

  it("carrega em páginas neutras", () => {
    expect(decidirCargaDoPixel("/").carregar).toBe(true);
    expect(decidirCargaDoPixel("/", "?utm_source=google").carregar).toBe(true);
    expect(decidirCargaDoPixel("/sobre").carregar).toBe(true);
    // prefixo parecido não é prefixo
    expect(decidirCargaDoPixel("/conteudos-outros").carregar).toBe(true);
  });
});

describe("script inline do Pixel", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("sem ID configurado não existe script", () => {
    vi.stubEnv("VITE_META_PIXEL_ID", "");
    expect(scriptDoPixel()).toBeNull();
  });

  it("toma a mesma decisão da função pura em cada URL", () => {
    vi.stubEnv("VITE_META_PIXEL_ID", "1234567890123");
    const codigo = scriptDoPixel() ?? "";
    for (const [pathname, search] of URLS) {
      const { inseridos } = executar(codigo, pathname, search);
      expect(inseridos.length > 0, `${pathname}${search}`).toBe(
        decidirCargaDoPixel(pathname, search).carregar,
      );
    }
  });

  it("em página sensível não baixa o fbevents nem cria o fbq", () => {
    vi.stubEnv("VITE_META_PIXEL_ID", "1234567890123");
    const r = executar(scriptDoPixel() ?? "", "/conteudo/gengiva-sangrando");
    expect(r.inseridos).toEqual([]);
    expect(r.fila).toEqual([]);
  });

  it("ordem: consent revoke, autoConfig desligado, init, PageView", () => {
    vi.stubEnv("VITE_META_PIXEL_ID", "1234567890123");
    const { fila, inseridos } = executar(scriptDoPixel() ?? "", "/");
    expect(inseridos).toHaveLength(1);
    expect(fila).toEqual([
      ["consent", "revoke"],
      ["set", "autoConfig", false, "1234567890123"],
      ["init", "1234567890123"],
      ["track", "PageView"],
    ]);
  });

  it("com consentimento aceito não revoga, mas mantém autoConfig desligado antes do init", () => {
    vi.stubEnv("VITE_META_PIXEL_ID", "1234567890123");
    const { fila } = executar(scriptDoPixel() ?? "", "/", "", "aceito");
    expect(fila[0]).toEqual(["set", "autoConfig", false, "1234567890123"]);
    expect(fila[1]).toEqual(["init", "1234567890123"]);
    expect(fila.some((c) => c[0] === "consent")).toBe(false);
  });

  it("não emite ViewContent", () => {
    vi.stubEnv("VITE_META_PIXEL_ID", "1234567890123");
    expect(scriptDoPixel()).not.toContain("ViewContent");
  });
});
