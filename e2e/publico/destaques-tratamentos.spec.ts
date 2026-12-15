import { expect, test } from "@playwright/test";

const destaques = [
  ["invisalign", "alinhadores-transparentes", /invisalign|alinhador/iu],
  ["clareamento", "clareamento-dental", /clareamento/iu],
  ["implante-3d", "implantes-dentarios", /implante/iu],
] as const;

test("a home liga cada destaque ao tratamento e mostra os três atalhos juntos no celular", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const nav = page.locator("nav.prioridades");
  await expect(nav.locator("a")).toHaveCount(3);
  for (const [id, slug] of destaques) {
    const link = `a[href="/tratamentos/${slug}"]`;
    await expect(nav.locator(link)).toHaveCount(1);
    await expect(page.locator(`#${id} ${link}`).first()).toBeVisible();
  }

  if (!isMobile) return;
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 700 });
    await nav.evaluate(async (el) => {
      await document.fonts.ready;
      el.scrollIntoView({ block: "center", behavior: "instant" });
    });
    expect(await nav.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    for (const [, slug, nome] of destaques) {
      const atalho = nav.getByRole("link", { name: nome });
      await expect(atalho).toHaveAttribute("href", `/tratamentos/${slug}`);
      await expect(atalho).toBeInViewport({ ratio: 1 });
      const caixa = await atalho.evaluate((el) => ({
        texto: (el as HTMLElement).innerText,
        altura: el.getBoundingClientRect().height,
        excesso: Math.max(el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight),
      }));
      expect(caixa.texto, slug).toMatch(nome);
      expect(caixa.altura, slug).toBeGreaterThanOrEqual(44);
      expect(caixa.excesso, slug).toBeLessThanOrEqual(1);
    }
  }
});
