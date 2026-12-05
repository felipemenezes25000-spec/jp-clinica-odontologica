/**
 * HIDRATAÇÃO TARDIA DA HOME — o que o paciente faz antes de o JS chegar.
 *
 * ============================================================================
 *  POR QUE ESTE ARQUIVO EXISTE.
 *
 *  Desde 04/12/2026 a home só carrega o JS depois da primeira pintura (ver
 *  `src/lib/js-depois-da-pintura.ts`). O ganho de PageSpeed é real, mas abre
 *  uma janela em que a página está visível e o React ainda não existe. Nessa
 *  janela o paciente já toca no WhatsApp, no telefone, rola a página e, às
 *  vezes, no menu. Os testes unitários provam a reescrita do HTML; nenhum
 *  provava o que acontece COM o navegador dentro dessa janela.
 *
 *  O ATRASO É DETERMINÍSTICO, NÃO UM `sleep`. O JS fica retido numa porta
 *  (`Promise`) que o teste abre quando quiser: o que vem antes dela é "antes
 *  da hidratação" por construção, e não por sorte de tempo. Há uma trava de
 *  segurança para a porta nunca prender a suíte.
 *
 *  NADA AQUI ENVIA DADO REAL: os links de WhatsApp são interceptados e
 *  respondidos com uma página vazia; `tel:` não sai do navegador.
 * ============================================================================
 */
import { expect, test, type BrowserContext, type Page } from "@playwright/test";

const HOME = "/";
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

/** Retém todo o JS de `/assets/` até a porta abrir. */
async function segurarJs(page: Page, porta: Porta): Promise<void> {
  await page.route(ASSET_JS, async (route) => {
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

test.describe("HTML servido da home", () => {
  test("sem modulepreload, com o carregador, e a página inteira sem nenhum JS", async ({
    page,
    request,
  }) => {
    const resposta = await request.get(HOME);
    expect(resposta.status()).toBe(200);
    const html = await resposta.text();
    expect(html).not.toMatch(/rel="modulepreload"/u);
    expect(html).toContain("PerformanceObserver");
    // O script de entrada NÃO vem como tag: só o carregador o cria.
    expect(html).not.toMatch(/<script type="module" async="" src="\/assets\//u);
    expect(html).toMatch(/s\.src="\/assets\/[\w.-]+\.js"/u);

    // Todo o JS de /assets/ abortado: o conteúdo do SSR segue visível.
    await page.route(ASSET_JS, (route) => route.abort());
    await page.goto(HOME);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("main")).toBeVisible();
  });

  test("a rota de conteúdo e os tratamentos mantêm o script de entrada normal", async ({
    request,
  }) => {
    for (const rota of ["/conteudo", "/tratamentos/ortodontia"]) {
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

test.describe("clique antes da hidratação", () => {
  test("WhatsApp abre como link nativo e gera exatamente um generate_lead depois", async ({
    page,
    context,
  }) => {
    await simularWhatsApp(context);
    await observarCliques(page);
    const porta = criarPorta();
    await segurarJs(page, porta);
    await emularRedeLenta(page);

    await page.goto(HOME, { waitUntil: "domcontentloaded" });
    // O WhatsApp que pede avaliação é o que a campanha conta como lead.
    const wa = page.locator('a[href*="wa.me"][href*="agendar"]:visible').first();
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
    await page.goto(HOME, { waitUntil: "domcontentloaded" });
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

test.describe("rolagem antes da hidratação", () => {
  for (const reduzir of [false, true]) {
    test(`a posição rolada é preservada (reducedMotion=${String(reduzir)})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: reduzir ? "reduce" : "no-preference" });
      const porta = criarPorta();
      await segurarJs(page, porta);
      await page.goto(HOME, { waitUntil: "domcontentloaded" });
      await expect(page.locator("main")).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, 4000));
      await expect
        .poll(() => page.evaluate(() => Math.round(window.scrollY)))
        .toBeGreaterThan(3900);
      await expect(page.locator("#aviso-cookies")).toHaveCount(0);

      porta.abrir();
      await esperarHidratacao(page);
      // Olha por um instante depois de hidratar: a rolagem não pode voltar ao topo.
      for (let i = 0; i < 8; i++) {
        expect(await page.evaluate(() => Math.round(window.scrollY))).toBeGreaterThan(3500);
        await page.waitForTimeout(100);
      }
    });
  }
});

test.describe("o que dispara o carregamento do JS", () => {
  /** Sem FCP observável: a corrida cai para toque/tecla ou para o teto de 3 s. */
  async function semFcp(page: Page, como: "indefinido" | "mudo"): Promise<void> {
    await page.addInitScript((modo) => {
      if (modo === "indefinido") {
        (window as unknown as { PerformanceObserver?: unknown }).PerformanceObserver = undefined;
      } else {
        (window as unknown as { PerformanceObserver: unknown }).PerformanceObserver = class {
          observe() {
            /* nunca avisa */
          }
          disconnect() {
            /* nada */
          }
        };
      }
    }, como);
  }

  /** Marca quando o primeiro JS de /assets/ foi pedido, em ms desde o início. */
  async function marcarPedido(page: Page): Promise<() => number | null> {
    let pedido: number | null = null;
    let inicio = 0;
    page.on("request", (r) => {
      if (pedido === null && /\/assets\/[\w.-]+\.js$/u.test(new URL(r.url()).pathname)) {
        pedido = Date.now() - inicio;
      }
    });
    inicio = Date.now();
    return () => pedido;
  }

  test("primeira tecla carrega o JS sem esperar os 3 s", async ({ page }) => {
    await semFcp(page, "mudo");
    const pedido = await marcarPedido(page);
    await page.goto(HOME, { waitUntil: "domcontentloaded" });
    await expect(page.locator("main")).toBeVisible();
    expect(pedido(), "o JS não deveria ter sido pedido sozinho").toBeNull();
    const t0 = Date.now();
    await page.keyboard.press("Shift");
    await expect.poll(() => pedido(), { timeout: 2_000 }).not.toBeNull();
    expect(Date.now() - t0).toBeLessThan(2_000);
    await esperarHidratacao(page);
  });

  for (const como of ["indefinido", "mudo"] as const) {
    test(`sem PerformanceObserver útil (${como}) o teto de 3 s carrega o JS`, async ({ page }) => {
      await semFcp(page, como);
      const pedido = await marcarPedido(page);
      await page.goto(HOME, { waitUntil: "domcontentloaded" });
      await expect.poll(() => pedido(), { timeout: 8_000 }).not.toBeNull();
      // Nada antes do teto (folga de 400 ms para o relógio do teste)...
      expect(pedido() ?? 0).toBeGreaterThan(2_600);
      // ...e ele chega: a página hidrata mesmo sem interação.
      await esperarHidratacao(page);
    });
  }
});
