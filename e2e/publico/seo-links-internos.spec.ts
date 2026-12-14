import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { linksContextuais } from "../../src/lib/conteudo/links-contextuais";

/**
 * A MALHA INTERNA, medida no HTML que o robô recebe do servidor (sem JavaScript).
 *
 * A lista de páginas vem do `public/sitemap.xml` servido — a mesma que o Google
 * lê —, e não de uma lista escrita aqui: uma página nova no sitemap entra no
 * teste sozinha. O que se exige de cada página orgânica:
 *
 *  - nenhum link interno quebrado (toda URL do sitemap e todo href interno
 *    respondem < 400);
 *  - links para pelo menos N OUTRAS páginas canônicas do sitemap, para a página
 *    ser um nó da malha e não um beco sem saída;
 *  - tratamento leva a outros tratamentos; artigo leva a outros artigos e ao
 *    índice.
 */
const MIN_LINKS_CANONICOS = 5;
/** Páginas utilitárias (política, carreiras) só têm cabeçalho e rodapé: o piso é menor. */
const MIN_LINKS_UTILITARIAS = 3;
const ehConteudo = (pagina: string) =>
  pagina === "/" || pagina.startsWith("/tratamentos/") || pagina.startsWith("/conteudo");

const pegar = (html: string, re: RegExp) => [...html.matchAll(re)].map((m) => m[1] ?? "");
const normalizar = (href: string) => href.replace(/[?#].*$/u, "").replace(/\/$/u, "") || "/";

test.describe("malha de links internos", () => {
  test.skip(({ browserName, isMobile }) => isMobile || browserName !== "chromium");

  test("toda página do sitemap linka outras páginas canônicas e nada está quebrado", async ({
    request,
  }) => {
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const urls = pegar(await sitemap.text(), /<loc>([^<]+)<\/loc>/gu);
    const paginas = urls.map((u) => normalizar(new URL(u).pathname));
    expect(paginas.length).toBeGreaterThan(10);
    const canonicas = new Set(paginas);
    expect(canonicas.size).toBe(paginas.length);
    const origemCanonica = new URL(urls[0]!).origin;
    const linksPorPagina = new Map<string, Set<string>>();

    const status = new Map<string, number>();
    const quebrados: string[] = [];

    for (const pagina of paginas) {
      const resposta = await request.get(pagina);
      expect(resposta.status(), pagina).toBe(200);
      const html = await resposta.text();

      const internos = new Set(
        pegar(html, /href="(\/[^"]*)"/gu)
          .filter((h) => !h.startsWith("//") && !h.startsWith("/assets/"))
          .map(normalizar),
      );

      // Nenhum href interno devolve erro (cada alvo é pedido uma única vez).
      for (const alvo of internos) {
        if (!status.has(alvo)) status.set(alvo, (await request.get(alvo)).status());
        if ((status.get(alvo) ?? 0) >= 400) quebrados.push(`${alvo} (linkado de ${pagina})`);
      }

      // A malha de navegação só conta âncoras no HTML inicial, inclusive URLs absolutas do domínio.
      const navegaveis = new Set<string>();
      for (const href of pegar(html, /<a\b[^>]*?\shref="([^"]+)"/gu)) {
        const url = new URL(href, origemCanonica + pagina);
        if (url.origin === origemCanonica && canonicas.has(normalizar(url.pathname))) {
          navegaveis.add(normalizar(url.pathname));
        }
      }
      navegaveis.delete(pagina);
      linksPorPagina.set(pagina, navegaveis);
      const paraCanonicas = [...navegaveis];
      expect(
        paraCanonicas.length,
        `${pagina} só linka ${paraCanonicas.join(", ")}`,
      ).toBeGreaterThanOrEqual(ehConteudo(pagina) ? MIN_LINKS_CANONICOS : MIN_LINKS_UTILITARIAS);

      if (pagina.startsWith("/tratamentos/")) {
        const outrosTratamentos = paraCanonicas.filter((h) => h.startsWith("/tratamentos/"));
        expect(outrosTratamentos.length, `${pagina} → outros tratamentos`).toBeGreaterThanOrEqual(
          3,
        );
        expect(paraCanonicas, `${pagina} → índice de dúvidas`).toContain("/conteudo");
      }
      if (pagina.startsWith("/conteudo/")) {
        // Guia com noindex continua sendo um artigo ligado, mesmo fora do sitemap.
        const outrosArtigos = [...internos].filter(
          (h) => h.startsWith("/conteudo/") && h !== pagina,
        );
        expect(outrosArtigos.length, `${pagina} → outros artigos`).toBeGreaterThanOrEqual(2);
        expect(paraCanonicas, `${pagina} → índice de dúvidas`).toContain("/conteudo");
      }
    }
    expect(quebrados).toEqual([]);
    const alcancaveis = new Set<string>();
    const visitar = (pagina: string) => {
      if (alcancaveis.has(pagina)) return;
      alcancaveis.add(pagina);
      for (const destino of linksPorPagina.get(pagina) ?? []) visitar(destino);
    };
    visitar("/");
    expect([...alcancaveis].sort(), "rotas acessíveis a partir da home por links HTML").toEqual(
      [...canonicas].sort(),
    );
  });

  test("as ligações contextuais aparecem no trecho editorial correspondente do HTML", async ({
    page,
    request,
  }) => {
    // A edição atual integra parte das leituras ao corpo, antes das perguntas.
    const secoes: Record<string, string> = {
      "/conteudo/transferencia-tratamento-ortodontico": "Alinhe o período de transição",
      "/conteudo/levar-o-bebe-ao-dentista": "Durante a conversa",
      "/conteudo/medo-de-dentista-combinar-pausas": "Quando marcar o retorno",
      "/conteudo/dor-de-dente-a-noite": "Quando procurar avaliação",
      "/urgencia-odontologica": "Sinais de alarme",
    };
    for (const [origem, link] of Object.entries(linksContextuais)) {
      if (!link) continue;
      const resposta = await request.get(origem);
      expect(resposta.status(), origem).toBe(200);
      const trechoEncontrado = await page.evaluate(
        ({ html, link }) => {
          const doc = new DOMParser().parseFromString(html, "text/html");
          const ancoras = [
            ...doc.querySelectorAll<HTMLAnchorElement>("main article a[href]"),
          ].filter(
            (a) =>
              a.getAttribute("href") === link.destino &&
              a.textContent?.trim().toLowerCase() === link.ancora.toLowerCase(),
          );
          if (ancoras.length !== 1) return false;
          const ancora = ancoras[0]!;
          const pergunta = ancora.closest("details")?.querySelector("summary");
          if (pergunta) return pergunta.textContent?.trim() === link.trecho;
          let anterior = ancora.closest("p")?.previousElementSibling;
          while (anterior?.matches("p")) anterior = anterior.previousElementSibling;
          return anterior?.matches("h2") && anterior.textContent?.trim() === link.trecho;
        },
        { html: await resposta.text(), link: { ...link, trecho: secoes[origem] ?? link.trecho } },
      );
      expect(trechoEncontrado, origem + " → " + link.destino).toBe(true);
    }
    for (const [landing, canonica] of [
      ["/implante-dentario", "/tratamentos/implantes-dentarios"],
      ["/clareamento-dental", "/tratamentos/clareamento-dental"],
    ] as const) {
      const resposta = await request.get(landing);
      expect(resposta.status(), landing).toBe(200);
      expect(await resposta.text(), landing).not.toContain(linksContextuais[canonica]!.ancora);
    }
  });

  test("artigos relacionados e guias clínicos aparecem nas páginas previstas", async ({
    request,
  }) => {
    const limpeza = await (await request.get("/tratamentos/limpeza-profilaxia")).text();
    expect(limpeza).toContain('href="/conteudo/gengiva-sangrando"');
    expect(limpeza).toMatch(
      /<section class="wrap related">[\s\S]*?href="\/conteudo\/gengiva-sangrando"/u,
    );

    const ortodontia = await (await request.get("/tratamentos/ortodontia")).text();
    expect(ortodontia).toContain('class="wrap related"');
    const guiasPublicados = JSON.parse(
      readFileSync(join(process.cwd(), "src/lib/conteudo/guias-clinicos-publicados.json"), "utf8"),
    ) as { caminho: string; tema: { caminho: string } }[];
    // Além do índice completo, os guias de cada tratamento continuam acessíveis por tema.
    for (const pagina of new Set(guiasPublicados.map((guia) => guia.tema.caminho))) {
      const resposta = await request.get(pagina);
      expect(resposta.status(), pagina).toBe(200);
      const links = pegar(
        await resposta.text(),
        /<a class="guidelink" href="(\/conteudo\/[^"]+)"/gu,
      );
      const esperados = guiasPublicados
        .filter((guia) => guia.tema.caminho === pagina)
        .map((guia) => guia.caminho);
      expect(links, pagina).toEqual(expect.arrayContaining(esperados));
    }
    const guiasDeOrtodontia = guiasPublicados
      .filter(({ tema }) => tema.caminho === "/tratamentos/ortodontia")
      .map(({ caminho }) => caminho);
    expect(guiasDeOrtodontia.length).toBeGreaterThan(0);
    expect([...new Set(pegar(ortodontia, /href="(\/conteudo\/[a-z0-9-]+)"/gu))].sort()).toEqual(
      guiasDeOrtodontia.sort(),
    );

    // O artigo leva ao tratamento relacionado e ao índice; /conteudo traz um link por card.
    const artigo = await (await request.get("/conteudo/gengiva-sangrando")).text();
    expect(artigo).toContain('class="context" href="/tratamentos/periodontia"');
    expect(artigo).toContain('href="/conteudo"');
    const indice = await (await request.get("/conteudo")).text();
    for (const slug of [
      "tratamento-de-canal",
      "gengiva-sangrando",
      "siso-precisa-extrair",
      "dentadura-ou-protocolo",
      "dor-na-mandibula-dtm",
    ])
      expect(indice).toContain(`href="/conteudo/${slug}"`);
  });
});
