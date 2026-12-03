import foto640 from "@/assets/consultorio-implantes-1-640.webp";
import foto900 from "@/assets/consultorio-implantes-1-900.webp";
import foto1200 from "@/assets/consultorio-implantes-1.webp";

/**
 * A foto do topo da home — o LCP — em três larguras. Um lugar só, porque o
 * `<img>` (TopoHome) e o `<link rel=preload>` (routes/index.tsx) precisam
 * pedir EXATAMENTE o mesmo arquivo; se divergirem, o navegador baixa dois.
 *
 * Antes era um arquivo só de 1200 px (77 KB) para qualquer tela. Num celular
 * comum (412 px, densidade 1,75) a foto ocupa ~660 px: o de 900 px (46 KB)
 * basta.
 */
export const FOTO_DO_TOPO = {
  src: foto1200,
  srcSet: `${foto640} 640w, ${foto900} 900w, ${foto1200} 1200w`,
  sizes: "(min-width: 1024px) 40vw, 92vw",
};
