import { expect, test, type Page, type Route } from "@playwright/test";

// A escolha de receber uma ligação é independente da prévia do WhatsApp.
// Nenhum teste envia o pedido ao CRC ou sai para o WhatsApp real.
const API = "**/api/crc/lead";
const BOTAO = "Solicitar ligação";

test.beforeEach(async ({ context }) => {
  await context.route(API, (route) => route.abort());
  await context.route("https://wa.me/**", (route) => route.abort());
});

async function isolarEnvios(page: Page, status: number, recebido = status === 200) {
  const pedidos: Array<Record<string, unknown>> = [];
  await page.route(API, async (route: Route) => {
    const pedido = route.request();
    expect(pedido.method()).toBe("POST");
    expect(pedido.headers()["content-type"]).toContain("application/json");
    expect(pedido.headers()["referer"]).toBeUndefined();
    pedidos.push(pedido.postDataJSON());
    await route.fulfill({ status, json: { ok: status === 200, recebido } });
  });
  return pedidos;
}

async function prepararFormulario(page: Page) {
  await page.goto("/?gclid=TESTE_PRIVADO#fale");
  await page.locator("#ligacao summary").click();
  await expect(page.getByRole("button", { name: BOTAO })).toBeEnabled();
  await expect(page.locator('#form-retorno a[href="/politica-de-privacidade"]')).toBeVisible();
}

async function preencher(page: Page) {
  await page.getByLabel("Seu nome").fill("Teste Automatizado");
  await page.getByLabel("Telefone com DDD").fill("(11) 91234-5678");
}

test.describe("sem JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("não expõe campos pessoais e oferece telefone e WhatsApp sem dados na URL", async ({
    page,
  }) => {
    await page.goto("/");
    await page.locator("#ligacao summary").click();
    await expect(page.locator("#form-retorno")).toBeHidden();
    await expect(page.locator("#form-retorno button")).toBeDisabled();
    const alternativas = page.locator("#retorno-alternativas");
    await expect(alternativas.locator('a[href^="tel:+55"]')).toBeVisible();
    const wa = alternativas.getByRole("link", { name: /WhatsApp/ });
    await expect(wa).toBeVisible();
    await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/55\d+\?text=/u);
    await expect(wa).toHaveAttribute("rel", /noopener noreferrer/u);
    expect(new URL(page.url()).search).toBe("");
  });
});

test("sem baixar o JS, nenhum Enter pode enviar nome ou telefone por GET", async ({ page }) => {
  await page.route("**/*.js*", (route) => route.abort());
  await page.goto("/");
  await page.locator("#ligacao summary").click();
  const form = page.locator("#form-retorno");
  await expect(form).toHaveAttribute("method", "post");
  await expect(form).toHaveAttribute("action", "/api/crc/lead");
  await expect(form.locator("button[type=submit]")).toBeDisabled();
  await expect(form.locator('input[name="name"]')).toBeHidden();
  await expect(form.locator('input[name="tel"]')).toBeHidden();
  await expect(page.locator("#retorno-alternativas")).toBeVisible();
});

test("o atalho do diálogo abre o mesmo formulário e posiciona o foco", async ({ page }) => {
  await page.goto("/");
  await page.locator(".navcta").click();
  const dialogo = page.locator(".bookmodal");
  await expect(dialogo).toBeVisible();
  await dialogo.getByRole("link", { name: "Prefiro solicitar uma ligação" }).click();
  await expect(dialogo).toBeHidden();
  await expect(page.getByLabel("Seu nome")).toBeFocused();
  await expect(page.getByRole("button", { name: BOTAO })).toBeEnabled();
  await expect(page.locator("#form-retorno")).toHaveCount(1);
});

test("toque duplo gera um único pedido, sem compartilhar dados com o WhatsApp", async ({
  page,
  context,
}) => {
  const pedidos = await isolarEnvios(page, 200);
  await prepararFormulario(page);
  await preencher(page);
  const abas = context.pages().length;
  await page.getByRole("button", { name: BOTAO }).dblclick();
  await expect(page.locator("#retorno-status")).toContainText("Pedido recebido");
  await expect(page.locator("#form-retorno")).toBeHidden();
  expect(context.pages()).toHaveLength(abas);
  expect(pedidos).toEqual([
    {
      nome: "Teste Automatizado",
      telefone: "(11) 91234-5678",
      canalPreferido: "ligacao",
      mensagem: expect.stringMatching(/ligação/iu),
      url: "/",
      empresa: "",
    },
  ]);
  expect(page.url()).not.toMatch(/Automatizado|91234/iu);
  await expect(page.locator("#retorno-nome")).toHaveValue("");
  await expect(page.locator("#retorno-telefone")).toHaveValue("");
});

test("erros ligados aos campos, foco no primeiro inválido e nenhum POST", async ({ page }) => {
  const pedidos = await isolarEnvios(page, 200);
  await prepararFormulario(page);
  const enviar = page.getByRole("button", { name: BOTAO });

  await enviar.click();
  const nome = page.getByLabel("Seu nome");
  await expect(nome).toBeFocused();
  await expect(nome).toHaveAttribute("aria-invalid", "true");
  await expect(nome).toHaveAttribute("aria-describedby", "erro-nome");
  await expect(page.locator("#erro-nome")).toHaveText("Informe seu nome.");
  await nome.fill("Teste Automatizado");
  await expect(nome).toHaveAttribute("aria-invalid", "false");
  const telefone = page.getByLabel("Telefone com DDD");
  await telefone.fill("91234-5678");
  await enviar.click();
  await expect(telefone).toBeFocused();
  await expect(telefone).toHaveAttribute("aria-invalid", "true");
  await expect(telefone).toHaveAttribute("aria-describedby", "erro-telefone");
  await expect(page.locator("#erro-telefone")).toHaveText("Informe um telefone com DDD.");
  expect(pedidos).toHaveLength(0);
});

for (const status of [400, 429, 503, 200]) {
  test(`sem confirmação do CRC (HTTP ${status}), mantém os dados e oferece alternativas`, async ({
    page,
  }) => {
    const pedidos = await isolarEnvios(page, status, false);
    await prepararFormulario(page);
    await preencher(page);
    await page.getByRole("button", { name: BOTAO }).click();

    const alternativas = page.locator("#retorno-alternativas");
    await expect(alternativas.getByRole("link", { name: /WhatsApp/ })).toBeVisible();
    await expect(alternativas.locator('a[href^="tel:"]')).toBeVisible();
    await expect(page.getByRole("button", { name: BOTAO })).toBeEnabled();
    await expect(page.getByLabel("Seu nome")).toHaveValue("Teste Automatizado");
    await expect(page.getByLabel("Telefone com DDD")).toHaveValue("(11) 91234-5678");
    await expect(page.locator("#retorno-status")).not.toContainText("Pedido recebido");
    if (status === 400) {
      await expect(page.getByLabel("Telefone com DDD")).toBeFocused();
      await expect(page.locator("#erro-telefone")).toBeVisible();
    } else {
      await expect(page.locator("#retorno-status")).toContainText(
        status === 429 ? "Aguarde" : "Não conseguimos confirmar",
      );
    }
    expect(pedidos).toHaveLength(status === 503 ? 2 : 1);
  });
}
