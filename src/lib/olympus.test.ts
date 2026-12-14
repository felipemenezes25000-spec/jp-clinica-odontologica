import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { paginaOlympus } from "./olympus";
import indexaveis from "./conteudo/indexaveis.json";
import { DESTINOS_PUBLICADOS } from "./conteudo/destinos-publicados";

const requisicao = (caminho: string, method = "GET") =>
  paginaOlympus(new Request("https://www.jpclinicaodontologica.com.br" + caminho, { method }));

describe("Rotas do site da JP", () => {
  it("abre a página de contato com o formulário da CRC, sem incorporar os parâmetros", async () => {
    const html = await requisicao("/?utm_source=canal-de-teste")?.text();
    expect(html).toContain('id="form-retorno"');
    expect(html).toContain('action="/api/crc/lead"');
    expect(html).not.toContain("canal-de-teste");
    expect(html).toContain('src="/retorno.js"');
  });
  it("serve com noindex só os guias fora do índice; o que está no sitemap é indexável", async () => {
    const noindex = /<meta name="robots" content="noindex, follow">/u;
    const xml = readFileSync(join(process.cwd(), "public/sitemap.xml"), "utf8");
    const noSitemap = [...xml.matchAll(/<loc>([^<]+)<\/loc>/gu)].map(
      ([, loc]) => new URL(loc ?? "").pathname,
    );
    for (const caminho of noSitemap) {
      const html = await requisicao(caminho)?.text();
      if (html !== undefined) expect(html, caminho).not.toMatch(noindex);
    }
    const fora = DESTINOS_PUBLICADOS.map((d) => d.caminho).filter(
      (c) => c.startsWith("/conteudo/") && !indexaveis.includes(c),
    );
    expect(fora.length).toBeGreaterThan(0);
    for (const caminho of fora) {
      expect(await requisicao(caminho)?.text(), caminho).toMatch(noindex);
    }
  });
  it("responde HEAD sem transferir o HTML", async () => {
    const response = requisicao("/convenios", "HEAD");
    expect(response?.headers.get("content-type")).toContain("text/html");
    expect(response?.body).toBeNull();
    expect(await requisicao("/tratamentos/alinhadores-transparentes")?.text()).toContain(
      "/invisalign.js",
    );
  });
  it("manda a URL com barra final para a canônica sem barra, com 308 e a query preservada", () => {
    for (const [pedido, destino] of [
      ["/convenios/", "/convenios"],
      ["/tratamentos/alinhadores-transparentes/", "/tratamentos/alinhadores-transparentes"],
      ["/conteudo//", "/conteudo"],
      ["/tratamentos/?utm_source=google", "/tratamentos?utm_source=google"],
    ] as const) {
      for (const metodo of ["GET", "HEAD"]) {
        const response = requisicao(pedido, metodo);
        expect(response?.status, `${metodo} ${pedido}`).toBe(308);
        expect(response?.headers.get("location"), pedido).toBe(destino);
        expect(response?.body, pedido).toBeNull();
      }
    }
    expect(requisicao("/")?.status).toBe(200);
    expect(requisicao("/conteudo/inexistente/")).toBeUndefined();
  });
  it("mantém a aplicação responsável pelas rotas dinâmicas, POST e páginas desconhecidas", () => {
    for (const rota of [
      "/carreiras",
      "/trabalhe-conosco",
      "/politica-de-privacidade",
      "/rh",
      "/api/crc/lead",
      "/crc",
      "/implante-dentario",
      "/conteudo/inexistente",
      "/constructor",
    ]) {
      expect(requisicao(rota), rota).toBeUndefined();
    }
    expect(requisicao("/", "POST")).toBeUndefined();
  });
});
