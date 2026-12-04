import { expect, test } from "@playwright/test";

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

  for (const rota of ["/", "/tratamentos/ortodontia", "/conteudo", "/ortodontia"]) {
    test(`${rota}: o painel cobre a tela e os contatos ficam ao alcance`, async ({ page }) => {
      await page.goto(rota);
      const abrir = page.getByRole("button", { name: "Abrir menu" });
      const fechar = page.getByRole("button", { name: "Fechar menu" });
      // O botão sai no HTML servido antes de o React ligar o onClick: um toque
      // antes da hidratação não faz nada. Repete o toque até o menu responder.
      await expect(async () => {
        if (await abrir.isVisible()) await abrir.click();
        await expect(fechar).toBeVisible({ timeout: 1_000 });
      }).toPass({ timeout: 15_000 });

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
