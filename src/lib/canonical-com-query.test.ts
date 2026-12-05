import { describe, expect, it } from "vitest";

import { Route as RotaComoChegar } from "@/routes/como-chegar";
import { Route as RotaHome } from "@/routes/index";
import { Route as RotaTratamento } from "@/routes/tratamentos/$slug";

import { SITE_URL, TRATAMENTOS } from "./jp";

/**
 * Link do Perfil da Empresa e anúncios chegam com query (UTM, gclid, fbclid):
 * o canonical e o og:url têm de continuar os da URL limpa, e a query não pode
 * virar noindex. O canonical é estático por rota, e nada impedia uma regressão
 * (alguém ler `window.location` ou o `search` para montá-lo).
 */
type Meta = Record<string, string>;
type Link = { rel?: string; href?: string };
type Cabecalho = { meta?: Meta[]; links?: Link[] };

const QUERIES = [
  { utm_source: "google", utm_medium: "organic", utm_campaign: "gbp" },
  { utm_source: "google", utm_medium: "organic", utm_campaign: "gbp", gclid: "teste" },
  { utm_source: "facebook", utm_medium: "social", fbclid: "teste" },
];

/** O `head()` da rota, chamado como o TanStack o faz — agora COM a query. */
function cabecalho(rota: unknown, params: Record<string, string>, search: Record<string, string>) {
  const head = (rota as { options: { head: (c: unknown) => Cabecalho } }).options.head;
  return head({
    params,
    search,
    location: { search: `?${new URLSearchParams(search).toString()}` },
  });
}

const slug = TRATAMENTOS[0]?.slug ?? "";

const ROTAS: [string, unknown, Record<string, string>, string][] = [
  ["/", RotaHome, {}, `${SITE_URL}/`],
  ["/como-chegar", RotaComoChegar, {}, `${SITE_URL}/como-chegar`],
  [`/tratamentos/${slug}`, RotaTratamento, { slug }, `${SITE_URL}/tratamentos/${slug}`],
];

describe("canonical limpo com query de campanha", () => {
  for (const [nome, rota, params, esperado] of ROTAS) {
    for (const search of QUERIES) {
      const rotulo = `${nome} ?${Object.keys(search).join("&")}`;

      it(`${rotulo}: canonical sem query`, () => {
        const { links = [] } = cabecalho(rota, params, search);
        const canonicais = links.filter((l) => l.rel === "canonical");
        expect(canonicais).toHaveLength(1);
        expect(canonicais[0]?.href).toBe(esperado);
        expect(canonicais[0]?.href).not.toMatch(/[?#]|utm_|gclid|fbclid/u);
      });

      it(`${rotulo}: og:url sem query e sem noindex`, () => {
        const { meta = [] } = cabecalho(rota, params, search);
        const ogUrl = meta.find((m) => m["property"] === "og:url")?.["content"];
        // Quando a rota declara og:url ele é o da URL limpa; a home declara no
        // __root (testado pelo e2e, que lê o HTML servido).
        if (ogUrl !== undefined) {
          expect(ogUrl.replace(/\/$/u, "")).toBe(esperado.replace(/\/$/u, ""));
          expect(ogUrl).not.toMatch(/[?#]/u);
        }
        const robots = meta.find((m) => m["name"] === "robots")?.["content"];
        expect(robots ?? "", rotulo).not.toMatch(/noindex/u);
      });
    }
  }

  it("a query não altera nada: o cabeçalho com e sem query é idêntico", () => {
    for (const [nome, rota, params] of ROTAS) {
      const limpo = cabecalho(rota, params, {});
      for (const search of QUERIES)
        expect(JSON.stringify(cabecalho(rota, params, search)), nome).toBe(JSON.stringify(limpo));
    }
  });
});
