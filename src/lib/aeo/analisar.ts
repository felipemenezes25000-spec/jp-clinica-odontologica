/**
 * Análise de UMA resposta de mecanismo de IA, sem rede e sem efeito colateral.
 * Usada por scripts/monitor-aeo.mjs; separada para ser testada.
 *
 * Sem imports com "@/": o script a carrega direto pelo Node (type stripping).
 */
export type Analise = {
  marcaMencionada: boolean;
  siteCitado: boolean;
  urlsDaJp: string[];
  concorrentesMencionados: string[];
  urlsCitadas: string[];
};

const MARCA = /\bJP\s+Cl[ií]nica\b|jpclinicaodontologica/iu;
const DOMINIO = "jpclinicaodontologica.com.br";

export function analisarResposta(
  texto: string,
  urlsCitadas: readonly string[],
  concorrentes: readonly string[],
): Analise {
  const urls = [...new Set(urlsCitadas)];
  const daJp = urls.filter((u) => {
    try {
      return new URL(u).hostname.replace(/^www\./u, "") === DOMINIO;
    } catch {
      return false;
    }
  });
  const baixo = texto.toLowerCase();
  return {
    marcaMencionada: MARCA.test(texto),
    siteCitado: daJp.length > 0,
    urlsDaJp: daJp,
    concorrentesMencionados: concorrentes.filter((c) => {
      const chave = c.split(/\s+/u)[0]?.toLowerCase() ?? "";
      return chave.length >= 4 && baixo.includes(chave);
    }),
    urlsCitadas: urls,
  };
}
