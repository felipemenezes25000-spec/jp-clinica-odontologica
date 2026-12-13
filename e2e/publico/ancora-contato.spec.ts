import { expect, test } from "@playwright/test";

test("o endereço antigo de contato abre na seção da recepção", async ({ page }) => {
  await page.goto("/#contato");
  await expect(page.locator("#contato")).toBeAttached();
  const secao = page.locator("#fale");
  await expect.poll(() => secao.evaluate((el) => el.getBoundingClientRect().top)).toBeLessThan(220);
  await expect
    .poll(() => secao.evaluate((el) => el.getBoundingClientRect().bottom))
    .toBeGreaterThan(0);
});
