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

/** Intenções de busca observáveis (vocabulário controlado; também usado na matriz). */
export const INTENCOES = [
  "familiar",
  "odontopediatria",
  "implantes",
  "protese",
  "ortodontia",
  "urgencia",
  "estetica",
] as const;
export type Intencao = (typeof INTENCOES)[number];

/** Sinais locais da página, só booleanos: não guardam o texto de terceiros. */
export type SinaisLocais = {
  telefone: boolean;
  endereco: boolean;
  cep: boolean;
  bairro: boolean;
};

/** Endereço comercial público lido da página (dado profissional, não de paciente). */
export type EnderecoPublico = { texto: string; fonte: "json-ld" | "texto" };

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
  // ---- Esquema 2 (ausente em retratos do esquema 1; leitura tolerante) ----
  /** Tudo aqui é OBSERVADO na página; inferência mora só na matriz, rotulada. */
  origem?: "observado";
  canonical?: string | null;
  metaRobots?: string | null;
  linksInternos?: number;
  linksExternos?: number;
  /** Intenções com termo no título, descrição, headings ou links da página. */
  servicos?: Intencao[];
  /** Intenções com URL no sitemap (pelo caminho da URL). */
  servicosNoSitemap?: Intencao[];
  sinaisLocais?: SinaisLocais;
  enderecoPublico?: EnderecoPublico | null;
  /** Maior <lastmod> do sitemap (AAAA-MM-DD). */
  sitemapLastmodMax?: string | null;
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
  /** URLs <loc> do sitemap (para serviços e lastmod); opcional. */
  sitemapLocs?: string[];
  sitemapLastmodMax?: string | null;
};

const semAcento = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/gu, "")
    .toLowerCase();

const TERMOS: Record<Intencao, RegExp> = {
  familiar: /clinico geral|clinica geral|familia|familiar|check-?up/u,
  odontopediatria: /odontopediatri|infantil|crianca|pediatric/u,
  implantes: /implante/u,
  protese: /protese|dentadura|coroa dentaria|ponte fixa/u,
  ortodontia: /ortodonti|aparelho|alinhador|invisalign/u,
  urgencia: /urgencia|emergencia|24 ?h|plantao|pronto.?atendimento/u,
  estetica: /estetic|clareamento|lentes? de contato|faceta|harmonizacao/u,
};

/** Intenções cujo termo aparece no texto (já sem acento e minúsculo). */
export function detectarIntencoes(textoNormalizado: string): Intencao[] {
  return INTENCOES.filter((i) => TERMOS[i].test(textoNormalizado));
}

const BAIRROS_REGIAO =
  /freguesia do o\b|brasilandia|casa verde|cachoeirinha|limao|pirituba|vila ramos|itaberaba|vila santa maria|lauzane|santana/u;

function hostSemWww(u: string, base: string): string | null {
  try {
    return new URL(u, base).hostname.replace(/^www\./u, "").toLowerCase();
  } catch {
    return null;
  }
}

function enderecoDoJsonLd(html: string): string | null {
  for (const bloco of html.matchAll(
    /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script[^>]*>/giu,
  )) {
    const rua = /"streetAddress"\s*:\s*"([^"]{3,120})"/u.exec(bloco[1] ?? "")?.[1];
    if (rua === undefined) continue;
    const cidade = /"addressLocality"\s*:\s*"([^"]{2,60})"/u.exec(bloco[1] ?? "")?.[1];
    const cepBruto = /"postalCode"\s*:\s*"([^"]{5,12})"/u.exec(bloco[1] ?? "")?.[1];
    // CEP de terceiro: tira espaços e só aceita o formato brasileiro; senão descarta.
    const cepLimpo = cepBruto?.replace(/\s+/gu, "");
    const cep = cepLimpo !== undefined && /^\d{5}-?\d{3}$/u.test(cepLimpo) ? cepLimpo : undefined;
    return [rua, cidade, cep].filter((x) => x !== undefined).join(", ");
  }
  return null;
}

const RE_ENDERECO_TEXTO =
  /\b(?:Av\.?|Avenida|Rua|R\.|Alameda|Travessa|Pra[çc]a)\s+[^<>\n,]{3,60},?\s*(?:n[º°o.]*\s*)?\d{1,5}\b/u;

/** Sinais locais e endereço públicos; nada de texto livre além do endereço. */
export function extrairSinaisLocais(html: string, visivel: string) {
  const texto = `${visivel} ${html.replace(/<[^>]+>/gu, " ")}`;
  const normal = semAcento(texto);
  const viaJson = enderecoDoJsonLd(html);
  const viaTexto = RE_ENDERECO_TEXTO.exec(visivel)?.[0]?.replace(/\s+/gu, " ").trim() ?? null;
  const sinais: SinaisLocais = {
    telefone:
      /href="tel:/iu.test(html) || /\(?\b\d{2}\)?[\s.-]?9?\d{4}[\s.-]?\d{4}\b/u.test(visivel),
    endereco: viaJson !== null || viaTexto !== null,
    cep: /\b\d{5}-\d{3}\b/u.test(texto),
    bairro: BAIRROS_REGIAO.test(normal),
  };
  const endereco: EnderecoPublico | null =
    viaJson !== null
      ? { texto: viaJson, fonte: "json-ld" }
      : viaTexto !== null
        ? { texto: viaTexto, fonte: "texto" }
        : null;
  return { sinais, endereco };
}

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

  const { sinais, endereco } = extrairSinaisLocais(html, visivel);
  const hrefs = [...html.matchAll(/<a\s[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/giu)];
  let internos = 0;
  let externos = 0;
  const hostBase = hostSemWww(e.url, e.url);
  for (const m of hrefs) {
    const h = m[1] ?? "";
    if (/^(#|mailto:|tel:|javascript:|whatsapp:)/iu.test(h)) continue;
    const alvo = hostSemWww(h, e.url);
    if (alvo === null) continue;
    if (alvo === hostBase) internos++;
    else externos++;
  }
  const canonical =
    /<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/iu.exec(html)?.[1] ??
    /<link[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["']/iu.exec(html)?.[1] ??
    null;
  const metaRobots =
    /<meta[^>]*name=["']robots["'][^>]*content=["']([^"']*)["']/iu.exec(html)?.[1] ?? null;
  // Termos só de título, descrição, headings e links (âncora e caminho).
  const baseServicos = semAcento(
    [
      t.titulo ?? "",
      t.descricao ?? "",
      ...t.h1,
      ...t.h2,
      ...[...html.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/giu)].map((m) => limpar(m[1] ?? "")),
      ...hrefs.map((m) => `${m[1] ?? ""} ${limpar(m[2] ?? "")}`),
    ].join(" | "),
  );
  const locs = e.sitemapLocs ?? [];
  const noSitemap = new Set<Intencao>();
  for (const loc of locs) {
    let caminho = loc;
    try {
      caminho = new URL(loc).pathname;
    } catch {
      /* usa o texto cru */
    }
    for (const i of detectarIntencoes(semAcento(caminho))) noSitemap.add(i);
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
    origem: "observado",
    canonical,
    metaRobots,
    linksInternos: internos,
    linksExternos: externos,
    servicos: detectarIntencoes(baseServicos),
    servicosNoSitemap: INTENCOES.filter((i) => noSitemap.has(i)),
    sinaisLocais: sinais,
    enderecoPublico: endereco,
    sitemapLastmodMax: e.sitemapLastmodMax ?? null,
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
  // Esquema 2: só compara quando os DOIS lados têm o campo (v1 não tem).
  { campo: "canonical", ler: (r) => r.canonical ?? null },
  { campo: "metaRobots", ler: (r) => r.metaRobots ?? null },
  { campo: "servicos", ler: (r) => (r.servicos === undefined ? null : r.servicos.join(",")) },
  {
    campo: "servicosNoSitemap",
    ler: (r) => (r.servicosNoSitemap === undefined ? null : r.servicosNoSitemap.join(",")),
  },
  { campo: "enderecoPublico", ler: (r) => r.enderecoPublico?.texto ?? null },
  {
    campo: "sinaisLocais",
    ler: (r) =>
      r.sinaisLocais === undefined
        ? null
        : Object.entries(r.sinaisLocais)
            .filter(([, v]) => v)
            .map(([k]) => k)
            .join(","),
  },
];

/** Campos do esquema 2: ausência em um dos lados = "não lida", nunca "mudou". */
const CAMPOS_V2 = new Set([
  "canonical",
  "metaRobots",
  "servicos",
  "servicosNoSitemap",
  "enderecoPublico",
  "sinaisLocais",
]);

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
    // Retrato v1 não tem os campos v2; v2 sem canonical/endereço também não vira "mudou"
    // quando o outro lado nunca lia o campo.
    if (CAMPOS_V2.has(campo) && (anterior.origem === undefined || atual.origem === undefined)) {
      continue;
    }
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
