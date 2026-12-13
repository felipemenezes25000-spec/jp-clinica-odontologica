/**
 * "Reduzir movimento" no site público (WCAG 2.3.3 e 2.2.2).
 *
 * Com a preferência ligada, todo bloco que entra com animação
 * já está visível sem depender de rolagem nem de motor de movimento; nada
 * anima sozinho para sempre; nenhum vídeo toca sozinho. Sem a preferência,
 * toda animação que não termina precisa ter um controle de pausa na página.
 */
import { expect, test, type Page } from "@playwright/test";

const ROTAS = [
  "/",
  "/tratamentos/ortodontia",
  "/tratamentos/alinhadores-transparentes",
  "/conteudo",
  "/urgencia-odontologica",
  "/sobre",
];

// Os blocos que studio.js anima quando chegam à área visível e a abertura das páginas internas.
const BLOCOS = [
  "main > section",
  "main > div.wrap",
  ".artintro figure",
  ".iv-promo .iv-copy",
  ".collection .service",
  ".rail figure",
  ".gallery",
  ".featurepic",
  ".guidepromo .guidelink",
  "#fale",
  ".ways a",
  ".rooms .actions",
  ".prose > h2",
  ".photostrip button",
  ".routegrid > img",
  "[data-entra]",
  "[data-entra] [data-item]",
].join(", ");

/** Animações que não terminam e estão rodando agora. */
async function animacoesInfinitas(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => {
        if (a.playState !== "running") return false;
        const t = a.effect?.getComputedTiming();
        return t !== undefined && t.iterations === Infinity;
      })
      .map((a) => {
        const alvo = (a.effect as KeyframeEffect | null)?.target;
        const nome = a instanceof CSSAnimation ? a.animationName : "(waapi)";
        return `${alvo?.tagName.toLowerCase() ?? "?"}.${String(alvo?.className ?? "").slice(0, 40)} ${nome}`;
      }),
  );
}

async function rolarTudo(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const passo = Math.max(200, Math.floor(window.innerHeight * 0.8));
    for (let y = 0; y < document.documentElement.scrollHeight; y += passo) {
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 40));
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  });
}

test.describe("com reduzir movimento ligado", () => {
  test.use({ reducedMotion: "reduce" });

  for (const rota of ROTAS) {
    test(`${rota}: blocos visíveis, nada infinito, nenhum vídeo tocando`, async ({ page }) => {
      // O player pausa ao sair da tela. Observe também reproduções breves durante a rolagem.
      await page.addInitScript(() => {
        document.addEventListener(
          "play",
          (event) => {
            if (event.target instanceof HTMLVideoElement) event.target.dataset["tocou"] = "sim";
          },
          true,
        );
      });
      await page.goto(rota);
      await page.waitForLoadState("networkidle");
      // SEM rolar: com a preferência, o conteúdo não pode depender de rolagem para aparecer.
      const blocos = page.locator(BLOCOS);
      expect(await blocos.count()).toBeGreaterThan(0);
      const escondidos = await blocos.evaluateAll((elementos) =>
        elementos
          .filter((el) => {
            const css = getComputedStyle(el);
            return (
              Number.parseFloat(css.opacity) < 0.99 ||
              css.visibility === "hidden" ||
              css.display === "none"
            );
          })
          .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)}`),
      );
      expect(escondidos, `blocos que seguem transparentes: ${escondidos.join(", ")}`).toEqual([]);

      await rolarTudo(page);
      const infinitas = await animacoesInfinitas(page);
      expect(infinitas, `animação infinita com reduzir movimento: ${infinitas.join("; ")}`).toEqual(
        [],
      );

      const videos = await page.evaluate(() =>
        Array.from(document.querySelectorAll("video"))
          .filter((v) => v.dataset["tocou"] === "sim" || (!v.paused && !v.ended))
          .map((v) => v.currentSrc || v.src),
      );
      expect(videos, "vídeo tocando sozinho").toEqual([]);
    });
  }
});

test.describe("sem a preferência", () => {
  test.use({ reducedMotion: "no-preference" });

  for (const rota of ROTAS) {
    test(`${rota}: animação que não termina tem controle de pausa`, async ({ page }) => {
      await page.goto(rota);
      await page.waitForLoadState("networkidle");
      await rolarTudo(page);
      const infinitas = await animacoesInfinitas(page);
      if (infinitas.length === 0) return;
      const pausas = page.getByRole("button", { name: /paus|pause/iu });
      expect(
        await pausas.count(),
        `animações infinitas sem botão de pausa: ${infinitas.join("; ")}`,
      ).toBeGreaterThan(0);
    });
  }
});
