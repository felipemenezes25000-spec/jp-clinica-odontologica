/**
 * Na home, a nota das avaliações é estática, as fotos de destaque têm rotação
 * e a equipe usa uma fileira com rolagem nativa. Os testes de pausa, teclado,
 * leitura sem JS e carregamento sob demanda acompanham cada um desses blocos.
 */
import { expect, test } from "@playwright/test";

test("destaques e modelo 3D adiam o carregamento até serem necessários", async ({ page }) => {
  // Com a rotação desativada, não há pré-carga automática da próxima cena.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const scripts: Promise<string>[] = [];
  page.on("response", (resposta) => {
    if (resposta.request().resourceType() === "script") scripts.push(resposta.text());
  });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(scripts.length).toBeGreaterThan(0);
  // A assinatura de Embla não pertence ao JS inicial da home.
  for (const codigo of await Promise.all(scripts)) expect(codigo).not.toContain("slideFocusStart");
  await expect(page.locator("#inicio .moment img[src]")).toHaveCount(1);
  const modelo = /\/assets\/implant\.js(?:\?|$)/u;
  const pedidos = await page.evaluate(() =>
    performance.getEntriesByType("resource").map((e) => e.name),
  );
  expect(pedidos.some((url) => modelo.test(url))).toBe(false);

  await page.getByRole("button", { name: "Próximo destaque" }).click();
  await expect(page.locator("#inicio")).toHaveAttribute("data-scene", "1");
  await expect(page.locator("#inicio .moment img[src]")).toHaveCount(2);
  await expect(page.locator("#inicio .moment.current img")).toHaveJSProperty("complete", true);
  await page.getByRole("button", { name: "Destaque anterior" }).click();
  await expect(page.locator("#inicio")).toHaveAttribute("data-scene", "0");

  const carregamento = page.waitForResponse(modelo);
  await page.locator("#implante-3d").scrollIntoViewIfNeeded();
  expect((await carregamento).status()).toBe(200);
  await expect(page.locator("#implante-3d .modelstage.mounted")).toBeVisible();
});

test("o modelo de implante só é montado quando entra na tela do celular", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Abertura no celular.");
  await page.setViewportSize({ width: 390, height: 740 });
  const pedidos: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname === "/assets/implant.js") pedidos.push(r.url());
  });
  await page.goto("/tratamentos/implantes-dentarios");
  await page.waitForLoadState("networkidle");
  const palco = page.locator("#implante-3d .modelstage");
  await expect(palco).not.toBeInViewport();
  expect(pedidos).toHaveLength(0);
  await palco.scrollIntoViewIfNeeded();
  await expect(palco).toHaveClass(/\bmounted\b/u);
  expect(pedidos).toHaveLength(1);
  const juntar = palco.locator("[data-assembly-toggle]");
  await juntar.tap();
  await expect(palco).toHaveAttribute("data-assembly", "closed");
  await juntar.tap();
  await expect(palco).toHaveAttribute("data-assembly", "open");
});

test.describe("sem JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("a home expõe a nota e o link para as avaliações do Google", async ({ page }) => {
    await page.goto("/");
    const resumo = page.locator("#depoimentos");
    await expect(page.locator('#inicio a[href="#depoimentos"]')).toBeVisible();
    await expect(resumo.locator(".gradeblock b")).toHaveText(/^[0-5],\d$/u);
    await expect(resumo.locator(".gradeblock p")).toHaveText(/\d+ avaliações no Google/u);
    const acesso = resumo.getByRole("link", { name: "Ler avaliações" });
    await expect(acesso).toBeVisible();
    await expect(acesso).toHaveAttribute("href", /^https:\/\/maps\.google\.com\/\?cid=\d+$/u);
  });

  test("a fileira de profissionais fica visível e tem rolagem nativa", async ({ page }) => {
    await page.goto("/");
    const janela = page.getByRole("region", { name: "Profissionais da JP" });
    await janela.scrollIntoViewIfNeeded();
    await expect(janela.locator("figure").first()).toBeVisible();
    await expect(janela).toHaveCSS("overflow-x", "auto");
    await janela.evaluate((el) => {
      el.scrollLeft = el.scrollWidth;
    });
    await expect.poll(() => janela.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    await expect(janela.locator("figure").last()).toBeInViewport();
  });
});

test("pausar os destaques mantém a cena e retomar volta a trocar as fotos", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  const capa = page.locator("#inicio");
  const texto = capa.locator(".covercopy");
  const pausar = capa.getByRole("button", { name: "Pausar destaques" });
  await expect(pausar).toBeVisible();
  await expect(texto).toHaveAttribute("aria-live", "off");
  await expect(capa).toHaveAttribute("data-scene", "0");
  // A cadência dos destaques é de 11 s.
  await page.clock.fastForward(12_000);
  await expect(capa).toHaveAttribute("data-scene", "1");
  await pausar.click();
  const retomar = capa.getByRole("button", { name: "Reproduzir destaques" });
  await expect(retomar).toBeVisible();
  await expect(texto).toHaveAttribute("aria-live", "polite");
  await page.mouse.move(0, 0);
  await page.clock.fastForward(25_000);
  await expect(capa).toHaveAttribute("data-scene", "1");
  await retomar.click();
  await expect(pausar).toBeVisible();
  await page.clock.fastForward(12_000);
  await expect(capa).toHaveAttribute("data-scene", "2");
});

test("reduzir movimento desliga a rotação e a rolagem automática", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install();
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Pausar destaques" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Reproduzir destaques" })).toBeVisible();
  await page.clock.fastForward(25_000);
  await expect(page.locator("#inicio")).toHaveAttribute("data-scene", "0");
  const faixa = page.locator("#convenios .marquee");
  await faixa.scrollIntoViewIfNeeded();
  expect(await faixa.evaluate((el) => el.getAnimations().length)).toBe(0);
  await expect(page.locator("#convenios .logos")).toHaveCSS("overflow-x", "auto");
  await expect(page.getByRole("button", { name: /rolagem automática/u })).toBeHidden();
});

test("a faixa de convênios tem botão de pausa e retomada", async ({ page }) => {
  await page.goto("/");
  const faixa = page.locator("#convenios .marquee");
  // A faixa se move continuamente. Role até o contêiner fixo e meça a animação da faixa.
  await page.locator("#convenios .logos").scrollIntoViewIfNeeded();
  const estado = () => faixa.evaluate((el) => el.getAnimations()[0]?.playState);
  await expect.poll(estado).toBe("running");
  await page.getByRole("button", { name: "Pausar rolagem automática" }).click();
  await page.mouse.move(0, 0);
  await expect.poll(estado).toBe("paused");
  await page.getByRole("button", { name: "Retomar rolagem automática" }).click();
  await expect.poll(estado).toBe("running");
});

test("o teclado muda a cena e o leitor de tela só encontra o destaque atual", async ({ page }) => {
  await page.goto("/");
  const capa = page.locator("#inicio");
  const avancar = capa.getByRole("button", { name: "Próximo destaque" });
  await avancar.focus();
  await page.keyboard.press("ArrowRight");
  await expect(capa).toHaveAttribute("data-scene", "1");
  await expect(avancar).toBeFocused();
  for (const classe of [".verse", ".excerpt"]) {
    const atual = capa.locator(classe + ".current");
    await expect(atual).toBeVisible();
    await expect(atual).toHaveAttribute("aria-hidden", "false");
    const demais = capa.locator(classe + ":not(.current)");
    expect(await demais.count()).toBeGreaterThan(0);
    for (const item of await demais.all()) {
      await expect(item).toBeHidden();
      await expect(item).toHaveAttribute("aria-hidden", "true");
      await expect(item.locator("a[href],button,[tabindex]")).toHaveCount(0);
    }
  }
  await page.keyboard.press("ArrowLeft");
  await expect(capa).toHaveAttribute("data-scene", "0");
});

test("Tab percorre os convênios visíveis sem passar pelas cópias da animação", async ({ page }) => {
  await page.goto("/");
  const faixa = page.locator("#convenios .marquee");
  const links = faixa.locator('a:not([aria-hidden="true"])');
  const copias = faixa.locator('a[aria-hidden="true"]');
  expect(await links.count()).toBeGreaterThan(0);
  await expect(copias).toHaveCount(await links.count());
  for (const copia of await copias.all()) await expect(copia).toHaveAttribute("tabindex", "-1");

  await page.getByRole("button", { name: "Pausar rolagem automática" }).focus();
  for (const link of await links.all()) {
    await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
    await expect(link).toBeInViewport();
  }
  await page.keyboard.press("Tab");
  await expect(faixa.locator("a:focus")).toHaveCount(0);
});
