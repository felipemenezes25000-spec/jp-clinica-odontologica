/**
 * Coleta educada de UMA página pública de concorrente, com `fetch` e pausa
 * injetáveis (o teste simula robots, redirecionamentos e corpo gigante sem rede).
 * Sem imports com "@/": o script carrega este arquivo pelo Node.
 *
 * Regras:
 * - robots.txt primeiro (RFC 9309); indisponível, 401/403/429 ou 5xx = NÃO coletar.
 * - Cada salto de redirecionamento é conferido contra o robots do host e contra
 *   o escopo (mesmo host; mesmo caminho da unidade, salvo barra final).
 * - Pausa mínima de 1 s entre requisições, ou o Crawl-delay do grupo, se maior.
 * - Corpo lido com teto de bytes (robots 500 KiB, HTML 2 MiB).
 */
import {
  ErroFatalCredencial,
  MAX_BYTES_HTML,
  STATUS_TRANSITORIOS,
  buscarComRetry,
  lerTextoLimitado,
} from "./http.ts";
import {
  MAX_BYTES_ROBOTS,
  MAX_SALTOS_ROBOTS,
  atrasoDoGrupo,
  mesmoSiteRobots,
  motivoRobotsIndisponivel,
  parsearRobots,
  podeColetar,
  politicaPorStatus,
  type Robots,
} from "./robots.ts";
import { classificarRetrato, type Retrato } from "./retrato.ts";

// 3xx e 4xx chegam como Response, exceto os transitórios: esses precisam do retry.
const STATUS_LIDOS = Array.from({ length: 200 }, (_, i) => 300 + i).filter(
  (s) => !STATUS_TRANSITORIOS.includes(s),
);

export const PAUSA_MINIMA_MS = 1000;
/** Crawl-delay acima disto vira lacuna: o site pede um ritmo que não vale a rodada. */
export const ATRASO_MAXIMO_S = 60;
export const MAX_SALTOS_PAGINA = 3;

export type OpcoesColeta = {
  agente: string;
  fetchImpl?: typeof fetch;
  pausa?: (ms: number) => Promise<void>;
  /** Retry curto (teste usa 1 para não esperar backoff). */
  tentativas?: number;
};

type Lido = {
  status: number | null;
  corpo: string;
  erro?: string;
  truncado?: boolean;
  urlFinal?: string;
};

const semBarraFinal = (p: string) => (p.length > 1 ? p.replace(/\/+$/u, "") : p).toLowerCase();

/**
 * GET que só segue redirecionamento para o MESMO host. Para o robots.txt
 * (`robots: true`) segue até 5 saltos e aceita apex <-> www. Com `regras`, cada
 * destino é conferido contra o robots antes de ser requisitado.
 */
export async function lerUrl(
  url: string,
  o: OpcoesColeta,
  ext: { robots?: boolean; regras?: Robots; maxBytes: number },
): Promise<Lido> {
  let atual = url;
  const maxSaltos = ext.robots === true ? MAX_SALTOS_ROBOTS : MAX_SALTOS_PAGINA;
  for (let salto = 0; salto <= maxSaltos; salto++) {
    let r: Response;
    try {
      r = await buscarComRetry(
        atual,
        { headers: { "user-agent": o.agente }, redirect: "manual" },
        {
          tentativas: o.tentativas ?? 2,
          baseMs: 5000,
          maxMs: 30_000,
          timeoutMs: 20_000,
          aceitarStatus: STATUS_LIDOS,
          statusFatais: [],
          ...(o.fetchImpl === undefined ? {} : { fetchImpl: o.fetchImpl }),
          ...(o.pausa === undefined ? {} : { dormir: o.pausa }),
        },
      );
    } catch (e) {
      const err = e as { status?: unknown; message?: unknown };
      if (e instanceof ErroFatalCredencial) return { status: e.status, corpo: "" };
      return {
        status: typeof err.status === "number" ? err.status : null,
        corpo: "",
        erro: String(err.message ?? e).slice(0, 80),
      };
    }
    if (r.status >= 300 && r.status < 400) {
      const destino = r.headers.get("location");
      if (destino === null || destino === "") {
        return { status: r.status, corpo: "", erro: "redirecionamento sem destino" };
      }
      let novo: URL;
      try {
        novo = new URL(destino, atual);
      } catch {
        return { status: r.status, corpo: "", erro: "redirecionamento com destino inválido" };
      }
      const mesmo =
        ext.robots === true
          ? mesmoSiteRobots(url, novo.href)
          : novo.host === new URL(url).host && novo.protocol === "https:";
      if (!mesmo) return { status: r.status, corpo: "", erro: "redirecionamento para outro host" };
      if (
        ext.regras !== undefined &&
        !podeColetar(ext.regras, `${novo.pathname}${novo.search}`).permitido
      ) {
        return {
          status: r.status,
          corpo: "",
          erro: "robots.txt não permite o destino do redirecionamento",
        };
      }
      atual = novo.href;
      continue;
    }
    if (!r.ok) return { status: r.status, corpo: "", urlFinal: atual };
    const { texto, truncado } = await lerTextoLimitado(r, ext.maxBytes);
    return { status: r.status, corpo: texto, truncado, urlFinal: atual };
  }
  return { status: null, corpo: "", erro: "redirecionamentos demais" };
}

const MAX_LOCS = 5000;

/** <loc> e maior <lastmod> (AAAA-MM-DD) de um sitemap; só datas e URLs, nenhum texto. */
export function lerSitemap(xml: string): { locs: string[]; lastmodMax: string | null } {
  const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/giu)]
    .slice(0, MAX_LOCS)
    .map((m) => m[1] ?? "");
  const datas = [...xml.matchAll(/<lastmod>\s*(\d{4}-\d{2}-\d{2})/giu)].map((m) => m[1] ?? "");
  return { locs, lastmodMax: datas.length === 0 ? null : (datas.sort()[datas.length - 1] ?? null) };
}

export type ResultadoColeta = {
  retrato: Retrato;
  html: string | null;
  /** Observações operacionais (corpo truncado, Crawl-delay aplicado). */
  notas: string[];
};

export async function coletarConcorrente(url: string, o: OpcoesColeta): Promise<ResultadoColeta> {
  const pausa = o.pausa ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const u = new URL(url);
  const caminho = `${u.pathname}${u.search}`;
  const notas: string[] = [];
  const lacuna = (motivo: string, status: number | null = null): ResultadoColeta => ({
    retrato: classificarRetrato({ url, status, lacuna: motivo }),
    html: null,
    notas,
  });

  const robots = await lerUrl(`${u.origin}/robots.txt`, o, {
    robots: true,
    maxBytes: MAX_BYTES_ROBOTS,
  });
  const politica = politicaPorStatus(robots.status);
  if (politica === "bloqueado") {
    return lacuna(motivoRobotsIndisponivel(robots.status, robots.erro), robots.status);
  }
  const regras: Robots =
    politica === "aplicar" ? parsearRobots(robots.corpo) : { grupos: [], sitemaps: [] };
  if (robots.truncado === true) notas.push("robots.txt lido só até 500 KiB");
  if (!podeColetar(regras, caminho).permitido) return lacuna("robots.txt não permite");

  const atraso = atrasoDoGrupo(regras);
  if (atraso > ATRASO_MAXIMO_S) {
    return lacuna(
      `robots.txt pede Crawl-delay de ${String(atraso)} s (acima de ${String(ATRASO_MAXIMO_S)} s); não coletar`,
    );
  }
  const espera = Math.max(PAUSA_MINIMA_MS, atraso * 1000);
  if (atraso > 0) notas.push(`Crawl-delay de ${String(atraso)} s aplicado`);

  await pausa(espera);
  const pagina = await lerUrl(url, o, { regras, maxBytes: MAX_BYTES_HTML });
  if (pagina.truncado === true) notas.push("HTML lido só até 2 MiB");
  if (pagina.erro !== undefined) return lacuna(pagina.erro, pagina.status);
  if (pagina.urlFinal !== undefined) {
    const f = new URL(pagina.urlFinal);
    if (semBarraFinal(f.pathname) !== semBarraFinal(u.pathname)) {
      return lacuna(
        `redirecionou para outro caminho (${f.pathname}); conferir se ainda é a página da unidade`,
        pagina.status,
      );
    }
  }

  let urlsNoSitemap: number | null = null;
  let sitemapLocs: string[] = [];
  let sitemapLastmodMax: string | null = null;
  const sm = regras.sitemaps[0];
  if (pagina.corpo !== "" && sm !== undefined) {
    let su: URL | null = null;
    try {
      su = new URL(sm, u.origin);
    } catch {
      su = null;
    }
    if (
      su !== null &&
      su.host === u.host &&
      podeColetar(regras, `${su.pathname}${su.search}`).permitido
    ) {
      await pausa(espera);
      const lido = await lerUrl(su.href, o, { regras, maxBytes: MAX_BYTES_HTML });
      if (lido.corpo !== "") {
        const s = lerSitemap(lido.corpo);
        urlsNoSitemap = s.locs.length;
        // Sitemap de rede traz as páginas de TODAS as unidades: só entram as URLs
        // sob o caminho da unidade, senão o serviço de outro bairro seria atribuído a esta.
        const prefixo = semBarraFinal(u.pathname);
        sitemapLocs = s.locs.filter((loc) => {
          try {
            const c = semBarraFinal(new URL(loc).pathname);
            return prefixo !== "/" && c.startsWith(`${prefixo}/`);
          } catch {
            return false;
          }
        });
        sitemapLastmodMax = s.lastmodMax;
      }
    }
  }
  const retrato = classificarRetrato({
    url,
    status: pagina.status,
    html: pagina.corpo,
    urlsNoSitemap,
    sitemapLocs,
    sitemapLastmodMax,
  });
  return { retrato, html: retrato.estado === "ok" ? pagina.corpo : null, notas };
}
