/**
 * Retrato de uma página PÚBLICA de concorrente: só metadados e hashes.
 * Sem imports com "@/": o script carrega este arquivo pelo Node.
 *
 * Três decisões que importam:
 * 1. Falha de leitura (403, erro de rede, robots negado, corpo vazio) NÃO é
 *    retrato: é LACUNA. O retrato antigo gravava o hash da string vazia e, na
 *    rodada seguinte, o site "mudava tudo" — ruído que parecia estratégia do
 *    concorrente.
 * 2. Guardamos hash por campo, nunca o texto de terceiros. O diff diz "título
 *    mudou (hash a→b)"; quem quiser ver o texto usa --texto, que só imprime.
 * 3. O hash do corpo é de conteúdo NORMALIZADO (sem dígitos), para contador,
 *    data e "15 vagas" não contarem como mudança.
 */
import { createHash } from "node:crypto";

export type RetratoOk = {
  estado: "ok";
  url: string;
  status: number;
  hashTitulo: string | null;
  hashDescricao: string | null;
  hashH1: string | null;
  hashH2: string | null;
  nH1: number;
  nH2: number;
  /** Vocabulário schema.org (Dentist, FAQPage…), não conteúdo de terceiros. */
  tiposJsonLd: string[];
  urlsNoSitemap: number | null;
  hashCorpo: string;
};

export type RetratoLacuna = {
  estado: "lacuna";
  url: string;
  status: number | null;
  motivoLacuna: string;
};

export type Retrato = RetratoOk | RetratoLacuna;

export type Mudanca = { campo: string; de: string | null; para: string | null };

const sha16 = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 16);

/** Tira dígitos (datas, contadores, preços) e espaços repetidos. */
export function normalizarCorpo(texto: string): string {
  return texto.toLowerCase().replace(/\d+/gu, "").replace(/\s+/gu, " ").trim();
}

/** Hash estável de 16 hex de um campo curto (título, descrição, H1…). */
export function hashCampo(valor: string): string {
  return sha16(valor.replace(/\s+/gu, " ").trim());
}

export const hashCorpo = (texto: string) => sha16(normalizarCorpo(texto));

/** Tira as tags até não sobrar nenhuma: uma passada só pode deixar uma tag remontada. */
function semTags(s: string): string {
  let atual = s;
  for (let antes = ""; antes !== atual;) {
    antes = atual;
    atual = atual.replace(/<[^>]*>/gu, "");
  }
  return atual;
}

const limpar = (s: string) => semTags(s).replace(/\s+/gu, " ").trim();

function pegar(html: string, re: RegExp): string[] {
  return [...html.matchAll(re)].map((m) => limpar(m[1] ?? ""));
}

/** Textos extraídos, só para --texto (saída do console, nunca gravada). */
export function extrairTextos(html: string) {
  return {
    titulo: pegar(html, /<title[^>]*>([\s\S]*?)<\/title>/gu)[0] ?? null,
    descricao: pegar(html, /<meta name="description" content="([^"]*)"/gu)[0] ?? null,
    h1: pegar(html, /<h1[^>]*>([\s\S]*?)<\/h1>/gu),
    h2: pegar(html, /<h2[^>]*>([\s\S]*?)<\/h2>/gu),
  };
}

export type EntradaRetrato = {
  url: string;
  status: number | null;
  /** Motivo de lacuna já conhecido antes de olhar o corpo. */
  lacuna?: string;
  html?: string;
  urlsNoSitemap?: number | null;
};

export function classificarRetrato(e: EntradaRetrato): Retrato {
  const lacuna = (motivoLacuna: string): RetratoLacuna => ({
    estado: "lacuna",
    url: e.url,
    status: e.status,
    motivoLacuna,
  });
  if (e.lacuna !== undefined) return lacuna(e.lacuna);
  if (e.status === null) return lacuna("erro de rede");
  if (e.status >= 400) return lacuna(`HTTP ${String(e.status)}`);
  const html = e.html ?? "";
  if (html.trim() === "") return lacuna("corpo vazio");

  const t = extrairTextos(html);
  const tipos = new Set<string>();
  for (const bloco of pegar(
    html,
    /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script[^>]*>/giu,
  )) {
    for (const m of bloco.matchAll(/"@type"\s*:\s*"([^"]+)"/gu)) tipos.add(m[1] ?? "");
  }
  const visivel = html
    .replace(
      // Fechamento com `[^>]*`: o navegador aceita `</script foo>` e quebra de
      // linha antes do `>` (alerta do CodeQL js/bad-tag-filter).
      /<script[\s\S]*?<\/script[^>]*>|<style[\s\S]*?<\/style[^>]*>|<noscript[\s\S]*?<\/noscript[^>]*>|<title[\s\S]*?<\/title[^>]*>|<h[12][\s\S]*?<\/h[12][^>]*>/giu,
      " ",
    )
    .replace(/<[^>]+>/gu, " ");
  // O corpo é hasheado SEM título, H1 e H2: esses têm hash próprio, e contá-los
  // de novo faria toda troca de H1 aparecer como duas mudanças.
  if (visivel.trim() === "" && t.h1.length === 0 && t.titulo === null) {
    return lacuna("corpo sem texto visível");
  }

  return {
    estado: "ok",
    url: e.url,
    status: e.status,
    hashTitulo: t.titulo === null || t.titulo === "" ? null : hashCampo(t.titulo),
    hashDescricao: t.descricao === null || t.descricao === "" ? null : hashCampo(t.descricao),
    hashH1: t.h1.length === 0 ? null : hashCampo(t.h1.join("\n")),
    hashH2: t.h2.length === 0 ? null : hashCampo(t.h2.join("\n")),
    nH1: t.h1.length,
    nH2: t.h2.length,
    tiposJsonLd: [...tipos].sort(),
    urlsNoSitemap: e.urlsNoSitemap ?? null,
    hashCorpo: hashCorpo(visivel),
  };
}

const CAMPOS: readonly { campo: string; ler: (r: RetratoOk) => string | null }[] = [
  { campo: "titulo", ler: (r) => r.hashTitulo },
  { campo: "descricao", ler: (r) => r.hashDescricao },
  { campo: "h1", ler: (r) => r.hashH1 },
  { campo: "h2", ler: (r) => r.hashH2 },
  { campo: "tiposJsonLd", ler: (r) => r.tiposJsonLd.join(",") },
  {
    campo: "urlsNoSitemap",
    ler: (r) => (r.urlsNoSitemap === null ? null : String(r.urlsNoSitemap)),
  },
  { campo: "corpo", ler: (r) => r.hashCorpo },
];

/**
 * Só compara ok × ok. Lacuna de qualquer lado não gera "mudou"; urlsNoSitemap
 * só compara quando os DOIS lados têm número (null × número não é mudança).
 */
export function compararRetratos(anterior: Retrato | null, atual: Retrato): Mudanca[] {
  if (anterior === null || anterior.estado !== "ok" || atual.estado !== "ok") return [];
  const saida: Mudanca[] = [];
  for (const { campo, ler } of CAMPOS) {
    const de = ler(anterior);
    const para = ler(atual);
    // Contagem do sitemap: null = não lida nesta rodada, e "não lida" não é mudança.
    if (campo === "urlsNoSitemap" && (de === null || para === null)) continue;
    if (de !== para) saida.push({ campo, de, para });
  }
  return saida;
}

export const descreverMudanca = (nome: string, m: Mudanca) =>
  `${nome}: ${m.campo} mudou (${m.de ?? "—"} → ${m.para ?? "—"})`;

export function cobertura(retratos: Readonly<Record<string, Retrato>>) {
  const todos = Object.values(retratos);
  const lidos = todos.filter((r) => r.estado === "ok").length;
  return { lidos, total: todos.length, texto: `${String(lidos)}/${String(todos.length)}` };
}

/**
 * Concorrentes em lacuna nas últimas `n` rodadas seguidas: pendência MANUAL
 * (abrir no navegador e olhar). Nunca resolver trocando User-Agent nem
 * contornando bloqueio.
 */
export function lacunasPersistentes(
  historico: readonly Readonly<Record<string, Retrato>>[],
  n = 3,
): string[] {
  const recentes = historico.slice(-n);
  if (recentes.length < n) return [];
  const nomes = Object.keys(recentes[recentes.length - 1] ?? {});
  return nomes.filter((nome) => recentes.every((r) => r[nome]?.estado === "lacuna"));
}
