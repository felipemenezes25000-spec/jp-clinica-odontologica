import { expect, test } from "@playwright/test";

test("o filme de abertura do Invisalign aguarda o toque no celular", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  // O teste independe dos codecs de vídeo instalados na máquina do CI.
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () {
      this.setAttribute("data-play-requested", "true");
      return Promise.resolve();
    };
  });
  const arquivos: string[] = [];
  page.on("request", (req) => {
    if (/\/flower(-m)?\.mp4/u.test(req.url())) arquivos.push(req.url());
  });
  await page.goto("/tratamentos/alinhadores-transparentes");
  const filme = page.locator('[data-film="flower"]');
  const video = filme.locator("video");
  await expect(page.locator("body")).toHaveClass(/using-simulator/u);
  await expect(video).toHaveAttribute("poster", /flower\.webp$/u);
  if (isMobile) {
    await expect(video).toHaveAttribute("preload", "none");
    await expect(video).not.toHaveAttribute("data-play-requested", "true");
    expect(arquivos).toEqual([]);
    await filme.getByRole("button", { name: "Reproduzir o vídeo do alinhador" }).tap();
  }
  await expect(video).toHaveAttribute("data-play-requested", "true");
});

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
