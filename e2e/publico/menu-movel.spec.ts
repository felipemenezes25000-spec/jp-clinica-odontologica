import { expect, test } from "@playwright/test";

test("menu desktop não invade a marca nem a área de contato do cabeçalho", async ({
  isMobile,
  page,
}) => {
  test.skip(isMobile, "A navegação completa é específica do desktop.");
  for (const width of [1280, 1680, 1792]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/conteudo");
    const menu = page.getByRole("navigation", { name: "Navegação principal" });
    const primeiro = await menu.getByRole("link", { name: "A Clínica" }).boundingBox();
    const ultimo = await menu.getByRole("link", { name: "Carreiras" }).boundingBox();
    const marca = await page
      .getByRole("banner")
      .getByRole("link", { name: /— início$/u })
      .boundingBox();
    const telefone = await page
      .getByRole("link", { name: /^Ligar para a clínica:/u })
      .boundingBox();
    if (!primeiro || !ultimo || !marca || !telefone) throw new Error("Cabeçalho incompleto");
    expect(primeiro.x, `${width}px: o menu começa depois da marca`).toBeGreaterThanOrEqual(
      marca.x + marca.width,
    );
    expect(
      ultimo.x + ultimo.width,
      `${width}px: o menu termina antes do contato`,
    ).toBeLessThanOrEqual(telefone.x);
  }
});

/**
 * Regressão de 04/12/2026: no celular o botão do menu virava "X", mas o painel
 * não aparecia. Ele existia no DOM, visível para o CSS e com os links "lá", só
 * que dentro do <header>, cujo `backdrop-filter` vira o bloco de contenção do
 * `position: fixed`: o painel ficava com a altura da barra (24 px) em vez da
 * tela. Os testes antigos só contavam a `nav` no HTML, por isso passavam.
 *
 * Aqui a pergunta é a do paciente: depois de tocar no botão, o menu cobre a
 * tela e os links dá para tocar?
 */
test.describe("menu móvel abre de verdade", () => {
  test.skip(({ isMobile }) => !isMobile, "O painel só existe abaixo de 1280 px.");

  test("WhatsApp e navegação permanecem disponíveis em uma tela de 320 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("/conteudo");
    const cabecalho = page.getByRole("banner");
    const whatsapp = cabecalho.getByRole("link", { name: "Agendar avaliação no WhatsApp" });
    await expect(whatsapp).toHaveAttribute("href", /^https:\/\/wa\.me\/[1-9]\d+\?/u);
    await expect(whatsapp).toBeInViewport({ ratio: 1 });
    await whatsapp.click({ trial: true });

    await cabecalho.getByRole("button", { name: "Abrir menu" }).click();
    const navegacao = page.getByRole("navigation", { name: "Navegação móvel" });
    await expect(navegacao.getByRole("link", { name: "Guias" })).toHaveAttribute(
      "href",
      "/conteudo",
    );
    await expect(navegacao.getByRole("link", { name: "Falar no WhatsApp" })).toHaveAttribute(
      "href",
      (await whatsapp.getAttribute("href")) ?? "",
    );
  });

  for (const rota of ["/", "/tratamentos/ortodontia", "/conteudo", "/ortodontia"]) {
    test(`${rota}: o painel cobre a tela e os contatos ficam ao alcance`, async ({ page }) => {
      await page.goto(rota);
      const abrir = page.getByRole("button", { name: "Abrir menu" });
      const fechar = page.getByRole("button", { name: "Fechar menu" });
      // O botão sai no HTML servido antes de o React ligar o onClick. UM toque,
      // sem repetir: o toque dado antes da hidratação precisa ser lembrado e
      // aplicado quando o React chegar (SCRIPT_CLIQUES_ANTES). Repetir o toque
      // até funcionar mascarava justamente essa perda.
      await abrir.click();
      await expect(fechar).toBeVisible({ timeout: 15_000 });

      const painel = page.locator("#menu-mobile");
      // Espera a cortina (clip-path) terminar antes de medir.
      await expect(painel).toHaveCSS("clip-path", /inset\(0(px)? 0(px)? 0%?\)/u);
      const caixa = await painel.boundingBox();
      const altura = page.viewportSize()?.height ?? 0;
      expect(caixa, "painel sem caixa").not.toBeNull();
      expect(
        caixa?.height ?? 0,
        "painel encolhido: está preso dentro do cabeçalho?",
      ).toBeGreaterThan(altura * 0.6);

      const nav = page.getByRole("navigation", { name: "Navegação móvel" });
      const tel = nav.locator('a[href^="tel:"]');
      const wa = nav.locator('a[href*="wa.me"]');
      await expect(tel).toBeInViewport();
      await expect(wa).toBeInViewport();
      // `trial` confere se o toque chegaria ao link (nada por cima), sem navegar.
      await tel.click({ trial: true });
      await wa.click({ trial: true });
      if (rota !== "/ortodontia") {
        await expect(nav.getByRole("link", { name: "Tratamentos" })).toBeInViewport();
      }

      // Escape fecha e devolve o foco ao botão.
      await page.keyboard.press("Escape");
      await expect(abrir).toBeFocused();
      await expect(painel).toHaveCSS("visibility", "hidden");
    });
  }
});

test.describe("menu móvel: o primeiro toque antes da hidratação", () => {
  test.skip(({ isMobile }) => !isMobile, "O painel só existe abaixo de 1280 px.");

  test("com o JS retido, o toque em Menu abre o painel UMA vez quando o React chega", async ({
    page,
  }) => {
    let abrirPorta = () => undefined as void;
    const porta = new Promise<void>((r) => {
      abrirPorta = r;
    });
    const trava = setTimeout(abrirPorta, 25_000);
    trava.unref();
    await page.route("**/assets/*.js", async (route) => {
      await porta;
      await route.continue();
    });

    await page.goto("/", { waitUntil: "domcontentloaded" });
    const abrir = page.getByRole("button", { name: "Abrir menu" });
    await expect(abrir).toBeVisible();
    // Antes do React: o aviso de cookies ainda não existe.
    await expect(page.locator("#aviso-cookies")).toHaveCount(0);
    await abrir.click();
    await expect(abrir).toHaveAttribute("aria-expanded", "false");

    abrirPorta();
    await expect(page.getByRole("button", { name: "Fechar menu" })).toBeVisible({
      timeout: 20_000,
    });
    // Aberto UMA vez, e continua aberto: não abre e fecha sozinho.
    await page.waitForTimeout(600);
    await expect(page.getByRole("button", { name: "Fechar menu" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(page.locator("#menu-mobile")).toHaveCSS("visibility", "visible");
  });

  test("dois toques antes da hidratação se anulam (abrir e fechar)", async ({ page }) => {
    let abrirPorta = () => undefined as void;
    const porta = new Promise<void>((r) => {
      abrirPorta = r;
    });
    const trava = setTimeout(abrirPorta, 25_000);
    trava.unref();
    await page.route("**/assets/*.js", async (route) => {
      await porta;
      await route.continue();
    });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const abrir = page.getByRole("button", { name: "Abrir menu" });
    await abrir.click();
    await abrir.click();
    abrirPorta();
    await expect(page.locator("#aviso-cookies")).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(600);
    await expect(abrir).toHaveAttribute("aria-expanded", "false");
  });
});
