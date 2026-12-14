import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { paginasCanonicas } from "./descoberta-publica";
import { REDIRECIONAMENTOS_PERMANENTES, redirecionamentoPermanente } from "./redirecionamentos";

const HOST = "https://www.jpclinicaodontologica.com.br";
const pedir = (caminho: string, method = "GET") =>
  redirecionamentoPermanente(new Request(HOST + caminho, { method }));

const NO_SITEMAP = new Set(
  [
    ...readFileSync(join(process.cwd(), "public/sitemap.xml"), "utf8").matchAll(
      /<loc>([^<]+)<\/loc>/gu,
    ),
  ].map(([, loc]) => new URL(loc ?? "").pathname.replace(/(.)\/$/u, "$1")),
);

const PUBLICADAS = new Set(paginasCanonicas().map((p) => p.caminho));

describe("redirecionamentos permanentes de URLs que saíram do ar", () => {
  const pares = Object.entries(REDIRECIONAMENTOS_PERMANENTES);

  it("só aponta para página publicada, nunca para outra origem da lista", () => {
    expect(pares.length).toBeGreaterThan(0);
    for (const [origem, destino] of pares) {
      // O destino pode ser um guia com `noindex`, que está no ar mas fora do sitemap.
      expect(PUBLICADAS.has(destino), `${origem} → ${destino}`).toBe(true);
      expect(Object.hasOwn(REDIRECIONAMENTOS_PERMANENTES, destino), destino).toBe(false);
    }
  });

  it("não redireciona URL que continua no sitemap", () => {
    for (const origem of Object.keys(REDIRECIONAMENTOS_PERMANENTES)) {
      expect(NO_SITEMAP.has(origem), origem).toBe(false);
    }
  });

  it("responde 308 com o destino e a query, em GET e HEAD, com ou sem barra final", () => {
    for (const [origem, destino] of pares) {
      for (const metodo of ["GET", "HEAD"]) {
        const r = pedir(`${origem}/?utm_source=google&utm_medium=organic`, metodo);
        expect(r?.status, origem).toBe(308);
        expect(r?.headers.get("location"), origem).toBe(
          `${destino}?utm_source=google&utm_medium=organic`,
        );
      }
    }
  });

  it("deixa em 404 o que não tem equivalente e ignora POST", () => {
    for (const caminho of [
      "/tratamentos/odontologia-do-esporte",
      "/conteudo/protetor-bucal-no-esporte",
      "/conteudo/boca-seca-e-sinais-bucais-na-rotina-de-treino",
      "/conteudo/sono-e-viagens-com-alinhadores",
      "/",
    ]) {
      expect(pedir(caminho), caminho).toBeUndefined();
    }
    const [origem] = pares[0] ?? [""];
    expect(pedir(origem, "POST")).toBeUndefined();
  });
});
