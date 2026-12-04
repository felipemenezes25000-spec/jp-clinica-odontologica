/**
 * Seleção e validação do envio IndexNow, sem rede. Usado por
 * scripts/indexnow.mjs. Sem imports com "@/": o script carrega este arquivo
 * pelo Node (type stripping).
 *
 * O protocolo exige que TODA URL do lote seja do host declarado e que a chave
 * seja baixável em keyLocation; o lote tem teto de 10.000 URLs. Mandar o
 * sitemap inteiro a cada deploy só gera ruído: enviamos o que mudou.
 */
import { podeColetar, parsearRobots } from "./robots.ts";

export const SITE_INDEXNOW = "https://www.jpclinicaodontologica.com.br";
export const LIMITE_LOTE = 10_000;
/** Áreas internas: nunca vão a buscador, mesmo que alguém as ponha no sitemap. */
export const PREFIXOS_INTERNOS: readonly string[] = ["/rh", "/crc", "/api/"];

export type EntradaSitemap = { loc: string; lastmod: string | null };

const ENTIDADES: Readonly<Record<string, string>> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

export function decodificarEntidadesXml(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/giu, (todo, ent: string) => {
    if (ent.startsWith("#x") || ent.startsWith("#X")) {
      return String.fromCodePoint(Number.parseInt(ent.slice(2), 16));
    }
    if (ent.startsWith("#")) return String.fromCodePoint(Number(ent.slice(1)));
    return ENTIDADES[ent.toLowerCase()] ?? todo;
  });
}

export function lerSitemap(xml: string): EntradaSitemap[] {
  const saida: EntradaSitemap[] = [];
  for (const bloco of xml.matchAll(/<url>([\s\S]*?)<\/url>/gu)) {
    const corpo = bloco[1] ?? "";
    const loc = /<loc>\s*([^<]+?)\s*<\/loc>/u.exec(corpo)?.[1];
    if (loc === undefined) continue;
    const lastmod = /<lastmod>\s*([^<]+?)\s*<\/lastmod>/u.exec(corpo)?.[1] ?? null;
    saida.push({ loc: decodificarEntidadesXml(loc), lastmod });
  }
  return saida;
}

export type Descartada = { url: string; motivo: string };

export type OpcoesSelecao = {
  /** Data AAAA-MM-DD (ou ISO) a partir da qual o lastmod conta como alterado. */
  desde?: string;
  /** Lista explícita (URLs completas ou caminhos "/x"). */
  lista?: readonly string[];
  /** Reenvio total deliberado. */
  tudo?: boolean;
  /** Conteúdo de public/robots.txt, para respeitar o Disallow do próprio site. */
  robotsTexto?: string;
  site?: string;
};

export type Selecao = { enviar: string[]; descartadas: Descartada[]; truncadas: number };

function normalizarUrl(bruta: string, site: string): URL | null {
  try {
    const u = new URL(bruta.startsWith("/") ? `${site}${bruta}` : bruta);
    u.hash = "";
    return u;
  } catch {
    return null;
  }
}

export function selecionarUrls(entradas: readonly EntradaSitemap[], op: OpcoesSelecao): Selecao {
  const site = op.site ?? SITE_INDEXNOW;
  const hostOficial = new URL(site).host;
  const robots = op.robotsTexto === undefined ? null : parsearRobots(op.robotsTexto);
  const descartadas: Descartada[] = [];
  const vistos = new Set<string>();
  const enviar: string[] = [];

  const candidatas: EntradaSitemap[] =
    op.lista !== undefined ? op.lista.map((l) => ({ loc: l, lastmod: null })) : [...entradas];
  const desdeDia = op.desde === undefined ? null : op.desde.slice(0, 10);
  // Sem critério não há "alteradas" a enviar: devolve vazio em vez de listar
  // o sitemap inteiro como descarte (ruído que esconderia os descartes reais).
  if (op.lista === undefined && op.tudo !== true && desdeDia === null) {
    return { enviar: [], descartadas: [], truncadas: 0 };
  }

  for (const c of candidatas) {
    const u = normalizarUrl(c.loc, site);
    if (u === null) {
      descartadas.push({ url: c.loc, motivo: "URL inválida" });
      continue;
    }
    if (u.protocol !== "https:" || u.host !== hostOficial) {
      descartadas.push({ url: c.loc, motivo: `fora do host canônico (${hostOficial})` });
      continue;
    }
    const caminho = `${u.pathname}${u.search}`;
    const interno = PREFIXOS_INTERNOS.some((p) => {
      const base = p.replace(/\/$/u, "");
      return u.pathname === base || u.pathname.startsWith(`${base}/`);
    });
    if (interno) {
      descartadas.push({ url: c.loc, motivo: "área interna" });
      continue;
    }
    if (robots !== null && !podeColetar(robots, caminho, "indexnow").permitido) {
      descartadas.push({ url: c.loc, motivo: "bloqueada pelo robots.txt do site" });
      continue;
    }
    if (op.lista === undefined && op.tudo !== true && desdeDia !== null) {
      if (c.lastmod === null) {
        descartadas.push({
          url: c.loc,
          motivo: "sem lastmod no sitemap; não dá para saber se mudou",
        });
        continue;
      }
      if (c.lastmod.slice(0, 10) < desdeDia) continue; // inalterada: nem é descarte
    }
    const final = `${u.origin}${u.pathname}${u.search}`;
    if (vistos.has(final)) continue;
    vistos.add(final);
    enviar.push(final);
  }
  const truncadas = Math.max(0, enviar.length - LIMITE_LOTE);
  return { enviar: enviar.slice(0, LIMITE_LOTE), descartadas, truncadas };
}

export type CorpoIndexNow = {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
};

export function montarCorpo(
  chave: string,
  arquivoChave: string,
  urls: readonly string[],
  site: string = SITE_INDEXNOW,
): CorpoIndexNow {
  return {
    host: new URL(site).host,
    key: chave,
    keyLocation: `${site}/${arquivoChave}`,
    urlList: [...urls],
  };
}

/** Problemas do corpo; vazio = pode enviar. */
export function validarCorpo(c: CorpoIndexNow): string[] {
  const erros: string[] = [];
  if (!/^[A-Za-z0-9-]{8,128}$/u.test(c.key))
    erros.push("chave fora do formato (8–128 [A-Za-z0-9-])");
  try {
    if (new URL(c.keyLocation).host !== c.host) erros.push("keyLocation fora do host declarado");
  } catch {
    erros.push("keyLocation inválida");
  }
  if (c.urlList.length === 0) erros.push("lista de URLs vazia");
  if (c.urlList.length > LIMITE_LOTE) erros.push(`lote acima de ${String(LIMITE_LOTE)} URLs`);
  for (const u of c.urlList) {
    try {
      if (new URL(u).host !== c.host) erros.push(`URL fora do host: ${u}`);
    } catch {
      erros.push(`URL inválida: ${u}`);
    }
  }
  return erros;
}

/** Mensagem por status, para o operador saber a causa sem abrir a documentação. */
export function interpretarStatus(status: number): { ok: boolean; mensagem: string } {
  const causas: Readonly<Record<number, string>> = {
    200: "aceito",
    202: "aceito; a chave será validada depois",
    400: "requisição malformada",
    403: "chave inválida: o buscador não achou a chave em keyLocation",
    422: "URLs fora do host ou chave que não confere com o host",
    429: "muitas requisições; tente mais tarde",
  };
  return {
    ok: status === 200 || status === 202,
    mensagem: causas[status] ?? `status inesperado ${String(status)}`,
  };
}
