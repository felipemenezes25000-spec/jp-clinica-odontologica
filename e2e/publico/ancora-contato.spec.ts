import { expect, test } from "@playwright/test";

// No celular os telefones vêm antes do formulário. Cada fragmento precisa
// posicionar seu próprio destino abaixo do cabeçalho.
for (const id of ["contato", "fale", "ligacao"]) {
  test(`o endereço #${id} revela a área de contato correspondente`, async ({ page }) => {
    await page.goto(`/#${id}`);
    const secao = page.locator(`#${id}`);
    await expect(secao).toBeInViewport();
    await expect
      .poll(() => secao.evaluate((el) => el.getBoundingClientRect().top))
      .toBeLessThan(250);
    if (id === "contato") {
      await expect(secao.locator('a[href^="tel:"]').first()).toBeVisible();
    } else if (id === "fale") {
      await expect(secao.locator("#schedule")).toBeVisible();
    } else {
      await expect(page.getByLabel("Seu nome")).toBeFocused();
      await expect(page.getByLabel("Seu nome")).toBeInViewport();
    }
  });
}
