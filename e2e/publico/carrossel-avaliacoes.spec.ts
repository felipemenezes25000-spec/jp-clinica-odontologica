/**
 * Carrossel de avaliações e faixa de convênios: carga sob demanda e controles.
 *
 * ============================================================================
 *  O QUE ESTES TESTES TRAVAM.
 *
 *    PERF-03  o Embla só é baixado quando o carrossel chega perto da tela, e a
 *             fileira nativa funciona antes disso (e sem JavaScript);
 *    CA-07    há botão de pausa (WCAG 2.2.2) no carrossel e na faixa, e pausar
 *             realmente para; com "reduzir movimento" nada anda sozinho;
 *    CA-08    slide fora da janela fica inert + aria-hidden e o Tab nunca
 *             aterrissa nele.
 *
 *  O relógio é do Playwright (`page.clock`): o autoplay espera 6 s e o teste
 *  não.
 * ============================================================================
 */
import { expect, test, type Page } from "@playwright/test";

/**
 * Algo que só o código do Embla tem (o nosso componente não escreve este nome);
 * serve para reconhecer o chunk dele em qualquer hash.
 */
const ASSINATURA_EMBLA = "slideFocusStart";

async function rolarAteDepoimentos(page: Page): Promise<void> {
  await page.locator("#depoimentos").scrollIntoViewIfNeeded();
  await expect(page.locator(".carrossel[data-pronto]")).toBeVisible({ timeout: 20_000 });
}

/** Posição do trilho: o Embla move por transform, então ela muda a cada troca. */
async function transformDoTrilho(page: Page): Promise<string> {
  return page
    .locator(".carrossel-trilho")
    .evaluate((el) => (el as HTMLElement).style.transform || getComputedStyle(el).transform);
}

test("o Embla não entra no carregamento inicial e chega ao rolar", async ({ page }) => {
  const comEmbla: string[] = [];
  page.on("response", (resposta) => {
    if (!/\.js(\?|$)/u.test(resposta.url())) return;
    void resposta
      .text()
      .then((corpo) => {
        if (corpo.includes(ASSINATURA_EMBLA)) comEmbla.push(resposta.url());
      })
      .catch(() => undefined);
  });

  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(comEmbla, "Embla no carregamento inicial da home").toEqual([]);
  // Antes de o Embla chegar, é a fileira nativa: sem `data-pronto`.
  await expect(page.locator(".carrossel")).not.toHaveAttribute("data-pronto", /.*/u);

  await rolarAteDepoimentos(page);
  await expect.poll(() => comEmbla.length).toBeGreaterThan(0);

  // E funciona: a seta troca o ponto ativo.
  const ativo = page.locator(".carrossel-ponto[data-ativo]");
  const antes = await ativo.evaluate((el) => [...(el.parentElement?.children ?? [])].indexOf(el));
  await page.getByRole("button", { name: "Próxima avaliação" }).click();
  await expect
    .poll(() => ativo.evaluate((el) => [...(el.parentElement?.children ?? [])].indexOf(el)))
    .not.toBe(antes);
});

test.describe("sem JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("a fileira de avaliações continua visível e rola na mão", async ({ page }) => {
    await page.goto("/");
    const janela = page.locator(".carrossel-janela");
    await expect(janela).toBeAttached();
    await expect(page.locator(".carrossel-slide").first()).toBeVisible();
    const rola = await janela.evaluate(
      (el) => getComputedStyle(el).overflowX === "auto" && el.scrollWidth > el.clientWidth,
    );
    expect(rola).toBe(true);
  });
});

test("pausar para o carrossel e retomar volta a andar", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await rolarAteDepoimentos(page);

  const pausar = page.getByRole("button", { name: "Pausar rotação automática" });
  await expect(pausar).toBeVisible();
  await expect(page.locator(".carrossel-trilho")).toHaveAttribute("aria-live", "off");

  // Rodando, ele troca de slide depois de 6 s.
  const inicio = await transformDoTrilho(page);
  await page.clock.runFor(7000);
  await expect.poll(() => transformDoTrilho(page)).not.toBe(inicio);

  await pausar.click();
  const retomar = page.getByRole("button", { name: "Retomar rotação automática" });
  await expect(retomar).toBeVisible();
  await expect(page.locator(".carrossel-trilho")).toHaveAttribute("aria-live", "polite");

  // Tira o mouse de cima: sair do carrossel não pode religar o que a pessoa parou.
  await page.mouse.move(0, 0);
  await page.clock.runFor(1000);
  const parado = await transformDoTrilho(page);
  await page.clock.runFor(15_000);
  expect(await transformDoTrilho(page)).toBe(parado);

  await retomar.click();
  await page.mouse.move(0, 0);
  await page.getByRole("button", { name: "Pausar rotação automática" }).waitFor();
  await page.clock.runFor(7000);
  await expect.poll(() => transformDoTrilho(page)).not.toBe(parado);
});

test("com reduzir movimento nada anda sozinho e a pausa não aparece", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install();
  await page.goto("/");
  await rolarAteDepoimentos(page);

  await expect(page.getByRole("button", { name: /rotação automática/u })).toBeHidden();
  const inicio = await transformDoTrilho(page);
  await page.clock.runFor(15_000);
  expect(await transformDoTrilho(page)).toBe(inicio);

  // A faixa de convênios é estática: nenhuma animação no trilho.
  await page.locator("#convenios").scrollIntoViewIfNeeded();
  const animacoes = await page
    .locator(".faixa-rolante-trilho")
    .evaluate((el) => el.getAnimations().length);
  expect(animacoes).toBe(0);
  await expect(page.getByRole("button", { name: /rolagem automática/u })).toBeHidden();
});

test("a faixa de convênios tem botão de pausa que congela a trilha", async ({ page }) => {
  await page.goto("/");
  await page.locator("#convenios").scrollIntoViewIfNeeded();

  const estado = () =>
    page.locator(".faixa-rolante-trilho").evaluate((el) => el.getAnimations()[0]?.playState);
  await expect.poll(estado).toBe("running");

  // A home hidrata depois da primeira pintura: um clique antes do JS não pausa.
  // Repete até o estado mudar, como em menu-movel.spec.ts.
  const pausar = page.getByRole("button", { name: "Pausar rolagem automática" });
  await expect(async () => {
    if (await pausar.isVisible()) await pausar.click();
    await expect.poll(estado, { timeout: 1_000 }).toBe("paused");
  }).toPass({ timeout: 15_000 });

  await page.getByRole("button", { name: "Retomar rolagem automática" }).click();
  // O mouse sai de cima da faixa para o hover não segurá-la.
  await page.mouse.move(0, 0);
  await expect.poll(estado).toBe("running");
});

test("slides fora da janela ficam inert e o Tab nunca cai neles", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await rolarAteDepoimentos(page);
  // Parado para a medição não correr contra a rotação.
  await page.getByRole("button", { name: "Pausar rotação automática" }).click();

  const fora = page.locator(".carrossel-slide[inert]");
  expect(await fora.count()).toBeGreaterThan(0);
  for (const slide of await fora.all()) {
    await expect(slide).toHaveAttribute("aria-hidden", "true");
  }
  await expect(page.locator(".carrossel-slide:not([inert])").first()).not.toHaveAttribute(
    "aria-hidden",
    /.*/u,
  );

  await page.getByRole("button", { name: "Avaliação anterior" }).focus();
  for (let i = 0; i < 10; i += 1) {
    await page.keyboard.press("Tab");
    const posicao = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el) return { dentroDeInert: false, esquerda: 0, direita: 0, largura: 0 };
      const r = el.getBoundingClientRect();
      return {
        dentroDeInert: el.closest("[inert]") !== null,
        esquerda: r.left,
        direita: r.right,
        largura: window.innerWidth,
      };
    });
    expect(posicao.dentroDeInert).toBe(false);
    expect(posicao.esquerda).toBeGreaterThanOrEqual(-1);
    expect(posicao.direita).toBeLessThanOrEqual(posicao.largura + 1);
  }
});
