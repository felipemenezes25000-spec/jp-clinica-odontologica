import { expect, test } from "@playwright/test";

test("menu desktop não invade a marca nem a área de contato do cabeçalho", async ({
  isMobile,
  page,
}) => {
  test.skip(isMobile, "A navegação completa é específica do desktop.");
  for (const width of [1280, 1680, 1792]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/conteudo");
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const cabecalho = page.getByRole("banner");
    const menu = cabecalho.getByRole("navigation", { name: "Principal" });
    const primeiro = await menu.getByRole("button", { name: "A clínica" }).boundingBox();
    const ultimo = await menu.getByRole("link", { name: "Contato", exact: true }).boundingBox();
    const marca = await cabecalho.getByRole("link", { name: /página inicial$/u }).boundingBox();
    const agenda = await cabecalho.getByRole("link", { name: /^Agendar/u }).boundingBox();
    if (!primeiro || !ultimo || !marca || !agenda) throw new Error("Cabeçalho incompleto");
    expect(primeiro.x, `${width}px: o menu começa depois da marca`).toBeGreaterThanOrEqual(
      marca.x + marca.width,
    );
    expect(
      ultimo.x + ultimo.width,
      `${width}px: o menu termina antes do contato`,
    ).toBeLessThanOrEqual(agenda.x);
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
  test.skip(({ isMobile }) => !isMobile, "O painel do site abre até 1020 px.");

  test("WhatsApp e navegação permanecem disponíveis em uma tela de 320 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("/conteudo");
    const cabecalho = page.getByRole("banner");
    const agendar = cabecalho.getByRole("link", { name: /^Agendar/u });
    // Sem o script o próprio link já abre o WhatsApp. Com ele abre a revisão.
    await expect(agendar).toHaveAttribute("href", /^https:\/\/wa\.me\/5511976165117\?/u);
    await expect(agendar).toBeInViewport({ ratio: 1 });
    await agendar.click({ trial: true });

    await cabecalho.getByRole("button", { name: "Abrir menu" }).click();
    const navegacao = page.getByRole("navigation", { name: "Principal" });
    const guias = navegacao.getByRole("link", { name: "Guias" });
    await expect(guias).toHaveAttribute("href", "/conteudo");
    await guias.click({ trial: true });

    await agendar.click();
    await expect(navegacao).toBeHidden();
    const dialogo = page.getByRole("dialog", { name: "Agende sua visita" });
    await dialogo.getByRole("button", { name: "Revisar mensagem" }).click();
    const whatsapp = dialogo.getByRole("link", { name: "Abrir WhatsApp" });
    await expect(whatsapp).toHaveAttribute("href", /^https:\/\/wa\.me\/5511976165117\?text=.+/u);
    await whatsapp.click({ trial: true });
    await page.keyboard.press("Escape");
    await expect(agendar).toBeFocused();
  });

  for (const rota of ["/", "/tratamentos/ortodontia", "/conteudo", "/ortodontia"]) {
    test(`${rota}: o painel cobre a tela e os contatos ficam ao alcance`, async ({ page }) => {
      const anuncio = rota === "/ortodontia";
      await page.goto(rota);
      const abrir = page.getByRole("button", { name: "Abrir menu" });
      const fechar = page.getByRole("button", { name: "Fechar menu" });
      await abrir.click();
      await expect(fechar).toBeVisible({ timeout: 15_000 });

      // As páginas de anúncio mantêm o menu enxuto do React.
      const painel = page.locator(anuncio ? "#menu-mobile" : "#nav");
      await expect(painel).toBeVisible();
      if (anuncio) {
        await expect(painel).toHaveCSS("clip-path", /inset\(0(px)? 0(px)? 0%?\)/u);
      } else {
        await expect(painel).toHaveCSS("opacity", "1");
      }
      const caixa = await painel.boundingBox();
      const altura = page.viewportSize()?.height ?? 0;
      expect(caixa, "painel sem caixa").not.toBeNull();
      expect(caixa?.height ?? 0, "painel preso no cabeçalho").toBeGreaterThan(altura * 0.6);

      if (anuncio) {
        const nav = page.getByRole("navigation", { name: "Navegação móvel" });
        const tel = nav.locator('a[href^="tel:"]');
        const wa = nav.locator('a[href*="wa.me"]');
        await expect(tel).toBeInViewport();
        await expect(wa).toBeInViewport();
        await tel.click({ trial: true });
        await wa.click({ trial: true });
      } else {
        const tratamentos = painel.getByRole("button", { name: "Tratamentos" });
        await expect(tratamentos).toBeInViewport();
        await tratamentos.click({ trial: true });
        const agendar = page.getByRole("banner").getByRole("link", { name: /^Agendar/u });
        await expect(agendar).toBeInViewport();
        await expect(agendar).toHaveAttribute("href", /^https:\/\/wa\.me\/5511976165117\?/u);
        await agendar.click({ trial: true });
        const contato = painel.getByRole("link", { name: "Contato", exact: true });
        await expect(contato).toBeInViewport();
        await expect(contato).toHaveAttribute("href", "/#contato");
        await contato.click({ trial: true });
      }

      await page.keyboard.press("Escape");
      await expect(abrir).toBeFocused();
      await expect(painel).toBeHidden();

      if (!anuncio) {
        await abrir.click();
        await painel.getByRole("link", { name: "Contato", exact: true }).click();
        await expect(page).toHaveURL(/\/#contato$/u);
        await expect(painel).toBeHidden();
        const telefone = page.locator('#contato .contactitem a[href="tel:+5511976165117"]');
        await expect(telefone).toBeInViewport();
        await telefone.click({ trial: true });
      }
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

    await page.goto("/politica-de-privacidade", { waitUntil: "commit" });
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
    await page.goto("/politica-de-privacidade", { waitUntil: "commit" });
    const abrir = page.getByRole("button", { name: "Abrir menu" });
    await abrir.click();
    await abrir.click();
    abrirPorta();
    await expect(page.locator("#aviso-cookies")).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(600);
    await expect(abrir).toHaveAttribute("aria-expanded", "false");
  });
});
