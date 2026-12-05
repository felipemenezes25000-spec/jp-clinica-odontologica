/**
 * Agregação das linhas da API searchAnalytics.query. Sem imports com "@/".
 *
 * Regras de honestidade (por que existem):
 * - CTR e posição NUNCA são médias de médias: CTR = Σcliques / Σimpressões e
 *   a posição é ponderada pelas impressões.
 * - Sem impressões não há CTR nem posição: devolve null, não 0.
 * - A API omite as consultas anônimas. O total sem dimensão é MAIOR que a soma
 *   das linhas por consulta; a diferença é "oculta" e é reportada como
 *   limitação, nunca descartada nem somada a "não marca".
 */
import { classificarConsulta, consultaSensivel, type GrupoConsulta } from "./marca.ts";

export type LinhaApi = {
  keys?: string[];
  clicks: number;
  impressions: number;
  ctr?: number;
  position?: number;
};

export type Metricas = {
  cliques: number;
  impressoes: number;
  /** Σcliques / Σimpressões; null sem impressões. */
  ctr: number | null;
  /** Ponderada por impressões; null sem impressões. */
  posicaoMedia: number | null;
};

export function agregar(linhas: readonly LinhaApi[]): Metricas {
  let cliques = 0;
  let impressoes = 0;
  let pesoPosicao = 0;
  for (const l of linhas) {
    cliques += l.clicks;
    impressoes += l.impressions;
    pesoPosicao += (l.position ?? 0) * l.impressions;
  }
  return {
    cliques,
    impressoes,
    ctr: impressoes > 0 ? cliques / impressoes : null,
    posicaoMedia: impressoes > 0 ? pesoPosicao / impressoes : null,
  };
}

export type Ocultos = {
  cliques: number;
  impressoes: number;
  /** Fração das impressões totais que a API não detalhou por consulta. */
  fracaoImpressoes: number | null;
};

/** total (sem dimensão) − soma das linhas com consulta; nunca negativo. */
export function consultasOcultas(total: Metricas, visiveis: Metricas): Ocultos {
  const cliques = Math.max(0, total.cliques - visiveis.cliques);
  const impressoes = Math.max(0, total.impressoes - visiveis.impressoes);
  return {
    cliques,
    impressoes,
    fracaoImpressoes: total.impressoes > 0 ? impressoes / total.impressoes : null,
  };
}

export type PorGrupo = Record<GrupoConsulta, Metricas>;

/** Separa as linhas (keys[0] = consulta) por marca, homônimo e não marca. */
export function separarPorGrupo(linhas: readonly LinhaApi[]): PorGrupo {
  const grupos: Record<GrupoConsulta, LinhaApi[]> = { marca: [], homonimo: [], nao_marca: [] };
  for (const l of linhas) grupos[classificarConsulta(l.keys?.[0] ?? "")].push(l);
  return {
    marca: agregar(grupos.marca),
    homonimo: agregar(grupos.homonimo),
    nao_marca: agregar(grupos.nao_marca),
  };
}

export type ConsultaTop = {
  consulta: string;
  grupo: GrupoConsulta;
  cliques: number;
  impressoes: number;
  posicao: number | null;
};

/** Maiores consultas SEM as sensíveis; devolve também quantas foram descartadas. */
export function topConsultas(
  linhas: readonly LinhaApi[],
  limite = 15,
): { itens: ConsultaTop[]; descartadasPorPrivacidade: number } {
  let descartadas = 0;
  const itens: ConsultaTop[] = [];
  for (const l of linhas) {
    const q = l.keys?.[0] ?? "";
    if (q === "") continue;
    if (consultaSensivel(q)) {
      descartadas++;
      continue;
    }
    itens.push({
      consulta: q,
      grupo: classificarConsulta(q),
      cliques: l.clicks,
      impressoes: l.impressions,
      posicao: l.position ?? null,
    });
  }
  itens.sort((a, b) => b.cliques - a.cliques || b.impressoes - a.impressoes);
  return { itens: itens.slice(0, limite), descartadasPorPrivacidade: descartadas };
}

export type TipoDePagina =
  "home" | "tratamentos" | "urgencia" | "como_chegar" | "artigos" | "sobre" | "outras";

export const TIPOS_DE_PAGINA: readonly TipoDePagina[] = [
  "home",
  "tratamentos",
  "urgencia",
  "como_chegar",
  "artigos",
  "sobre",
  "outras",
];

export function tipoDaPagina(url: string): TipoDePagina {
  let caminho: string;
  try {
    caminho = new URL(url).pathname;
  } catch {
    caminho = url;
  }
  caminho = caminho.replace(/\/+$/u, "") || "/";
  if (caminho === "/") return "home";
  if (caminho === "/tratamentos" || caminho.startsWith("/tratamentos/")) return "tratamentos";
  if (caminho === "/urgencia-odontologica") return "urgencia";
  if (caminho === "/como-chegar") return "como_chegar";
  if (caminho === "/conteudo" || caminho.startsWith("/conteudo/")) return "artigos";
  if (caminho === "/sobre") return "sobre";
  return "outras";
}

function baldes(): Record<TipoDePagina, LinhaApi[]> {
  return Object.fromEntries(TIPOS_DE_PAGINA.map((t) => [t, [] as LinhaApi[]])) as Record<
    TipoDePagina,
    LinhaApi[]
  >;
}

/** Totais por tipo de página a partir das linhas [page]. */
export function porTipoDePagina(linhasPagina: readonly LinhaApi[]): Record<TipoDePagina, Metricas> {
  const b = baldes();
  for (const l of linhasPagina) b[tipoDaPagina(l.keys?.[0] ?? "")].push(l);
  return Object.fromEntries(TIPOS_DE_PAGINA.map((t) => [t, agregar(b[t])])) as Record<
    TipoDePagina,
    Metricas
  >;
}

/** Marca × não marca por tipo de página, a partir das linhas [page, query]. */
export function marcaPorTipoDePagina(
  linhasPaginaConsulta: readonly LinhaApi[],
): Record<TipoDePagina, PorGrupo> {
  const b = baldes();
  for (const l of linhasPaginaConsulta) {
    const [pagina = "", consulta = ""] = l.keys ?? [];
    b[tipoDaPagina(pagina)].push({ ...l, keys: [consulta] });
  }
  return Object.fromEntries(TIPOS_DE_PAGINA.map((t) => [t, separarPorGrupo(b[t])])) as Record<
    TipoDePagina,
    PorGrupo
  >;
}
