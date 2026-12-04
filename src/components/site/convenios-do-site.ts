import { CONVENIOS_SITE, CONVENIOS_SITE_POR_EXTENSO } from "@/lib/jp";

/**
 * Os convênios publicados no site moram em `jp.ts` (`CONVENIOS_SITE`), junto da
 * FAQ do site que os cita. Aqui ficam os nomes que as seções já importavam e a
 * varredura das logos locais.
 */
export { CONVENIOS_SITE };
export const CONVENIOS_POR_EXTENSO_SITE = CONVENIOS_SITE_POR_EXTENSO;

/**
 * Logos locais, quando existirem: `src/assets/convenios/<slug>.svg|png|webp`.
 * Sem arquivo, quem usa desenha o nome em texto no lugar.
 */
const LOGOS = import.meta.glob<string>("../../assets/convenios/*.{svg,png,webp}", {
  eager: true,
  import: "default",
  query: "?url",
});

/**
 * Tamanho intrínseco de cada logo (largura × altura, do viewBox do SVG ou do
 * cabeçalho do WebP). Vai para os atributos width/height do <img>: sem eles o
 * navegador só sabe a largura depois de baixar a imagem e a faixa pula (CLS).
 * convenios-do-site.test.ts confere contra os arquivos.
 */
export const TAMANHO_DA_LOGO: Readonly<Record<string, readonly [number, number]>> = {
  bradesco: [1775.3, 412.6],
  "dental-par": [168, 33],
  "odonto-empresas": [40, 40],
  odontoprev: [192, 33],
  "porto-seguro": [140, 32],
  "rede-brazil-dental": [624.6, 379],
  "sempre-odonto": [536, 120],
  sulamerica: [451, 120],
};

export function logoDoConvenio(slug: string): string | undefined {
  const chave = Object.keys(LOGOS).find((k) => k.replace(/^.*\/|\.[a-z]+$/g, "") === slug);
  return chave === undefined ? undefined : LOGOS[chave];
}
