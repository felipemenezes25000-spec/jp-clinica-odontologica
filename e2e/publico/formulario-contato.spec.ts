/**
 * O FORMULÁRIO DE CONTATO DA HOME — o que nunca pode falhar no caminho do lead.
 *
 * ============================================================================
 *  O QUE ESTES TESTES TRAVAM (commit 331fcbd).
 *
 *    sem JavaScript, nome e telefone NÃO vazam para a URL (o <form> sem
 *    `method` era um GET para a própria página);
 *    antes de hidratar, o botão de enviar fica desligado;
 *    envio duplo (dois toques seguidos) gera UM só POST, UMA só aba;
 *    erro visível ligado ao campo e foco no primeiro campo com problema;
 *    5xx tem exatamente UMA retentativa; 4xx não se repete.
 *
 *  NUNCA ENVIA LEAD REAL: `/api/crc/lead` é interceptado com `page.route` e
 *  respondido pelo próprio teste, e a navegação para o WhatsApp também é
 *  interceptada (o teste não toca em wa.me).
 * ============================================================================
 */
import { expect, test, type BrowserContext, type Page, type Route } from "@playwright/test";

const BOTAO = /Abrir conversa no WhatsApp/;

/**
 * Intercepta o lead e a abertura do WhatsApp. Devolve o corpo de cada POST de
 * lead visto e uma função que conta quantas vezes a página tentou abrir o WhatsApp.
 */
async function isolarEnvios(
  context: BrowserContext,
  page: Page,
  status: number,
): Promise<{ leads: string[]; aberturas: () => Promise<number> }> {
  const leads: string[] = [];
  await page.route("**/api/crc/lead", async (route: Route) => {
    leads.push(route.request().postData() ?? "");
    await route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify({ ok: status < 400 }),
    });
  });
  // `window.open` é trocado por um registro: conta as aberturas do WhatsApp sem
  // depender de como cada navegador trata popup `noopener` (o evento "page" do
  // Playwright não é confiável para ele) e sem tocar em wa.me.
  await context.addInitScript(() => {
    const registro: string[] = [];
    (window as unknown as { __aberturas: string[] }).__aberturas = registro;
    window.open = (url) => {
      registro.push(String(url));
      return null;
    };
  });
  return {
    leads,
    aberturas: () =>
      page.evaluate(() => (window as unknown as { __aberturas: string[] }).__aberturas.length),
  };
}

/** Espera a hidratação (o botão liga) e tira a faixa de cookies da frente. */
async function prepararFormulario(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page.getByRole("button", { name: BOTAO })).toBeEnabled({ timeout: 20_000 });
  const rejeitar = page.getByRole("dialog").getByRole("button", { name: "Rejeitar" });
  await expect(rejeitar).toBeVisible();
  await rejeitar.click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

async function preencher(page: Page): Promise<void> {
  await page.getByLabel("Seu nome").fill("Teste Automatizado");
  await page.getByLabel("Telefone com DDD").fill("(11) 91234-5678");
}

test.describe("sem JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("Enter num campo não manda nome nem telefone para a URL", async ({ page }) => {
    await page.goto("/");
    const nome = page.getByLabel("Seu nome");
    await nome.fill("Fulano Secreto");
    await page.getByLabel("Telefone com DDD").fill("11987654321");
    await nome.press("Enter");
    // Dá o tempo de uma navegação indevida acontecer, se houvesse.
    await page.waitForTimeout(500);

    const url = new URL(page.url());
    expect(url.search).toBe("");
    expect(page.url()).not.toMatch(/Fulano|987654321/u);
    // O WhatsApp direto, para quem está sem JS, está no HTML.
    await expect(page.getByRole("link", { name: "Abrir o WhatsApp da clínica" })).toBeVisible();
  });
});

test("antes de hidratar o botão de enviar fica desligado", async ({ page }) => {
  // Sem os scripts a página fica no HTML do servidor: é o estado "cedo demais".
  await page.route("**/*.js", (route) => route.abort());
  await page.goto("/");
  await expect(page.getByRole("button", { name: BOTAO })).toBeDisabled();
  // E o método do form é a segunda trava.
  await expect(page.locator("form.form-contato")).toHaveAttribute("method", "post");
});

test("depois de hidratar o botão liga", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: BOTAO })).toBeEnabled({ timeout: 20_000 });
});

test("envio duplo gera um só POST e uma só aba", async ({ page, context }) => {
  const { leads, aberturas } = await isolarEnvios(context, page, 200);
  await prepararFormulario(page);
  await preencher(page);

  const botao = page.getByRole("button", { name: BOTAO });
  await botao.dblclick();

  await expect.poll(() => leads.length).toBe(1);
  // Folga para um segundo POST indevido (ou uma segunda aba) aparecer.
  await page.waitForTimeout(600);
  expect(leads).toHaveLength(1);
  expect(await aberturas()).toBe(1);
  expect(leads[0]).toContain("Teste Automatizado");
});

test("campos vazios: erro visível ligado ao campo, foco no primeiro e nenhum POST", async ({
  page,
  context,
}) => {
  const { leads } = await isolarEnvios(context, page, 200);
  await prepararFormulario(page);

  await page.getByRole("button", { name: BOTAO }).click();

  const nome = page.getByLabel("Seu nome");
  await expect(nome).toBeFocused();
  await expect(nome).toHaveAttribute("aria-invalid", "true");
  await expect(nome).toHaveAttribute("aria-describedby", "erro-nome");
  await expect(page.locator("#erro-nome")).toHaveText("Informe seu nome.");

  await nome.fill("Teste Automatizado");
  await page.getByRole("button", { name: BOTAO }).click();
  const telefone = page.getByLabel("Telefone com DDD");
  await expect(telefone).toBeFocused();
  await expect(page.locator("#erro-telefone")).toHaveText("Informe um telefone com DDD.");

  expect(leads).toHaveLength(0);
});

test("servidor em 503: exatamente uma retentativa", async ({ page, context }) => {
  const { leads, aberturas } = await isolarEnvios(context, page, 503);
  await prepararFormulario(page);
  await preencher(page);

  await page.getByRole("button", { name: BOTAO }).click();

  await expect.poll(() => leads.length).toBe(2);
  await page.waitForTimeout(600);
  expect(leads).toHaveLength(2);
  // O paciente fala com a clínica mesmo com o servidor fora.
  expect(await aberturas()).toBe(1);
});

test("servidor em 400: não repete", async ({ page, context }) => {
  const { leads } = await isolarEnvios(context, page, 400);
  await prepararFormulario(page);
  await preencher(page);

  await page.getByRole("button", { name: BOTAO }).click();

  await expect.poll(() => leads.length).toBe(1);
  await page.waitForTimeout(600);
  expect(leads).toHaveLength(1);
});
