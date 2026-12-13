/**
 * O contato da home funciona por links nativos antes de carregarem os scripts
 * deferidos. O site registra sinais locais. As landings de anúncio ainda usam
 * a fila de cliques anterior à hidratação do React e o dataLayer.
 *
 * Cada teste retém o JS por uma promessa e intercepta o WhatsApp localmente.
 */
import { expect, test, type BrowserContext, type Page } from "@playwright/test";

const HOME = "/";
const LANDING = "/implante-dentario";
const ASSET_JS = "**/assets/*.js";

type Porta = { aberta: Promise<void>; abrir: () => void };

/** Uma porta que o teste abre; abre sozinha depois de `ms` para nunca travar. */
function criarPorta(ms = 25_000): Porta {
  let abrir = () => undefined as void;
  const aberta = new Promise<void>((resolver) => {
    abrir = resolver;
  });
  const timer = setTimeout(abrir, ms);
  timer.unref();
  return { aberta, abrir };
}

/** O primeiro script retido também segura todos os scripts deferidos seguintes. */
async function segurarJs(page: Page, porta: Porta, recurso = ASSET_JS): Promise<void> {
  await page.route(recurso, async (route) => {
    await porta.aberta;
    await route.continue();
  });
}

/** Rede lenta de verdade (CDP), só no Chromium — é o que os dois projetos usam. */
async function emularRedeLenta(page: Page): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 300,
    downloadThroughput: (400 * 1024) / 8,
    uploadThroughput: (400 * 1024) / 8,
  });
}

/** O WhatsApp abre numa aba nova: responde com página vazia, sem sair do ar de teste. */
async function simularWhatsApp(context: BrowserContext): Promise<void> {
  await context.route("https://wa.me/**", (route) =>
    route.fulfill({ status: 200, contentType: "text/html", body: "<title>wa</title>" }),
  );
}

/** Marca, na fase de bolha, se o clique seguiu como navegação nativa (não foi cancelado). */
async function observarCliques(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const registro: { href: string; cancelado: boolean }[] = [];
    (window as unknown as { __cliquesObservados: typeof registro }).__cliquesObservados = registro;
    window.addEventListener("click", (e) => {
      const alvo = e.target;
      const a = alvo instanceof Element ? alvo.closest("a[href]") : null;
      if (a) registro.push({ href: a.getAttribute("href") ?? "", cancelado: e.defaultPrevented });
    });
  });
}

async function cliquesObservados(page: Page) {
  return page.evaluate(
    () =>
      (window as unknown as { __cliquesObservados: { href: string; cancelado: boolean }[] })
        .__cliquesObservados,
  );
}

/** Os eventos de contato do `dataLayer` (lead, contato genérico e telefone). */
async function leads(page: Page): Promise<Record<string, unknown>[]> {
  return page.evaluate(() => {
    const camada = (window as unknown as { dataLayer?: unknown[] }).dataLayer ?? [];
    const nomes = ["generate_lead", "contact_click", "phone_click"];
    return camada.filter(
      (e): e is Record<string, unknown> =>
        typeof e === "object" &&
        e !== null &&
        !Array.isArray(e) &&
        nomes.includes(String((e as Record<string, unknown>)["event"])),
    );
  });
}

/** O aviso de cookies só nasce depois da hidratação (estado inicial falso). */
async function esperarHidratacao(page: Page): Promise<void> {
  await expect(page.locator("#aviso-cookies")).toBeVisible({ timeout: 20_000 });
}

/** O primeiro contato VISÍVEL do tipo pedido (no celular, o do cabeçalho some). */
const contatoVisivel = (page: Page, seletor: string) => page.locator(`${seletor}:visible`).first();

test.describe("HTML público antes da execução dos scripts", () => {
  for (const rota of [HOME, "/conteudo", "/tratamentos/ortodontia"]) {
    test(`${rota} entrega conteúdo e contato sem depender do JavaScript`, async ({ page }) => {
      await page.route("**/*.js*", (route) => route.abort());
      const resposta = await page.goto(rota);
      expect(resposta?.status()).toBe(200);
      await expect(page.locator('link[rel="modulepreload"]')).toHaveCount(0);
      await expect(page.locator('script[src="/site.js"][defer]')).toHaveCount(1);
      await expect(page.locator("script[src]:not([defer])")).toHaveCount(0);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator("main")).toBeVisible();
      await expect(contatoVisivel(page, 'a[href*="wa.me"]')).toBeVisible();
    });
  }

  test("as páginas em React mantêm o script de entrada e o preload", async ({ request }) => {
    for (const rota of [LANDING, "/politica-de-privacidade"]) {
      const html = await (await request.get(rota)).text();
      expect(html, rota).toMatch(/<script type="module" async="" src="\/assets\/[\w.-]+\.js">/u);
      expect(html, rota).toMatch(/rel="modulepreload"/u);
      expect(html, rota).not.toContain("new PerformanceObserver");
    }
  });
});

test.describe("sem JS nenhum", () => {
  test.use({ javaScriptEnabled: false });

  test("telefone e WhatsApp são links nativos, visíveis e válidos", async ({ page }) => {
    await page.goto(HOME);
    const tel = contatoVisivel(page, 'a[href^="tel:"]');
    const wa = contatoVisivel(page, 'a[href*="wa.me"]');
    await expect(tel).toBeVisible();
    await expect(wa).toBeVisible();
    expect(await tel.getAttribute("href")).toMatch(/^tel:\+?\d{10,14}$/u);
    expect(await wa.getAttribute("href")).toMatch(/^https:\/\/wa\.me\/55\d{10,11}(\?|$)/u);
    expect(await wa.getAttribute("target")).toBe("_blank");
    expect(await wa.getAttribute("rel")).toContain("noopener");
  });
});

test.describe("clique na landing antes da hidratação", () => {
  test("WhatsApp abre como link nativo e gera exatamente um generate_lead depois", async ({
    page,
    context,
  }) => {
    await simularWhatsApp(context);
    await observarCliques(page);
    const porta = criarPorta();
    await segurarJs(page, porta);
    await emularRedeLenta(page);

    await page.goto(LANDING, { waitUntil: "commit" });
    // O WhatsApp que pede avaliação é o que a campanha conta como lead.
    const wa = page.locator('#hero-implantes a[href*="wa.me"]:visible').first();
    await expect(wa).toBeVisible();
    // Prova de que o React ainda não existe: o aviso de cookies depende dele.
    await expect(page.locator("#aviso-cookies")).toHaveCount(0);

    const [aba] = await Promise.all([context.waitForEvent("page"), wa.click()]);
    await aba.waitForLoadState("domcontentloaded");
    expect(aba.url()).toContain("wa.me");
    // Nativo: ninguém cancelou o clique.
    const cliques = await cliquesObservados(page);
    expect(cliques.at(-1)?.cancelado).toBe(false);
    expect(await leads(page)).toHaveLength(0);

    porta.abrir();
    await esperarHidratacao(page);
    await expect.poll(async () => (await leads(page)).length).toBe(1);
    // Sem duplicar: dá tempo de um segundo processamento acontecer, e não acontece.
    await page.waitForTimeout(800);
    const depois = await leads(page);
    expect(depois).toHaveLength(1);
    expect(depois[0]?.["event"]).toBe("generate_lead");
    expect(depois[0]?.["channel"]).toBe("whatsapp");
  });

  test("telefone clicado antes do JS vira um único phone_click", async ({ page }) => {
    await observarCliques(page);
    const porta = criarPorta();
    await segurarJs(page, porta);
    await page.goto(LANDING, { waitUntil: "commit" });
    const tel = contatoVisivel(page, 'a[href^="tel:"]');
    await expect(tel).toBeVisible();
    await expect(page.locator("#aviso-cookies")).toHaveCount(0);

    // `tel:` não navega no Chromium de teste; o que se confere é que o clique
    // passou sem ser cancelado e foi anotado.
    await tel.click({ noWaitAfter: true });
    expect((await cliquesObservados(page)).at(-1)?.cancelado).toBe(false);

    porta.abrir();
    await esperarHidratacao(page);
    await expect.poll(async () => (await leads(page)).length).toBe(1);
    await page.waitForTimeout(800);
    const depois = await leads(page);
    expect(depois).toHaveLength(1);
    expect(depois[0]?.["event"]).toBe("phone_click");
    expect(depois[0]?.["channel"]).toBe("telefone");
  });
});

test.describe("rolagem da home antes dos scripts deferidos", () => {
  for (const reduzir of [false, true]) {
    test(`a posição rolada é preservada (reducedMotion=${String(reduzir)})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: reduzir ? "reduce" : "no-preference" });
      const porta = criarPorta();
      await segurarJs(page, porta, "**/site.js");
      await page.goto(HOME, { waitUntil: "commit" });
      await expect(page.locator("main")).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, 4000));
      await expect
        .poll(() => page.evaluate(() => Math.round(window.scrollY)))
        .toBeGreaterThan(3900);
      await expect(page.locator("#form-retorno button")).toBeDisabled();

      porta.abrir();
      await expect(page.locator("#form-retorno button")).toBeEnabled();
      // Olha por um instante depois de hidratar: a rolagem não pode voltar ao topo.
      for (let i = 0; i < 8; i++) {
        expect(await page.evaluate(() => Math.round(window.scrollY))).toBeGreaterThan(3500);
        await page.waitForTimeout(100);
      }
    });
  }
});

test.describe("carregamento da home", () => {
  for (const modo of ["indefinido", "mudo"] as const) {
    test(`sem PerformanceObserver útil (${modo}), o contato inicia sem interação`, async ({
      page,
    }) => {
      await page.addInitScript((tipo) => {
        Object.defineProperty(window, "PerformanceObserver", {
          configurable: true,
          value:
            tipo === "indefinido"
              ? undefined
              : class {
                  observe() {}
                  disconnect() {}
                },
        });
      }, modo);
      const pedido = page.waitForRequest("**/site.js", { timeout: 3000 });
      await page.goto(HOME, { waitUntil: "commit" });
      await pedido;
      await expect(page.locator("#form-retorno button")).toBeEnabled();
      await expect(page.locator(".navcta")).toHaveAttribute("aria-haspopup", "dialog");
    });
  }

  test("a primeira tecla permite usar o link de contato antes de chegar o JS", async ({
    page,
    context,
  }) => {
    await simularWhatsApp(context);
    const porta = criarPorta();
    await segurarJs(page, porta, "**/site.js");
    await page.goto(HOME, { waitUntil: "commit" });
    const agendar = page.locator(".navcta");
    await expect(agendar).toBeVisible();
    await expect(agendar).not.toHaveAttribute("aria-haspopup", "dialog");
    await agendar.focus();
    const [aba] = await Promise.all([context.waitForEvent("page"), page.keyboard.press("Enter")]);
    await aba.waitForLoadState("domcontentloaded");
    expect(new URL(aba.url()).hostname).toBe("wa.me");
    porta.abrir();
    await expect(agendar).toHaveAttribute("aria-haspopup", "dialog");
    await expect(page.locator(".bookmodal")).toBeHidden();
  });
});
