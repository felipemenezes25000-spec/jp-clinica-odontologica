import foto640 from "@/assets/consultorio-implantes-1-640.webp";
import foto720 from "@/assets/consultorio-implantes-1-720.webp";
import foto900 from "@/assets/consultorio-implantes-1-900.webp";
import foto1200 from "@/assets/consultorio-implantes-1.webp";

/**
 * A foto do topo da home — o LCP — em três larguras. Um lugar só, porque o
 * `<img>` (TopoHome) e o `<link rel=preload>` (routes/index.tsx) precisam
 * pedir EXATAMENTE o mesmo arquivo; se divergirem, o navegador baixa dois.
 *
 * Antes era um arquivo só de 1200 px (77 KB) para qualquer tela. Num celular
 * comum (412 px, densidade 1,75) a foto ocupa ~660 px: o de 900 px (46 KB)
 * bastava. Desde 04/12/2026 há o de 720 px (31 KB, PIL q78 a partir do de
 * 1200), que é o que esse celular pede: 15 KB a menos no LCP da home.
 */
export const FOTO_DO_TOPO = {
  src: foto1200,
  srcSet: `${foto640} 640w, ${foto720} 720w, ${foto900} 900w, ${foto1200} 1200w`,
  sizes: "(min-width: 1360px) 544px, (min-width: 1024px) 40vw, (min-width: 592px) 544px, 92vw",
};
