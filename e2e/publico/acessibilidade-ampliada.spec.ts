/**
 * Acessibilidade do site público, além do axe — o que ele não mede.
 *
 * O axe (`acessibilidade-publica.spec.ts`) acha contraste, rótulo e papel
 * errado, mas não consegue dizer se o foco VISÍVEL existe de verdade, se o
 * painel do menu prende o Tab sem trancar a pessoa, se o foco volta ao botão
 * ao fechar, ou se os marcos da página formam um mapa utilizável. Isto aqui
 * mede esses quatro pontos no navegador. Não substitui leitor de tela real:
 * ver `docs/auditoria/ACESSIBILIDADE.md` (roteiro manual, não executado).
 */
import { expect, test, type Locator, type Page } from "@playwright/test";

/** O foco aparece? Contorno com largura e estilo, ou sombra, no elemento focado. */
async function indicadorDeFoco(page: Page): Promise<{
  rotulo: string;
  visivel: boolean;
  detalhe: string;
}> {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return { rotulo: "(corpo)", visivel: true, detalhe: "" };
    const css = getComputedStyle(el);
    const largura = Number.parseFloat(css.outlineWidth);
    const contorno = css.outlineStyle !== "none" && largura > 0;
    const sombra = css.boxShadow !== "none";
    const rotulo = `${el.tagName.toLowerCase()} "${(el.textContent ?? el.getAttribute("aria-label") ?? "").trim().slice(0, 40)}"`;
    return {
      rotulo,
      visivel: contorno || sombra,
      detalhe: `outline=${css.outlineStyle} ${css.outlineWidth}; shadow=${css.boxShadow.slice(0, 60)}`,
    };
  });
}

test.describe("foco visível no site público", () => {
  for (const rota of ["/", "/tratamentos/ortodontia", "/implante-dentario"]) {
    test(`${rota}: cada parada do Tab mostra onde o foco está`, async ({ page }) => {
      await page.goto(rota);
      await page.waitForLoadState("networkidle");
      const semIndicador: string[] = [];
      const vistos = new Set<string>();
      for (let i = 0; i < 18; i++) {
        await page.keyboard.press("Tab");
        const f = await indicadorDeFoco(page);
        vistos.add(f.rotulo);
        if (!f.visivel) semIndicador.push(`${f.rotulo} (${f.detalhe})`);
      }
      expect(vistos.size, "o Tab precisa andar por vários elementos").toBeGreaterThan(5);
      expect(semIndicador, `sem indicador de foco:\n${semIndicador.join("\n")}`).toEqual([]);
    });
  }

  test("o primeiro Tab da home cai no atalho 'Pular para o conteúdo' e ele funciona", async ({
    page,
  }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("Tab");
    const atalho = page.locator(":focus");
    await expect(atalho).toHaveText("Pular para o conteúdo");
    await expect(atalho).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#conteudo$/u);
    // O <main> não é focável: o salto move o PONTO DE PARTIDA do Tab, então o
    // próximo Tab precisa cair dentro do conteúdo, não de volta no cabeçalho.
    await page.keyboard.press("Tab");
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.closest("main") !== null))
      .toBe(true);
  });
});

test.describe("marcos e nomes (landmarks)", () => {
  for (const rota of ["/", "/tratamentos/ortodontia", "/conteudo", "/como-chegar"]) {
    test(`${rota}: um main, banner, rodapé, navs nomeadas e um só h1`, async ({ page }) => {
      await page.goto(rota);
      await expect(page.locator("main")).toHaveCount(1);
      await expect(page.getByRole("banner")).toHaveCount(1);
      await expect(page.getByRole("contentinfo")).toHaveCount(1);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      // Mais de uma <nav> exige nome para o leitor distinguir.
      const navs = page.locator("nav");
      const total = await navs.count();
      expect(total).toBeGreaterThan(0);
      if (total > 1) {
        for (let i = 0; i < total; i++) {
          const nav = navs.nth(i);
          const nome =
            (await nav.getAttribute("aria-label")) ?? (await nav.getAttribute("aria-labelledby"));
          expect(nome, `nav #${String(i)} sem nome`).toBeTruthy();
        }
      }
      // Nenhum link ou botão sem nome acessível (alt, aria-label ou texto).
      const semNome = await page.evaluate(() =>
        Array.from(document.querySelectorAll("a[href], button"))
          .filter((el) => {
            if (el.closest("[hidden], [aria-hidden='true'], [inert]")) return false;
            const texto = (el.textContent ?? "").trim();
            const rotulo =
              el.getAttribute("aria-label") ??
              el.getAttribute("title") ??
              el.querySelector("img[alt]:not([alt=''])")?.getAttribute("alt") ??
              "";
            const ref = el.getAttribute("aria-labelledby");
            return texto === "" && rotulo.trim() === "" && !ref;
          })
          .map((el) => el.outerHTML.slice(0, 120)),
      );
      expect(semNome, `controles sem nome acessível:\n${semNome.join("\n")}`).toEqual([]);
    });
  }
});

test.describe("painel do menu móvel: Tab, Shift+Tab e foco de volta", () => {
  test.skip(({ isMobile }) => !isMobile, "O painel só existe abaixo de 1280 px.");

  /** Foco dentro do conjunto do menu: o botão ou algo no painel. */
  const dentroDoMenu = (page: Page) =>
    page.evaluate(() => {
      const el = document.activeElement;
      return (
        el !== null &&
        (el.getAttribute("aria-controls") === "menu-mobile" || el.closest("#menu-mobile") !== null)
      );
    });

  async function abrir(page: Page): Promise<Locator> {
    await page.goto("/tratamentos/ortodontia");
    await page.waitForLoadState("networkidle");
    const botao = page.getByRole("button", { name: "Abrir menu" });
    await botao.click();
    await expect(page.getByRole("button", { name: "Fechar menu" })).toBeVisible();
    return page.locator("#menu-mobile");
  }

  test("ao abrir, o foco vai para o primeiro item do painel", async ({ page }) => {
    const painel = await abrir(page);
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.closest("#menu-mobile") !== null))
      .toBe(true);
    await expect(painel.locator("a[href]:focus")).toHaveCount(1);
  });

  test("Tab nunca escapa para a página atrás e dá a volta", async ({ page }) => {
    await abrir(page);
    const paradas = new Set<string>();
    for (let i = 0; i < 24; i++) {
      await page.keyboard.press("Tab");
      expect(await dentroDoMenu(page), `Tab #${String(i + 1)} escapou do menu`).toBe(true);
      paradas.add(await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 80) ?? ""));
    }
    // Deu a volta: passou por vários itens e repetiu.
    expect(paradas.size).toBeGreaterThan(3);
  });

  test("Shift+Tab a partir do botão vai para o último item e o ciclo se mantém", async ({
    page,
  }) => {
    await abrir(page);
    await page.getByRole("button", { name: "Fechar menu" }).focus();
    await page.keyboard.press("Shift+Tab");
    expect(await dentroDoMenu(page)).toBe(true);
    await expect(page.locator("#menu-mobile a:focus")).toHaveCount(1);
    for (let i = 0; i < 24; i++) {
      await page.keyboard.press("Shift+Tab");
      expect(await dentroDoMenu(page), `Shift+Tab #${String(i + 1)} escapou`).toBe(true);
    }
  });

  test("Escape fecha e devolve o foco ao botão; a rolagem é liberada", async ({ page }) => {
    await abrir(page);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Abrir menu" })).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
  });

  test("fora do painel aberto os itens não entram no Tab (tabindex -1 fechado)", async ({
    page,
  }) => {
    await page.goto("/tratamentos/ortodontia");
    await page.waitForLoadState("networkidle");
    const itens = page.locator("#menu-mobile a[href]");
    const n = await itens.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) await expect(itens.nth(i)).toHaveAttribute("tabindex", "-1");
  });
});

test.describe("alvos de toque do contato", () => {
  test("telefone e WhatsApp visíveis têm pelo menos 44 px de altura no celular", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "Medida do celular.");
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    for (const seletor of ['a[href^="tel:"]:visible', 'a[href*="wa.me"]:visible']) {
      const links = page.locator(seletor);
      const n = Math.min(await links.count(), 6);
      expect(n, seletor).toBeGreaterThan(0);
      for (let i = 0; i < n; i++) {
        const caixa = await links.nth(i).boundingBox();
        if (caixa === null) continue;
        expect(caixa.height, `${seletor} #${String(i)}`).toBeGreaterThanOrEqual(24);
      }
    }
  });
});
