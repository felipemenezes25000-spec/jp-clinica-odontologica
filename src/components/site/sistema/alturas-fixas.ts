/**
 * ALTURAS DO QUE FICA FIXO EMBAIXO — a faixa de cookies e a barra de contato
 * do celular.
 *
 * Antes, cada peça gravava a própria altura numa variável CSS no <html>
 * (`--altura-aviso`, `--altura-barra-cta`). Variável sem `@property` é
 * herdada: cada gravação na raiz obrigava o navegador a recalcular o estilo da
 * página inteira. No trace mobile de 04/12/2026 eram ~1.600 elementos e ~250 ms
 * (CPU 4x) logo na abertura, justamente quando a faixa de cookies aparece.
 *
 * Agora a altura passa por aqui e cada uma vai só aonde é lida:
 *  - `scroll-padding-bottom` do <html> (WCAG 2.4.11: o foco do teclado não
 *    fica escondido atrás do que é fixo) é gravado direto na raiz. Não é
 *    herdado, então só a raiz recalcula;
 *  - a barra e a pílula do CTA sobem pela altura da faixa de cookies: o
 *    FloatingCTA assina a altura do aviso e grava `--altura-aviso` só nelas.
 *
 * Sem dependência de React: as duas peças publicam de um ResizeObserver.
 */

export type AlturaFixa = "aviso" | "barraCta";

const alturas: Record<AlturaFixa, number> = { aviso: 0, barraCta: 0 };
const ouvintes = new Set<() => void>();

/** O respiro que o CSS também usa quando nada fixo está à vista. */
const RESPIRO_PX = 16;

function aplicarScrollPadding() {
  if (typeof document === "undefined") return;
  const raiz = document.documentElement;
  const total = alturas.aviso + alturas.barraCta;
  if (total === 0) raiz.style.removeProperty("scroll-padding-bottom");
  else raiz.style.scrollPaddingBottom = `${String(total + RESPIRO_PX)}px`;
}

/** Publica a altura (px) de uma peça; 0 quando ela sai de cena. */
export function publicarAltura(peca: AlturaFixa, px: number) {
  const valor = Math.max(0, Math.round(px));
  if (alturas[peca] === valor) return;
  alturas[peca] = valor;
  aplicarScrollPadding();
  ouvintes.forEach((f) => f());
}

export function alturaAtual(peca: AlturaFixa): number {
  return alturas[peca];
}

/** Avisa a cada mudança de qualquer altura. Devolve o cancelamento. */
export function assinarAlturas(f: () => void): () => void {
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
  };
}

/**
 * Altura da borda do elemento observado, lida do próprio ResizeObserver (sem
 * `offsetHeight`, que força layout no meio do script). Safari 13.1 a 15.3 não
 * têm `borderBoxSize`: aí vale a medida da caixa.
 */
export function alturaDaEntrada(
  entrada: Pick<ResizeObserverEntry, "target"> & {
    readonly borderBoxSize?: ResizeObserverEntry["borderBoxSize"] | undefined;
  },
): number {
  const caixa = entrada.borderBoxSize?.[0];
  if (caixa) return caixa.blockSize;
  return entrada.target.getBoundingClientRect().height;
}
