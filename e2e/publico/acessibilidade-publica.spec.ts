/**
 * Acessibilidade do SITE PÚBLICO — o caminho busca → contato, medido.
 *
 * ============================================================================
 *  POR QUE ESTE ARQUIVO EXISTE.
 *
 *  `e2e/acessibilidade.spec.ts` varre só telas do CRC, e roda numa config com
 *  Postgres. O site público — onde está o dinheiro da campanha — não tinha
 *  nenhuma proteção contra regressão de contraste, rótulo, landmark, alvo de
 *  toque ou nome de botão. Páginas novas (artigos, /conteudo) entraram sem
 *  verificação alguma.
 *
 *  O corte é "critical" e "serious" (as tags são WCAG 2.0, 2.1 e 2.2 A/AA).
 *  `moderate` e `minor` são IMPRESSAS, não derrubam: reprovar por elas
 *  ensinaria a desligar o teste. Nenhuma regra é desligada globalmente.
 *
 *  Roda nos dois projetos (desktop e Pixel 7): o celular é o tráfego majoritário
 *  e tem layout, menu e CTA próprios.
 * ============================================================================
 */
import AxeBuilder from "@axe-core/playwright";
import type { Result } from "axe-core";
import { expect, test, type Page } from "@playwright/test";

/** As formas distintas de página pública: home, tratamento, LP, hub e artigo, legal. */
const ROTAS = [
  "/",
  "/tratamentos/ortodontia",
  "/tratamentos/implantes-dentarios",
  "/tratamentos/alinhadores-transparentes",
  "/implante-dentario",
  "/conteudo",
  "/conteudo/tratamento-de-canal",
  "/politica-de-privacidade",
  // Ampliação de 04/12/2026 (UX-01.a): as rotas que ficavam de fora.
  "/urgencia-odontologica",
  "/como-chegar",
  "/sobre",
  "/tratamentos",
  "/tratamentos/clareamento-dental",
  "/clareamento-dental",
  "/carreiras",
  "/trabalhe-conosco",
] as const;

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** O relato de uma violação, com os números que o axe mediu (contraste, alvo). */
function relatar(violacoes: readonly Result[]): string {
  return violacoes
    .map((v) => {
      const onde = v.nodes
        .slice(0, 4)
        .map((n) => {
          const medido = n.any
            .map((c) => c.data)
            .filter((d) => d !== null && d !== undefined)
            .map((d) => JSON.stringify(d))
            .join(" ");
          return `      ${n.target.join(" ")}${medido.length > 0 ? `\n        ${medido}` : ""}`;
        })
        .join("\n");
      return `  [${String(v.impact)}] ${v.id}: ${v.help}\n${onde}\n      ${v.helpUrl}`;
    })
    .join("\n\n");
}

/**
 * Percorre a página inteira e espera tudo parar de se mexer antes de medir.
 *
 * Os blocos `data-entra` começam transparentes e só entram quando aparecem na
 * tela; o axe lê a cor COMPUTADA, então medir no meio de `opacity 0 → 1` devolve
 * números de contraste que não existem em tela parada. Rolar até o fim também
 * aciona o que carrega sob demanda (o carrossel de avaliações, por exemplo).
 */
async function prepararParaMedir(page: Page, rota: string): Promise<void> {
  const resposta = await page.goto(rota);
  expect(resposta?.status(), rota).toBe(200);
  await page.locator("main, [role='main']").first().waitFor({ state: "visible" });
  // Hidratação feita: o botão do formulário (quando existe) já liga.
  await page.waitForLoadState("networkidle");

  await page.evaluate(async () => {
    const passo = Math.max(200, Math.floor(window.innerHeight * 0.8));
    for (let y = 0; y < document.documentElement.scrollHeight; y += passo) {
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  });

  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    // Só as animações que TERMINAM (a faixa de convênios roda para sempre).
    const terminaveis = (): Animation[] =>
      document.getAnimations().filter((a) => {
        if (a.playState !== "running") return false;
        const t = a.effect?.getComputedTiming();
        return t !== undefined && Number.isFinite(t.iterations ?? 1);
      });
    const limite = Date.now() + 3000;
    for (let lote = terminaveis(); lote.length > 0; lote = terminaveis()) {
      const restante = limite - Date.now();
      if (restante <= 0) break;
      const teto = new Promise((r) => setTimeout(r, restante));
      await Promise.race([Promise.all(lote.map((a) => a.finished.catch(() => undefined))), teto]);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
  });
}

for (const rota of ROTAS) {
  test(`axe sem violação critical/serious em ${rota}`, async ({ page }, info) => {
    await prepararParaMedir(page, rota);

    const resultado = await new AxeBuilder({ page }).withTags(TAGS).analyze();

    const graves = resultado.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    const leves = resultado.violations.filter(
      (v) => v.impact !== "critical" && v.impact !== "serious",
    );
    if (leves.length > 0) {
      // Informativo: aparece no relatório, não derruba.
      console.log(`[${info.project.name}] ${rota} — achados leves:\n${relatar(leves)}`);
    }

    expect(
      graves,
      `${rota} (${info.project.name}) tem ${String(graves.length)} violação(ões) critical/serious:\n${relatar(graves)}`,
    ).toEqual([]);
  });
}

/** Roda o axe e falha só em critical/serious, como nas rotas acima. */
async function exigirSemGraves(page: Page, onde: string): Promise<void> {
  const resultado = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const graves = resultado.violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious",
  );
  const relato = relatar(graves);
  expect(graves, `${onde}: ${String(graves.length)} violação(ões):\n${relato}`).toEqual([]);
}

test.describe("estados abertos (UX-01.a)", () => {
  test("política com a faixa de cookies visível: axe sem critical/serious", async ({ page }) => {
    await prepararParaMedir(page, "/politica-de-privacidade");
    const faixa = page.locator("#aviso-cookies");
    await expect(faixa).toBeVisible();
    await expect(faixa).toHaveAttribute("role", "dialog");
    await exigirSemGraves(page, "/politica-de-privacidade com a faixa de cookies");
  });

  test("home com o pedido de ligação aberto: axe sem critical/serious", async ({ page }) => {
    await prepararParaMedir(page, "/");
    await page.locator("#ligacao summary").click();
    await expect(page.locator("#form-retorno button[type=submit]")).toBeEnabled();
    await expect(page.getByLabel("Telefone com DDD")).toBeVisible();
    await exigirSemGraves(page, "/ com o pedido de ligação aberto");
  });

  test("home com o agendamento aberto: axe sem critical/serious", async ({ page }) => {
    await prepararParaMedir(page, "/");
    await page
      .getByRole("banner")
      .getByRole("link", { name: /^Agendar/u })
      .click();
    const dialogo = page.getByRole("dialog", { name: "Agende sua visita" });
    await expect(dialogo).toBeVisible();
    await expect(dialogo).toHaveCSS("opacity", "1");
    await exigirSemGraves(page, "/ com o agendamento aberto");
  });

  for (const rota of ["/", "/tratamentos/ortodontia", "/conteudo"]) {
    test(`${rota}: menu móvel aberto, axe sem critical/serious`, async ({ page, isMobile }) => {
      test.skip(!isMobile, "O painel do site abre até 1020 px.");
      await prepararParaMedir(page, rota);
      await page.getByRole("button", { name: "Abrir menu" }).click();
      await expect(page.getByRole("button", { name: "Fechar menu" })).toBeVisible();
      // Os itens entram em sequência. O axe deve medir a última linha já opaca.
      const menu = page.getByRole("navigation", { name: "Principal" });
      await expect(menu).toHaveCSS("opacity", "1");
      await expect(menu.getByRole("link", { name: /Rua Rio Verde/u })).toHaveCSS("opacity", "1");
      await exigirSemGraves(page, `${rota} com o menu aberto`);
    });
  }
});

test.describe("atalho para o aviso de cookies (CA-10)", () => {
  test("com a pergunta aberta, o segundo Tab leva à faixa; depois da escolha, o atalho some", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Navegação por Tab é cenário de teclado (desktop).");
    await page.goto("/politica-de-privacidade");
    await expect(page.locator("#aviso-cookies")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-aviso", "");

    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveText("Pular para o conteúdo");
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveText("Ir para o aviso de cookies");
    await page.keyboard.press("Enter");
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.id ?? ""))
      .toBe("aviso-cookies");

    await page.getByRole("button", { name: "Aceitar" }).click();
    await expect(page.locator("#aviso-cookies")).toHaveCount(0);
    await expect(page.locator(".atalho-aviso-cookies")).toBeHidden();
    expect(
      await page.locator(".atalho-aviso-cookies").evaluate((el) => getComputedStyle(el).display),
    ).toBe("none");
  });
});
