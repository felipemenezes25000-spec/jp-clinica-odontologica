import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { AVALIACOES, avaliacoesConferidasEm, notaBR } from "./jp";
import {
  AVALIACOES_CINCO_ESTRELAS,
  MENSAGEM_WHATSAPP,
  PUBLICAR_DEPOIMENTOS,
} from "./depoimentos-home";
import { paginaOlympus } from "./olympus";
import indexaveis from "./conteudo/indexaveis.json";
import { DESTINOS_PUBLICADOS } from "./conteudo/destinos-publicados";

const requisicao = (caminho: string, method = "GET") =>
  paginaOlympus(new Request("https://www.jpclinicaodontologica.com.br" + caminho, { method }));

describe("Rotas do site da JP", () => {
  it("preserva a história da clínica e a identificação dos planos", async () => {
    const inicio = await requisicao("/")!.text();
    const sobre = await requisicao("/sobre")!.text();
    const convenios = await requisicao("/convenios")!.text();
    expect(inicio).toContain("Fundada em 2002");
    expect(inicio).toContain("famílias de toda São Paulo");
    expect(inicio).not.toMatch(/Freguesia do Ó desde 2002|desde 2002 na Freguesia/iu);
    expect(sobre).toMatch(/Pirituba[\s\S]*2024/u);
    expect(convenios).toContain("<h2>Bradesco</h2>");
    expect(convenios).not.toContain("Bradesco Dental");
  });

  it("abre o WhatsApp sem identificar automaticamente a página, o plano ou a queixa", async () => {
    const rotas = [
      "/",
      "/convenios",
      "/tratamentos/alinhadores-transparentes",
      "/tratamentos/implantes-dentarios",
      "/tratamentos/clareamento-dental",
    ];
    for (const rota of rotas) {
      const html = await requisicao(rota)!.text();
      const links = [...html.matchAll(/href="(https:\/\/wa\.me\/[^"]+)"/gu)];
      expect(links.length, rota).toBeGreaterThan(0);
      for (const [, destino] of links) {
        const url = new URL(destino!);
        expect(url.pathname).toBe("/5511976165117");
        expect([...url.searchParams.keys()]).toEqual(["text"]);
        const mensagem = url.searchParams.get("text");
        expect(mensagem).toContain("site da JP");
        expect(mensagem).not.toMatch(
          /Site JP ·|invisalign|implante|clareamento|sulamérica|bradesco|odontoprev/iu,
        );
      }
    }
  });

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
  it("mantém o catálogo e os links editoriais dentro do conjunto indexável", async () => {
    const catalogo = await requisicao("/conteudo")!.text();
    const cartoes = [...catalogo.matchAll(/class="guidelink" href="([^"]+)"/gu)].map((m) => m[1]);
    expect(cartoes.sort()).toEqual([...indexaveis].sort());
    const xml = readFileSync(join(process.cwd(), "public/sitemap.xml"), "utf8");
    for (const [, url] of xml.matchAll(/<loc>([^<]+)<\/loc>/gu)) {
      const rota = new URL(url!).pathname;
      const html = await requisicao(rota)?.text();
      if (!html) continue;
      for (const [, destino] of html.matchAll(/href="(\/conteudo\/[^"#?]+)/gu)) {
        expect(indexaveis, rota).toContain(destino);
      }
      if (rota.startsWith("/conteudo/")) {
        expect(html.includes('id="duvidas"'), rota).toBe(html.includes('href="#duvidas"'));
      }
    }
  });

  it("usa a mesma nota, total e data da ficha nas duas áreas da home e nas campanhas", async () => {
    const html = await requisicao("/")!.text();
    expect(html).toContain(`<strong>${notaBR}</strong>`);
    expect(html).toContain(`<b>${notaBR}</b>`);
    expect(html.split(`${AVALIACOES.total} avaliações no Google`)).toHaveLength(4);
    expect(html).toContain(`Consulta em ${avaliacoesConferidasEm}`);
  });

  it("separa a mensagem de WhatsApp das avaliações de cinco estrelas na home", async () => {
    const html = await requisicao("/")!.text();
    const secao = html.split('id="depoimentos"')[1]!.split("</section>")[0]!;
    if (!PUBLICAR_DEPOIMENTOS) {
      expect(secao).not.toContain("<blockquote>");
      return;
    }
    const [destaque, google] = secao.split("Avaliações de 5 estrelas no Google");
    expect(destaque).toContain(MENSAGEM_WHATSAPP.autor);
    expect(destaque).toContain(MENSAGEM_WHATSAPP.texto);
    expect(destaque).toContain("Mensagem pelo WhatsApp");
    expect(google).not.toContain(MENSAGEM_WHATSAPP.autor);
    for (const { autor, texto } of AVALIACOES_CINCO_ESTRELAS) {
      expect(google).toContain(autor);
      expect(google).toContain(texto);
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
