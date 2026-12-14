import { expect, test, type Page } from "@playwright/test";

/**
 * Páginas de tratamento e artigos: título, descrição, imagem social, trilha
 * visível ≡ BreadcrumbList, JSON-LD e o MODO ORGÂNICO das duas landings
 * premium. Só desktop: o HTML do servidor é o mesmo nos dois projetos.
 */
const TRATAMENTOS = [
  "limpeza-profilaxia",
  "clareamento-dental",
  "restauracoes",
  "implantes-dentarios",
  "proteses-dentarias",
  "ortodontia",
  "odontopediatria",
  "harmonizacao-orofacial",
];
const ARTIGOS = [
  "tratamento-de-canal",
  "gengiva-sangrando",
  "siso-precisa-extrair",
  "dentadura-ou-protocolo",
  "dor-na-mandibula-dtm",
  "dor-de-dente-a-noite",
  "mau-halito-gengiva",
  "ranger-os-dentes-bruxismo",
  "boca-seca-carie",
  "gestante-no-dentista",
  "carie-no-dente-de-leite",
  "quanto-custa-implante-dentario",
  "como-saber-se-um-dentista-e-bom",
  "clareamento-caseiro-ou-no-consultorio",
  // Aprovados pela RT em 05/12/2026.
  "implante-dentario-como-funciona-e-dor",
  "cuidados-depois-do-implante-dentario",
  "dente-sensivel-ao-gelado",
  "dente-amarelado-e-clareamento",
  "retracao-gengival-tem-tratamento",
];

const pegar = (html: string, re: RegExp) => [...html.matchAll(re)].map((m) => m[1] ?? "");
const decodificar = (t: string) =>
  t
    .replace(/&quot;/gu, '"')
    .replace(/&#x27;|&#39;/gu, "'")
    // Por último: decodificar &amp; antes faria "&amp;quot;" virar aspas.
    .replace(/&amp;/gu, "&");
const meta = (html: string, chave: string) =>
  decodificar(
    pegar(html, new RegExp(`<meta (?:property|name)="${chave}" content="([^"]*)"`, "gu"))[0] ?? "",
  );

const jsonLd = (html: string): Record<string, unknown>[] =>
  pegar(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/gu).flatMap(
    (b) => (JSON.parse(b) as { "@graph": Record<string, unknown>[] })["@graph"],
  );

/** Nomes do BreadcrumbList do JSON-LD da página (dentro de `breadcrumb` ou solto). */
function nomesDoBreadcrumb(html: string): string[] {
  for (const bloco of jsonLd(html)) {
    const lista = (bloco["breadcrumb"] ?? (bloco["@type"] === "BreadcrumbList" ? bloco : null)) as {
      itemListElement: { name: string }[];
    } | null;
    if (lista) return lista.itemListElement.map((i) => i.name);
  }
  return [];
}

/** O que a trilha visível diz, item a item, sem o separador. */
async function trilhaVisivel(page: Page): Promise<string[]> {
  return page
    .getByRole("navigation", { name: "Trilha" })
    .locator("li")
    .evaluateAll((lis) =>
      lis.map((li) => {
        const copia = li.cloneNode(true) as HTMLElement;
        copia.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
        return (copia.textContent ?? "").trim();
      }),
    );
}

test.describe("SEO das páginas de tratamento e artigos", () => {
  test.skip(({ browserName, isMobile }) => isMobile || browserName !== "chromium");

  test("título até 60, descrição de 120 a 160 e imagem social completa", async ({ request }) => {
    const rotas = [
      ...TRATAMENTOS.map((s) => `/tratamentos/${s}`),
      "/conteudo",
      ...ARTIGOS.map((s) => `/conteudo/${s}`),
    ];
    for (const rota of rotas) {
      const html = await (await request.get(rota)).text();
      const titulo = decodificar(pegar(html, /<title>([^<]*)<\/title>/gu)[0] ?? "");
      expect(titulo.length, rota).toBeGreaterThan(0);
      expect(titulo.length, rota).toBeLessThanOrEqual(60);
      expect(titulo, rota).not.toMatch(/…|\.\.\./u);
      const descricao = meta(html, "description");
      expect(descricao.length, `${rota}: ${descricao}`).toBeGreaterThanOrEqual(120);
      expect(descricao.length, `${rota}: ${descricao}`).toBeLessThanOrEqual(160);

      // Quem tem og:image diferente da marca declara as dimensões e o alt dela.
      expect(meta(html, "og:image:width"), rota).toMatch(/^\d+$/u);
      expect(meta(html, "og:image:height"), rota).toMatch(/^\d+$/u);
      expect(meta(html, "og:image:alt"), rota).not.toBe("");
      expect(meta(html, "twitter:image"), rota).toBe(meta(html, "og:image"));
      if (rota.startsWith("/tratamentos/")) {
        expect(meta(html, "og:image"), rota).not.toMatch(/\/og\.png$/u);
        expect(meta(html, "og:image:alt"), rota).not.toBe("Marca da JP Clínica Odontológica");
        expect(meta(html, "og:type"), rota).toBe("website");
      }
    }
  });

  test("trilha visível: nav Trilha, separador aria-hidden, aria-current só no último, nomes do BreadcrumbList", async ({
    page,
  }) => {
    const rotas = [
      ...TRATAMENTOS.map((s) => `/tratamentos/${s}`),
      ...ARTIGOS.map((s) => `/conteudo/${s}`),
    ];
    for (const rota of rotas) {
      await page.goto(rota);
      const nav = page.getByRole("navigation", { name: "Trilha" });
      await expect(nav, rota).toHaveCount(1);

      const atual = nav.locator('[aria-current="page"]');
      await expect(atual, rota).toHaveCount(1);
      expect(await atual.evaluate((n) => n.tagName), rota).not.toBe("LI");
      // O item atual é o último da lista.
      expect(await nav.locator("li").last().locator('[aria-current="page"]').count(), rota).toBe(1);
      // Todo separador é decoração.
      const separadores = nav.locator("li span", { hasText: /^\/$/u });
      const quantos = await separadores.count();
      expect(quantos, rota).toBe(2);
      for (let i = 0; i < quantos; i++)
        await expect(separadores.nth(i), rota).toHaveAttribute("aria-hidden", "true");

      const html = await page.content();
      expect(await trilhaVisivel(page), rota).toEqual(nomesDoBreadcrumb(html));
    }
  });

  test("a trilha do artigo cabe em 320px sem rolagem horizontal", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/conteudo/dentadura-ou-protocolo");
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(sobra).toBeLessThanOrEqual(0);
  });

  test("/conteudo liga todo o acervo na mesma ordem do ItemList e organiza os temas", async ({
    request,
    page,
  }) => {
    const indice = await request.get("/conteudo");
    expect(indice.status()).toBe(200);
    const html = await indice.text();
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const urlsPublicadas = pegar(await sitemap.text(), /<loc>([^<]+)<\/loc>/gu).filter((url) =>
      new URL(url).pathname.startsWith("/conteudo/"),
    );
    const artigosAnteriores = ARTIGOS.map((slug) => `/conteudo/${slug}`);
    const pagina = jsonLd(html).find((no) => no["@type"] === "CollectionPage") as {
      "@type": string;
      mainEntity: {
        "@type": string;
        numberOfItems: number;
        itemListElement: { url: string; name: string; position: number }[];
      };
    };
    expect(pagina["@type"]).toBe("CollectionPage");
    expect(pagina.mainEntity["@type"]).toBe("ItemList");
    const itens = pagina.mainEntity.itemListElement;
    const urls = itens.map((i) => i.url);
    expect(new Set(urls).size).toBe(urls.length);
    expect(pagina.mainEntity.numberOfItems).toBe(itens.length);
    expect(itens.map((i) => i.position)).toEqual(itens.map((_, i) => i + 1));
    expect(urls.map((u) => new URL(u).pathname)).toEqual(expect.arrayContaining(artigosAnteriores));
    // O índice liga todo o acervo; o sitemap traz só os indexáveis (conteudo/indexaveis.json).
    for (const url of urlsPublicadas) expect(urls).toContain(url);
    const fora = urls.filter((url) => !urlsPublicadas.includes(url));
    for (const url of fora) {
      const resposta = await request.get(new URL(url).pathname);
      expect(await resposta.text(), url).toContain(
        '<meta name="robots" content="noindex, follow">',
      );
    }
    const { cards, temas, titulo } = await page.evaluate((texto) => {
      const dom = new DOMParser().parseFromString(texto, "text/html");
      return {
        cards: Array.from(
          dom.querySelectorAll('main [data-find] a[data-cat][href^="/conteudo/"]'),
          (a) => ({
            caminho: a.getAttribute("href"),
            nome: a.querySelector("h3")?.textContent?.trim(),
            tema: a.getAttribute("data-cat"),
          }),
        ),
        temas: Array.from(
          dom.querySelectorAll<HTMLOptionElement>("#theme option"),
          (o) => o.value,
        ).filter(Boolean),
        titulo: dom.querySelector("main h1")?.textContent?.trim(),
      };
    }, html);
    expect(cards.map(({ caminho, nome }) => ({ caminho, nome }))).toEqual(
      itens.map((i) => ({ caminho: new URL(i.url).pathname, nome: i.name })),
    );
    expect(temas.length).toBeGreaterThan(0);
    expect(new Set(temas).size).toBe(temas.length);
    expect([...new Set(cards.map((c) => c.tema))].sort()).toEqual([...temas].sort());
    expect(nomesDoBreadcrumb(html)).toEqual(["Início", "Guias"]);
    expect(titulo).toBe("Guias de saúde bucal.");
  });

  test("JSON-LD do artigo: dateModified, datePublished, @id da página, pt-BR e isPartOf", async ({
    request,
  }) => {
    for (const slug of ARTIGOS) {
      const html = await (await request.get(`/conteudo/${slug}`)).text();
      const nos = jsonLd(html);
      const j = nos.find((no) => no["@type"] === "MedicalWebPage")!;
      const artigo = nos.find((no) => no["@type"] === "Article")!;
      expect(artigo["datePublished"], slug).toBe(j["datePublished"]);
      expect(artigo["dateModified"], slug).toBe(j["dateModified"]);
      expect(artigo["mainEntityOfPage"], slug).toEqual({ "@id": j["@id"] });
      expect(j["dateModified"], slug).toMatch(/^\d{4}-\d{2}-\d{2}$/u);
      expect(j["dateModified"], slug).toBe(j["lastReviewed"]);
      expect(j["datePublished"], slug).toMatch(/^\d{4}-\d{2}-\d{2}$/u);
      expect(j["inLanguage"], slug).toBe("pt-BR");
      expect(j["isPartOf"], slug).toBeTruthy();
      expect(j["@id"], slug).toContain(`/conteudo/${slug}#pagina`);
    }
  });

  test("o artigo de canal ancora o local com o endereço de jp.ts e um link para o mapa", async ({
    request,
  }) => {
    const html = await (await request.get("/conteudo/tratamento-de-canal")).text();
    expect(html).toContain("Vila Bruna");
    expect(html).toContain("Freguesia do Ó");
    expect(html).toContain("Rio Verde, 1029");
    // O artigo leva à página de rotas, que só carrega o mapa por solicitação.
    const corpo = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
    expect(corpo).toContain('href="/como-chegar"');
    expect((corpo.match(/Rua Rio Verde, 1029/gu) ?? []).length).toBe(1);
    const mapa = await (await request.get("/como-chegar")).text();
    expect(mapa).toMatch(/href="https:\/\/www\.google\.com\/maps\/dir\/[^"]*"/u);
  });

  test("artigo: CTA de WhatsApp neutro e telefone no fim do texto", async ({ page }) => {
    await page.goto("/conteudo/tratamento-de-canal");
    const secao = page.locator("main section.band");
    const wa = secao.locator('a[href^="https://wa.me/"]');
    await expect(wa).toHaveCount(1);
    const mensagem = decodeURIComponent(
      ((await wa.getAttribute("href")) ?? "").split("text=")[1] ?? "",
    );
    expect(mensagem.toLowerCase()).toContain("agendar uma avaliação");
    // NEUTRA: não cita o tema de saúde do artigo.
    expect(mensagem.toLowerCase()).not.toMatch(/canal|endodont|dor|gengiva|siso|dtm|prótese/u);
    await expect(page.locator('footer a[href="tel:+5511976165117"]')).toBeVisible();
    await expect(page.locator('footer a[href="tel:+551139759902"]')).toBeVisible();
  });
});

test.describe("modo orgânico x modo anúncio (SEO-01)", () => {
  test.skip(({ browserName, isMobile }) => isMobile || browserName !== "chromium");

  const PARES = [
    { organica: "/tratamentos/implantes-dentarios", anuncio: "/implante-dentario" },
    { organica: "/tratamentos/clareamento-dental", anuncio: "/clareamento-dental" },
  ];

  for (const par of PARES) {
    test(`${par.organica}: cabeçalho completo, trilha, outros tratamentos, dúvidas e rodapé`, async ({
      page,
    }) => {
      await page.goto(par.organica);
      await expect(page.getByRole("navigation", { name: "Principal", exact: true })).toHaveCount(1);
      await expect(page.getByRole("navigation", { name: "Trilha" })).toHaveCount(1);
      await expect(page.locator("main .related .guidelink").first()).toBeVisible();
      await expect(page.locator("main #duvidas .qa").first()).toBeVisible();
      await expect(page.locator("footer")).toHaveCount(1);
      // o logotipo volta para a home
      await expect(page.locator('header a.brand[href="/"]')).toHaveCount(1);
      // links para o resto do site
      for (const href of ["/tratamentos", "/conteudo"])
        expect(await page.locator(`a[href="${href}"]`).count(), href).toBeGreaterThan(0);
      expect(await page.locator('a[href^="/tratamentos/"]').count()).toBeGreaterThanOrEqual(2);
      // o corpo premium continua: um H1 e o CTA de WhatsApp
      await expect(page.locator("h1")).toHaveCount(1);
      expect(await page.locator('a[href*="wa.me"]').count()).toBeGreaterThan(0);
    });

    test(`${par.anuncio} (anúncio) continua enxuta: sem trilha, sem outros caminhos, sem saídas`, async ({
      page,
    }) => {
      await page.goto(
        `${par.anuncio}?utm_source=google&utm_medium=cpc&utm_campaign=teste&gclid=TEST123`,
      );
      await expect(page.getByRole("navigation", { name: "Trilha" })).toHaveCount(0);
      await expect(page.getByRole("navigation", { name: "Navegação principal" })).toHaveCount(0);
      await expect(page.getByText("Outros caminhos de cuidado")).toHaveCount(0);
      await expect(page.getByText(/Dúvidas de saúde bucal sobre/u)).toHaveCount(0);
      await expect(page.locator('a[href="/conteudo"]')).toHaveCount(0);
      await expect(page.locator('a[href^="/tratamentos/"]')).toHaveCount(0);
      // o logotipo não leva à home
      await expect(page.locator('header a.cabecalho-marca[href^="/"]')).toHaveCount(0);
      await expect(page.locator('header a.cabecalho-marca[href="#conteudo"]')).toHaveCount(1);

      // Inventário dos links internos: só a política de privacidade (e âncoras).
      const internos = await page
        .locator("a[href]")
        .evaluateAll((as) =>
          as.map((a) => a.getAttribute("href") ?? "").filter((h) => h.startsWith("/")),
        );
      expect([...new Set(internos)].sort()).toEqual(["/politica-de-privacidade"]);
    });
  }
});
