/**
 * Análise PURA do HTML que o servidor entrega (sem JavaScript): lang, title,
 * description, H1, texto visível, canonical, og:*, twitter:*, BreadcrumbList e
 * integridade do grafo JSON-LD. Recebe texto, devolve problemas. Sem rede.
 *
 * Usada por scripts/auditar-seo.mjs (que carrega este arquivo direto pelo
 * Node, por type stripping: nada de "@/", enum ou parameter properties) e
 * testada em monitor.test.ts.
 *
 * O parsing NÃO depende da ordem dos atributos: `<meta content=".." name="..">`
 * vale tanto quanto `<meta name=".." content="..">`. As expressões antigas do
 * auditor exigiam `rel` antes de `href` e `name` antes de `content`, e uma
 * mudança de serialização geraria falso problema em silêncio.
 */

/** Limites do que o Google exibe (espelham src/lib/seo.ts). */
export const TITULO_MAX = 60;
export const DESCRICAO_FAIXA = { min: 110, max: 160 } as const;
/** Texto visível mínimo no HTML bruto: abaixo disso a página não é SSR de verdade. */
export const TEXTO_VISIVEL_MIN = 200;

export function decodificarEntidades(t: string): string {
  return t
    .replace(/&#x([0-9a-f]+);/giu, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/gu, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/gu, '"')
    .replace(/&apos;/gu, "'")
    .replace(/&lt;/gu, "<")
    .replace(/&gt;/gu, ">")
    .replace(/&nbsp;/gu, " ")
    .replace(/&amp;/gu, "&");
}

/** Atributos de uma tag, em minúsculas e sem depender da ordem. */
export function atributosDaTag(tag: string): Record<string, string> {
  const atributos: Record<string, string> = {};
  const abertura = /^<[a-zA-Z0-9]+/u.exec(tag)?.[0] ?? "";
  for (const m of tag
    .slice(abertura.length)
    .matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/gu)) {
    const nome = (m[1] ?? "").toLowerCase();
    if (!(nome in atributos)) atributos[nome] = decodificarEntidades(m[2] ?? m[3] ?? "");
  }
  return atributos;
}

/** `content` do primeiro `<meta name|property=chave>`; undefined se não houver. */
export function metaDoHtml(html: string, chave: string): string | undefined {
  for (const m of html.matchAll(/<meta\b[^>]*>/giu)) {
    const a = atributosDaTag(m[0]);
    if ((a["property"] === chave || a["name"] === chave) && a["content"] !== undefined)
      return a["content"];
  }
  return undefined;
}

/** `href` do primeiro `<link rel=...>` com o `rel` pedido. */
export function linkDoHtml(html: string, rel: string): string | undefined {
  for (const m of html.matchAll(/<link\b[^>]*>/giu)) {
    const a = atributosDaTag(m[0]);
    if ((a["rel"] ?? "").toLowerCase().split(/\s+/u).includes(rel)) return a["href"];
  }
  return undefined;
}

export function tituloDoHtml(html: string): string | undefined {
  const m = /<title\b[^>]*>([\s\S]*?)<\/title>/iu.exec(html);
  return m === null ? undefined : decodificarEntidades((m[1] ?? "").trim());
}

/** Texto visível do HTML bruto: sem script, style, comentário e tags. */
export function textoVisivel(html: string): string {
  const corpo = /<body\b[^>]*>([\s\S]*)/iu.exec(html)?.[1] ?? html;
  return decodificarEntidades(
    corpo
      .replace(/<!--[\s\S]*?-->/gu, " ")
      .replace(/<(script|style|template)\b[\s\S]*?<\/\1\s*>/giu, " ")
      .replace(/<[^>]*>/gu, " "),
  )
    .replace(/\s+/gu, " ")
    .trim();
}

/** Blocos application/ld+json já parseados; `invalidos` conta os que não são JSON. */
export function blocosJsonLd(html: string): { blocos: unknown[]; invalidos: number } {
  const blocos: unknown[] = [];
  let invalidos = 0;
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/giu)) {
    if (
      (atributosDaTag(`<script ${m[1] ?? ""}>`)["type"] ?? "").toLowerCase() !==
      "application/ld+json"
    )
      continue;
    try {
      blocos.push(JSON.parse(m[2] ?? ""));
    } catch {
      invalidos++;
    }
  }
  return { blocos, invalidos };
}

type Obj = Record<string, unknown>;

/** Percorre todo objeto de um JSON-LD (topo, listas, @graph e propriedades). */
function percorrer(no: unknown, visitar: (o: Obj) => void): void {
  if (Array.isArray(no)) {
    for (const n of no) percorrer(n, visitar);
    return;
  }
  if (no === null || typeof no !== "object") return;
  const o = no as Obj;
  visitar(o);
  for (const v of Object.values(o)) percorrer(v, visitar);
}

const temTipo = (o: Obj, tipo: string): boolean => {
  const t = o["@type"];
  return t === tipo || (Array.isArray(t) && t.includes(tipo));
};

/**
 * `@id` referenciados sem propriedades (`{"@id": "..."}`) que nenhum nó da
 * página define. Padrão: a página inteira (todos os blocos juntos, que é como o
 * Google funde o grafo). Com `isolado`, cada bloco é lido sozinho, como um
 * extrator que não junta os documentos.
 */
export function idsSoltos(
  blocos: readonly unknown[],
  opcoes: { isolado?: boolean } = {},
): string[] {
  const grupos = opcoes.isolado === true ? blocos.map((b) => [b]) : [[...blocos]];
  const soltos = new Set<string>();
  for (const grupo of grupos) {
    const definidos = new Set<string>();
    const referidos = new Set<string>();
    percorrer(grupo, (o) => {
      const id = o["@id"];
      if (typeof id !== "string") return;
      if (Object.keys(o).some((k) => k !== "@id" && k !== "@context")) definidos.add(id);
      else referidos.add(id);
    });
    for (const id of referidos) if (!definidos.has(id)) soltos.add(id);
  }
  return [...soltos].sort();
}

/** Mensagens do grafo JSON-LD de uma página (uma por @id solto). */
export function conferirGrafoJsonLd(html: string, rotulo: string): string[] {
  return idsSoltos(blocosJsonLd(html).blocos).map(
    (id) => `${rotulo}: JSON-LD referencia ${id} sem defini-lo na página`,
  );
}

const semBarraFinal = (u: string) => u.replace(/\/+$/u, "");

const urlDoItem = (item: unknown): string => {
  if (typeof item === "string") return item;
  if (item !== null && typeof item === "object") {
    const o = item as Obj;
    const v = o["@id"] ?? o["url"];
    if (typeof v === "string") return v;
  }
  return "";
};

/**
 * BreadcrumbList: 1º item = home, último = URL da página, posições 1..n sem
 * buracos. `exigido`: a rota precisa ter breadcrumb (as demais podem não ter,
 * mas, se tiverem, também são conferidas).
 */
export function conferirBreadcrumb(
  blocos: readonly unknown[],
  opcoes: { rotulo: string; url: string; exigido: boolean },
): string[] {
  const { rotulo, url, exigido } = opcoes;
  const listas: Obj[] = [];
  percorrer(blocos, (o) => {
    if (temTipo(o, "BreadcrumbList")) listas.push(o);
  });
  if (listas.length === 0) return exigido ? [`${rotulo}: sem BreadcrumbList no JSON-LD`] : [];
  const problemas: string[] = [];
  let origem = "";
  try {
    origem = new URL(url).origin;
  } catch {
    origem = "";
  }
  for (const lista of listas) {
    const itens = Array.isArray(lista["itemListElement"])
      ? (lista["itemListElement"] as Obj[])
      : [];
    if (itens.length === 0) {
      problemas.push(`${rotulo}: BreadcrumbList sem itens`);
      continue;
    }
    itens.forEach((it, i) => {
      if (Number(it["position"]) !== i + 1)
        problemas.push(
          `${rotulo}: BreadcrumbList com position ${String(it["position"])} no item ${String(i + 1)}`,
        );
    });
    const primeiro = urlDoItem(itens[0]?.["item"]);
    if (semBarraFinal(primeiro) !== semBarraFinal(`${origem}/`))
      problemas.push(`${rotulo}: 1º item do BreadcrumbList é ${primeiro}, esperado a home`);
    const ultimo = urlDoItem(itens.at(-1)?.["item"]);
    if (semBarraFinal(ultimo) !== semBarraFinal(url))
      problemas.push(`${rotulo}: último item do BreadcrumbList é ${ultimo}, esperado ${url}`);
  }
  return problemas;
}

export type ContextoDaPagina = {
  caminho: string;
  /** URL canônica esperada (a do sitemap). Sem ela, canonical/og/breadcrumb não são exigidos. */
  loc?: string;
  /** A página consta do sitemap: regras de indexação e de metadados sociais valem. */
  noSitemap: boolean;
  /** A rota precisa de BreadcrumbList (padrão: sim para páginas do sitemap, exceto a home). */
  exigeBreadcrumb?: boolean;
};

export type AnalisePagina = {
  problemas: string[];
  avisos: string[];
  /** og:image absoluta, para o monitor conferir que ela responde 200 image/*. */
  imagemSocial: string | null;
};

/**
 * Tudo o que dá para provar só com o HTML bruto de UMA página. As regras de
 * tamanho (title ≤ 60, description 110–160) são as de src/lib/seo.ts.
 */
export function analisarPagina(html: string, ctx: ContextoDaPagina): AnalisePagina {
  const { caminho } = ctx;
  const problemas: string[] = [];
  const avisos: string[] = [];
  const p = (msg: string) => problemas.push(`${caminho}: ${msg}`);

  const lang = /<html\b[^>]*>/iu.exec(html)?.[0];
  if ((lang === undefined ? undefined : atributosDaTag(lang)["lang"]) !== "pt-BR")
    p('sem <html lang="pt-BR">');

  const titulo = tituloDoHtml(html);
  if (titulo === undefined || titulo === "") p("sem <title>");
  else if (titulo.length > TITULO_MAX)
    p(`title com ${String(titulo.length)} caracteres (máximo ${String(TITULO_MAX)})`);

  const descricao = metaDoHtml(html, "description");
  if (descricao === undefined || descricao === "") p("sem meta description");
  else if (descricao.length < DESCRICAO_FAIXA.min || descricao.length > DESCRICAO_FAIXA.max)
    p(
      `description com ${String(descricao.length)} caracteres (faixa ${String(DESCRICAO_FAIXA.min)}-${String(DESCRICAO_FAIXA.max)})`,
    );

  const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1\s*>/giu)];
  if (h1s.length !== 1) p(`${String(h1s.length)} <h1>`);
  else if (textoVisivel(`<body>${h1s[0]?.[1] ?? ""}`) === "") p("<h1> vazio");

  const texto = textoVisivel(html);
  if (texto.length < TEXTO_VISIVEL_MIN)
    p(
      `só ${String(texto.length)} caracteres de texto visível no HTML bruto (mínimo ${String(TEXTO_VISIVEL_MIN)})`,
    );

  const { blocos, invalidos } = blocosJsonLd(html);
  if (invalidos > 0) p("JSON-LD inválido");

  let imagemSocial: string | null = null;
  const og = metaDoHtml(html, "og:image");
  if (og !== undefined && /^https:\/\//u.test(og)) imagemSocial = og;

  if (!ctx.noSitemap) {
    if (og === undefined) avisos.push(`${caminho}: sem og:image`);
    return { problemas, avisos, imagemSocial };
  }

  if (/^\s*noindex|[\s,]noindex/iu.test(metaDoHtml(html, "robots") ?? ""))
    p("noindex numa URL do sitemap");

  const canonical = linkDoHtml(html, "canonical");
  if (canonical === undefined || canonical === "") p("sem canonical");
  else if (!/^https:\/\//u.test(canonical)) p(`canonical não é absoluto https: ${canonical}`);
  else if (ctx.loc !== undefined && semBarraFinal(canonical) !== semBarraFinal(ctx.loc))
    p(`canonical é ${canonical}, esperado ${ctx.loc}`);

  // Metadados sociais.
  if (!metaDoHtml(html, "og:title")) p("sem og:title");
  if (!metaDoHtml(html, "og:description")) p("sem og:description");
  const ogUrl = metaDoHtml(html, "og:url");
  if (!ogUrl) p("sem og:url");
  else if (canonical && semBarraFinal(ogUrl) !== semBarraFinal(canonical))
    p(`og:url é ${ogUrl}, diferente do canonical ${canonical}`);
  if (og === undefined) p("sem og:image");
  else if (!/^https:\/\//u.test(og)) p(`og:image não é URL absoluta https: ${og}`);
  else {
    if (!/^\d+$/u.test(metaDoHtml(html, "og:image:width") ?? "")) p("og:image sem width");
    if (!/^\d+$/u.test(metaDoHtml(html, "og:image:height") ?? "")) p("og:image sem height");
    if (!metaDoHtml(html, "og:image:alt")) p("og:image sem alt");
  }
  if (!metaDoHtml(html, "twitter:card")) p("sem twitter:card");
  if (!metaDoHtml(html, "twitter:image")) p("sem twitter:image");

  if (ctx.loc !== undefined)
    problemas.push(
      ...conferirBreadcrumb(blocos, {
        rotulo: caminho,
        url: ctx.loc,
        exigido: ctx.exigeBreadcrumb ?? caminho !== "/",
      }),
    );

  return { problemas, avisos, imagemSocial };
}

/** O que a imagem social devolveu: 200 e content-type image/*. */
export function conferirImagemSocial(
  resposta: { status: number; tipo: string },
  rotulo: string,
): string[] {
  if (resposta.status !== 200)
    return [`${rotulo}: og:image respondeu HTTP ${String(resposta.status)}`];
  if (!/^image\//iu.test(resposta.tipo))
    return [`${rotulo}: og:image com content-type ${resposta.tipo || "ausente"}`];
  return [];
}

/**
 * Canonical e og:url de uma página aberta COM query de campanha: têm de ser os
 * da URL limpa, e a página não pode ganhar noindex por causa da query.
 */
export function conferirQueryDeCampanha(
  html: string,
  opcoes: { rotulo: string; urlLimpa: string },
): string[] {
  const { rotulo, urlLimpa } = opcoes;
  const problemas: string[] = [];
  const canonical = linkDoHtml(html, "canonical") ?? "";
  if (semBarraFinal(canonical) !== semBarraFinal(urlLimpa) || /[?#]/u.test(canonical))
    problemas.push(
      `${rotulo}: com query de campanha o canonical é "${canonical}", esperado ${urlLimpa}`,
    );
  const ogUrl = metaDoHtml(html, "og:url");
  if (
    ogUrl !== undefined &&
    (/[?#]/u.test(ogUrl) || semBarraFinal(ogUrl) !== semBarraFinal(urlLimpa))
  )
    problemas.push(`${rotulo}: com query de campanha o og:url é "${ogUrl}", esperado ${urlLimpa}`);
  if (/noindex/iu.test(metaDoHtml(html, "robots") ?? ""))
    problemas.push(`${rotulo}: com query de campanha a página ganhou noindex`);
  return problemas;
}
