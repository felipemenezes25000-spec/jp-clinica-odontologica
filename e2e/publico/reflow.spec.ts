/**
 * Reflow em 320 px — o equivalente a 400% de zoom numa janela de 1280 px
 * (WCAG 1.4.10): nada de rolagem horizontal e nada de texto cortado.
 *
 * ATENÇÃO À ARMADILHA. `styles.css` põe `overflow-x: hidden` no corpo da
 * página, e isso MASCARA vazamento: `document.body.scrollWidth` fica igual à
 * janela mesmo com um bloco largo demais, só que ele passa a ficar cortado
 * (conteúdo perdido) em vez de rolar. Por isso a medida aqui é por ELEMENTO:
 * a caixa de cada elemento visível contra a largura da janela, ignorando só o
 * que está dentro de um contêiner que recorta ou rola de propósito (carrossel,
 * faixa de convênios), onde o recorte é o desenho.
 *
 * Zoom de 200% (640 px de janela) entra nas mesmas rotas, com a mesma medida.
 */
import { expect, test, type Page } from "@playwright/test";

const ROTAS = [
  "/",
  "/#ligacao",
  "/tratamentos",
  "/tratamentos/ortodontia",
  "/tratamentos/implantes-dentarios",
  "/tratamentos/alinhadores-transparentes",
  "/implante-dentario",
  "/conteudo",
  "/conteudo/tratamento-de-canal",
  "/urgencia-odontologica",
  "/como-chegar",
  "/sobre",
  "/politica-de-privacidade",
];

type Excesso = { alvo: string; esquerda: number; direita: number };

async function medir(page: Page, largura: number) {
  return page.evaluate((w) => {
    const raiz = document.documentElement;
    const recorta = (el: Element): boolean => {
      for (let p = el.parentElement; p && p !== document.body && p !== raiz; p = p.parentElement) {
        const css = getComputedStyle(p);
        if (["hidden", "clip", "auto", "scroll"].includes(css.overflowX)) return true;
      }
      return false;
    };
    const vazando: Excesso[] = [];
    const cortados: string[] = [];
    for (const el of Array.from(document.body.querySelectorAll("*"))) {
      const css = getComputedStyle(el);
      if (css.display === "none" || css.visibility === "hidden" || css.position === "fixed")
        continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      // Atalhos sr-only (1 px, recortados) ficam fora da janela de propósito.
      if (r.width <= 2 && r.height <= 2) continue;
      if ((r.right > w + 1 || r.left < -1) && !recorta(el)) {
        vazando.push({
          alvo: `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)}`,
          esquerda: Math.round(r.left),
          direita: Math.round(r.right),
        });
      }
      // Texto cortado: algum nó de TEXTO passa da caixa que esconde o excesso.
      // Mede o retângulo do texto, não `scrollWidth`: efeitos decorativos
      // (brilho do botão, ícone deslocado) alargam o `scrollWidth` sem cortar
      // letra nenhuma.
      const recorte = css.overflowX === "hidden" || css.overflowX === "clip";
      if (recorte && css.textOverflow !== "ellipsis") {
        for (const n of Array.from(el.childNodes)) {
          if (n.nodeType !== Node.TEXT_NODE || (n.textContent ?? "").trim().length === 0) continue;
          const faixa = document.createRange();
          faixa.selectNodeContents(n);
          const t = faixa.getBoundingClientRect();
          if (t.right > r.right + 1 || t.left < r.left - 1) {
            cortados.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)}`);
            break;
          }
        }
      }
    }
    return {
      janela: window.innerWidth,
      raiz: raiz.scrollWidth,
      corpo: document.body.scrollWidth,
      vazando: vazando.slice(0, 8),
      cortados: cortados.slice(0, 8),
    };
  }, largura);
}

for (const largura of [320, 640]) {
  for (const rota of ROTAS) {
    test(`${rota} em ${String(largura)} px: sem rolagem horizontal nem texto cortado`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: largura, height: 700 });
      const resposta = await page.goto(rota);
      expect(resposta?.status(), rota).toBe(200);
      if (rota === "/#ligacao") await expect(page.locator("#form-retorno")).toBeVisible();
      await page.waitForLoadState("networkidle");
      await page.evaluate(async () => {
        const passo = Math.max(200, Math.floor(window.innerHeight * 0.8));
        for (let y = 0; y < document.documentElement.scrollHeight; y += passo) {
          window.scrollTo({ top: y, behavior: "instant" });
          await new Promise((r) => setTimeout(r, 40));
        }
        window.scrollTo({ top: 0, behavior: "instant" });
      });
      const m = await medir(page, largura);
      expect(m.raiz, "a raiz rola na horizontal").toBeLessThanOrEqual(m.janela);
      expect(m.corpo, "o corpo rola na horizontal").toBeLessThanOrEqual(m.janela);
      expect(m.vazando, `elementos fora da janela: ${JSON.stringify(m.vazando)}`).toEqual([]);
      expect(m.cortados, `texto cortado: ${m.cortados.join(", ")}`).toEqual([]);
    });
  }
}
