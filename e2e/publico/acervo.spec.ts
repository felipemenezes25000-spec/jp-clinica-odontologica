import { expect, test } from "@playwright/test";

const GUIA = "/conteudo/avaliacao-para-limpeza-dental-na-freguesia-do-o";

test.describe("Leitura e contato no acervo sem JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("um link direto abre a resposta, e a pergunta continua operável pelo teclado", async ({
    page,
  }) => {
    await page.goto(GUIA + "#duvida-1");
    const resposta = page.locator("#duvida-1");
    await expect(resposta.getByText(/Explique se busca prevenção/u)).toBeVisible();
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
      const contato = principal.getByRole("link", { name: "Falar pelo WhatsApp", exact: true });
      const agendar = principal.getByRole("link", { name: "Agendar avaliação pelo WhatsApp" });
      const whatsapp = /^https:\/\/wa\.me\/\d+(?:\?text=|$)/u;
      await expect(contato).toHaveAttribute("href", whatsapp);
      await expect(agendar).toHaveAttribute("href", whatsapp);
      expect((await contato.boundingBox())?.y).toBeLessThan((await agendar.boundingBox())?.y ?? 0);
    });
  }
});
