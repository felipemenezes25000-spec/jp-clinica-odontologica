import { expect, test } from "@playwright/test";

const GUIA = "/conteudo/avaliacao-para-limpeza-dental-na-freguesia-do-o";

test.describe("Leitura e contato no acervo sem JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("um link direto abre a resposta, e a pergunta continua operável pelo teclado", async ({
    page,
  }) => {
    await page.goto(GUIA + "#duvida-1");
    const resposta = page.locator("#duvida-1");
    await expect(resposta).toContainText("Explique se busca prevenção");
    await expect(resposta).toBeVisible();
    const pergunta = page
      .locator("summary")
      .filter({ hasText: "Como descrevo meu objetivo ao pedir uma limpeza?" });
    await pergunta.press("Enter");
    await expect(resposta).toBeHidden();
    await pergunta.press("Enter");
    await expect(resposta).toBeVisible();
  });

  for (const rota of ["/conteudo", GUIA, "/conteudo/tratamento-de-canal"]) {
    test(`${rota} oferece contato no início e agendamento após a leitura`, async ({ page }) => {
      await page.goto(rota);
      const principal = page.getByRole("main");
      const contato = page.locator("header .navcta");
      const agendar = principal.getByRole("link", { name: "Agendar pelo WhatsApp", exact: true });
      const whatsapp = /^https:\/\/wa\.me\/5511976165117\?text=.+/u;
      await expect(contato).toBeVisible();
      await expect(agendar).toBeVisible();
      await expect(contato).toHaveAttribute("href", whatsapp);
      await expect(agendar).toHaveAttribute("href", whatsapp);
      expect((await contato.boundingBox())?.y).toBeLessThan((await agendar.boundingBox())?.y ?? 0);
    });
  }
});
