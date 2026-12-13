/**
 * Verificações PURAS do monitor de produção: recebem texto/cabeçalhos já
 * baixados e devolvem a lista de problemas. Sem rede, sem relógio.
 *
 * Sem imports com "@/": scripts/verificar-producao.mjs carrega estes arquivos
 * direto pelo Node (type stripping), como já faz scripts/monitor-aeo.mjs.
 * Só sintaxe apagável (nada de enum nem de parameter properties).
 *
 * A fonte de verdade das URLs é o próprio public/sitemap.xml PUBLICADO: o
 * monitor lê o que o robô de busca lê, em vez de uma lista própria que ficaria
 * velha no dia em que sair o 6º artigo.
 */

export type Cabecalhos = { get(nome: string): string | null };

/** Título fixo da issue: é a chave de deduplicação (uma issue aberta por vez). */
export const TITULO_ISSUE = "Monitor de produção: o site apresentou falhas";
export const ROTULO_ISSUE = "monitor-producao";

export function extrairLocs(xml: string): string[] {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gu)].map((m) => m[1] ?? "");
}

/** Caminho sem barra final ("/" fica "/"); string vazia se a URL for inválida. */
export function caminhoDe(url: string): string {
  try {
    const { pathname } = new URL(url);
    return pathname.replace(/\/+$/u, "") || "/";
  } catch {
    return "";
  }
}

export function conferirSitemap(xml: string): { locs: string[]; problemas: string[] } {
  const problemas: string[] = [];
  const locs = extrairLocs(xml);
  if (locs.length === 0) return { locs, problemas: ["sitemap.xml sem nenhuma <loc>"] };
  if (new Set(locs).size !== locs.length) problemas.push("sitemap.xml com URL repetida");
  const validas = locs.filter((l) => caminhoDe(l) !== "");
  for (const l of locs)
    if (!validas.includes(l)) problemas.push(`sitemap.xml com URL inválida: ${l}`);
  const origem = validas[0] === undefined ? "" : new URL(validas[0]).origin;
  for (const l of validas)
    if (new URL(l).origin !== origem) problemas.push(`sitemap.xml mistura domínios: ${l}`);
  const caminhos = validas.map(caminhoDe);
  if (!caminhos.includes("/")) problemas.push("sitemap.xml sem a home");
  // A biblioteca editorial é o que o dono quer ranquear: se /conteudo ou todos
  // os artigos sumirem do sitemap, o job não pode passar verde.
  if (!caminhos.includes("/conteudo")) problemas.push("sitemap.xml sem /conteudo");
  if (!caminhos.some((c) => c.startsWith("/conteudo/")))
    problemas.push("sitemap.xml sem nenhum artigo em /conteudo/<slug>");
  if (!caminhos.some((c) => c.startsWith("/tratamentos/")))
    problemas.push("sitemap.xml sem nenhum tratamento");
  return { locs, problemas };
}

export function conferirRobots(txt: string): string[] {
  const problemas: string[] = [];
  if (!/^Sitemap:\s*https:\/\/\S+\/sitemap\.xml\s*$/imu.test(txt))
    problemas.push("robots.txt sem linha Sitemap apontando para /sitemap.xml");
  // `Disallow: /` sozinho na linha (bloco global ou de qualquer robô) tira o
  // site do índice; /rh e /api/ são permitidos e não casam (têm mais texto).
  if (/^Disallow:\s*\/\s*$/imu.test(txt))
    problemas.push("robots.txt com Disallow: / (bloqueia o site)");
  return problemas;
}

/** O TXT aceita uma URL absoluta por linha e precisa conter a mesma lista pública do XML. */
export function conferirSitemapTexto(texto: string, locs: readonly string[]): string[] {
  const linhas = texto.replace(/\r?\n$/u, "").split(/\r?\n/u);
  const urls = new Set(linhas);
  if (
    linhas.length !== locs.length ||
    urls.size !== locs.length ||
    locs.some((url) => !urls.has(url))
  ) {
    return ["sitemap.txt diverge das URLs canônicas do sitemap.xml"];
  }
  return [];
}

/** Escapa texto para uso literal dentro de uma RegExp. */
const escaparRe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");

/** A URL aparece no texto como link inteiro (e não como prefixo de outro caminho). */
function citaUrl(txt: string, url: string): boolean {
  return new RegExp(`${escaparRe(url)}(?![A-Za-z0-9/_-])`, "u").test(txt);
}

/**
 * Todas as URLs públicas do sitemap (home, tratamentos, artigos E as
 * institucionais: /sobre, /como-chegar, /urgencia-odontologica...) precisam
 * estar listadas no llms.txt. A home aceita com ou sem a barra final.
 */
export function conferirLlms(txt: string, locs: readonly string[], rotulo = "llms.txt"): string[] {
  const problemas: string[] = [];
  if (txt.trim() === "") return [`${rotulo} vazio`];
  for (const l of locs) {
    const c = caminhoDe(l);
    if (c === "") continue;
    const achou = citaUrl(txt, l) || (c === "/" && citaUrl(txt, l.replace(/\/+$/u, "")));
    if (!achou) problemas.push(`${rotulo} não lista ${c}`);
  }
  return problemas;
}

/** Caminhos que nunca podem aparecer em sitemap, llms*.txt nem em índice público. */
const CAMINHO_PRIVADO = /^\/(rh|crc[\w-]*|api|admin|login|trabalhe-conosco)(\/|$)/u;

/**
 * Nenhuma URL privada (/rh, /crc*, /api, /admin, /login, /trabalhe-conosco) e
 * nenhum host *.vercel.app em sitemap.xml, llms.txt ou llms-full.txt: esses
 * arquivos são o que robôs e LLMs leem como "lista do que é público".
 */
export function conferirUrlsPrivadas(texto: string, rotulo: string): string[] {
  const problemas = new Set<string>();
  for (const m of texto.matchAll(/https?:\/\/[^\s<>"')\]]+/gu)) {
    let url: URL;
    try {
      url = new URL(m[0]);
    } catch {
      continue;
    }
    if (url.hostname === "vercel.app" || url.hostname.endsWith(".vercel.app"))
      problemas.add(`${rotulo}: URL em host *.vercel.app (${url.hostname})`);
    if (CAMINHO_PRIVADO.test(url.pathname))
      problemas.add(`${rotulo}: URL privada listada (${url.pathname})`);
  }
  return [...problemas];
}

/**
 * X-Robots-Tag: `noindex` esperado (llms-full.txt e *.vercel.app, de
 * propósito) ou proibido (páginas do sitemap e llms.txt).
 */
export function conferirXRobots(
  h: Cabecalhos,
  opcoes: { rotulo: string; noindex: boolean },
): string[] {
  const tem = /\bnoindex\b/iu.test(h.get("x-robots-tag") ?? "");
  if (opcoes.noindex && !tem) return [`${opcoes.rotulo}: sem X-Robots-Tag: noindex`];
  if (!opcoes.noindex && tem)
    return [`${opcoes.rotulo}: X-Robots-Tag com noindex numa URL que deve ser indexável`];
  return [];
}

/**
 * Rotas públicas que o servidor NÃO guarda na borda (vagas mudam). Todas as
 * outras páginas do sitemap entram em ROTAS_CACHEAVEIS de src/server.ts (um
 * teste amarra as duas listas).
 */
const SEM_CACHE_DE_BORDA = new Set(["/carreiras"]);

export const ehRotaCacheavel = (caminho: string): boolean => !SEM_CACHE_DE_BORDA.has(caminho);

/**
 * Cache-Control das páginas públicas: `public`, sem private/no-store, e com
 * s-maxage OU o cabeçalho X-Vercel-Cache (a Vercel remove o s-maxage ao
 * responder ao visitante, mas deixa a marca da borda). Uma resposta que NÃO
 * deve ir para a borda (404, /carreiras) não pode sair com s-maxage nem SWR.
 */
export function conferirCache(
  h: Cabecalhos,
  opcoes: { rotulo: string; cacheavel: boolean },
): string[] {
  const cc = (h.get("cache-control") ?? "").toLowerCase();
  const borda = (h.get("x-vercel-cache") ?? "") !== "";
  if (!opcoes.cacheavel) {
    if (/s-maxage=\d*[1-9]|stale-while-revalidate/u.test(cc))
      return [`${opcoes.rotulo}: resposta fora da borda saiu com Cache-Control: ${cc}`];
    return [];
  }
  if (!/\bpublic\b/u.test(cc) || /\b(private|no-store|no-cache)\b/u.test(cc))
    return [`${opcoes.rotulo}: Cache-Control não é público (${cc || "ausente"})`];
  if (!/s-maxage=\d*[1-9]/u.test(cc) && !borda)
    return [`${opcoes.rotulo}: sem s-maxage nem X-Vercel-Cache (página fora da borda)`];
  return [];
}

/** Um salto da cadeia de redirecionamento. */
export type SaltoHttp = { url: string; status: number; location: string | null };

/**
 * apex→www: a cadeia que começa no apex (http ou https) tem de terminar em
 * `destino` (https://www...), com saltos permanentes (301/308) e `Location`
 * absoluto.
 */
export function conferirCadeiaParaWww(
  cadeia: readonly SaltoHttp[],
  opcoes: { rotulo: string; destino: string },
): string[] {
  const { rotulo, destino } = opcoes;
  const ultimo = cadeia.at(-1);
  if (ultimo === undefined) return [`${rotulo}: sem resposta`];
  const saltos = cadeia.filter((s) => s.location !== null);
  if (saltos.length === 0)
    return [`${rotulo}: HTTP ${String(ultimo.status)} sem redirecionamento para ${destino}`];
  const problemas: string[] = [];
  for (const s of saltos) {
    if (![301, 308].includes(s.status))
      problemas.push(
        `${rotulo}: salto ${s.url} com HTTP ${String(s.status)} (esperado 301 ou 308)`,
      );
    if (!/^https?:\/\//iu.test(s.location ?? ""))
      problemas.push(`${rotulo}: Location relativo em ${s.url} (${s.location ?? ""})`);
  }
  const fim = saltos.at(-1)?.location ?? "";
  if (fim.replace(/\/+$/u, "") !== destino.replace(/\/+$/u, ""))
    problemas.push(`${rotulo}: a cadeia termina em ${fim}, esperado ${destino}`);
  return problemas;
}

/**
 * Marcador de versão no ar (X-JP-Build, SHA curto). Sem `esperado` só informa;
 * com `esperado`, divergência ou ausência reprova (não dá para provar a versão
 * sem o marcador). Compara por prefixo: o cabeçalho leva o SHA curto e o
 * esperado pode vir completo.
 */
export function conferirBuild(
  valor: string | null,
  esperado?: string,
): { problemas: string[]; avisos: string[]; build: string | null } {
  const build = (valor ?? "").trim().toLowerCase();
  const alvo = (esperado ?? "").trim().toLowerCase();
  if (alvo !== "" && !/^[0-9a-f]{7,40}$/u.test(alvo))
    return { problemas: [`SHA esperado inválido: ${alvo}`], avisos: [], build: build || null };
  if (build === "") {
    if (alvo !== "")
      return {
        problemas: [
          `build não identificado (sem X-JP-Build): não dá para confirmar ${alvo.slice(0, 7)}`,
        ],
        avisos: [],
        build: null,
      };
    return {
      problemas: [],
      avisos: ["build não identificado (sem cabeçalho X-JP-Build)"],
      build: null,
    };
  }
  if (alvo !== "" && !build.startsWith(alvo) && !alvo.startsWith(build))
    return {
      problemas: [`build no ar é ${build}, esperado ${alvo.slice(0, 12)}`],
      avisos: [],
      build,
    };
  return { problemas: [], avisos: [], build };
}

export function conferirCabecalhos(
  h: Cabecalhos,
  opcoes: { rotulo: string; exigirHsts: boolean },
): string[] {
  const problemas: string[] = [];
  const onde = opcoes.rotulo;
  if ((h.get("x-content-type-options") ?? "").toLowerCase() !== "nosniff")
    problemas.push(`${onde}: sem X-Content-Type-Options: nosniff`);
  if (opcoes.exigirHsts && !h.get("strict-transport-security"))
    problemas.push(`${onde}: sem Strict-Transport-Security`);
  if (!h.get("x-frame-options")) problemas.push(`${onde}: sem X-Frame-Options`);
  const csp = h.get("content-security-policy-report-only") ?? "";
  if (!/report-uri\s+\/api\/csp-relatorio/u.test(csp))
    problemas.push(
      `${onde}: sem Content-Security-Policy-Report-Only com report-uri /api/csp-relatorio`,
    );
  // Página pública servida com cookie não vai para a borda e quase sempre
  // indica sessão vazando para um visitante anônimo.
  if (h.get("set-cookie")) problemas.push(`${onde}: resposta pública com Set-Cookie`);
  return problemas;
}

export function conferirCanonical(html: string, esperada: string, rotulo: string): string[] {
  const tag = /<link[^>]*rel="canonical"[^>]*>/iu.exec(html);
  const href = tag === null ? undefined : /href="([^"]*)"/u.exec(tag[0])?.[1];
  if (href === undefined) return [`${rotulo}: sem canonical`];
  const normalizar = (u: string) => u.replace(/\/+$/u, "");
  if (normalizar(href) !== normalizar(esperada))
    return [`${rotulo}: canonical é ${href}, esperado ${esperada}`];
  return [];
}

/** `@type` de um bloco JSON-LD: topo, lista e @graph. */
function tiposDe(no: unknown, acc: Set<string>): void {
  if (Array.isArray(no)) {
    for (const n of no) tiposDe(n, acc);
    return;
  }
  if (no === null || typeof no !== "object") return;
  const o = no as Record<string, unknown>;
  const t = o["@type"];
  if (typeof t === "string") acc.add(t);
  else if (Array.isArray(t)) for (const x of t) if (typeof x === "string") acc.add(x);
  if ("@graph" in o) tiposDe(o["@graph"], acc);
}

/**
 * Todo bloco application/ld+json precisa ser JSON; se `algumDeles` vier, a
 * página precisa declarar pelo menos um desses tipos.
 */
export function conferirJsonLd(
  html: string,
  rotulo: string,
  algumDeles: readonly string[] = [],
): string[] {
  const problemas: string[] = [];
  const tipos = new Set<string>();
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gu)) {
    try {
      tiposDe(JSON.parse(m[1] ?? ""), tipos);
    } catch {
      problemas.push(`${rotulo}: JSON-LD inválido`);
    }
  }
  if (algumDeles.length > 0 && !algumDeles.some((t) => tipos.has(t)))
    problemas.push(`${rotulo}: JSON-LD sem ${algumDeles.join(" ou ")}`);
  return problemas;
}

/**
 * Tipos de JSON-LD exigidos por rota (o que cada página publica hoje).
 *
 * - lista com tipos: a página precisa declarar pelo menos um deles;
 * - lista VAZIA: rota mapeada de propósito SEM JSON-LD (política e vagas);
 * - `undefined`: rota nova que ninguém mapeou. O monitor reprova com mensagem
 *   clara, para que quem criar uma página decida o tipo (ou o "sem JSON-LD").
 */
export function tiposEsperados(caminho: string): readonly string[] | undefined {
  if (caminho === "/") return ["Dentist", "MedicalClinic"];
  if (/^\/conteudo\/[^/]+$/u.test(caminho)) return ["MedicalWebPage", "Article", "BlogPosting"];
  if (/^\/tratamentos\/[^/]+$/u.test(caminho)) return ["MedicalWebPage"];
  if (caminho === "/tratamentos" || caminho === "/conteudo") return ["CollectionPage"];
  if (caminho === "/sobre") return ["AboutPage"];
  if (
    [
      "/urgencia-odontologica",
      "/como-chegar",
      "/atendimento-acessivel",
      "/primeira-consulta",
    ].includes(caminho)
  )
    return ["WebPage"];
  // Sem JSON-LD por desenho: texto legal e listagem de vagas (a vaga em si
  // publica JobPosting, mas /carreiras não).
  if (caminho === "/politica-de-privacidade" || caminho === "/carreiras") return [];
  return undefined;
}

/** Rotas do sitemap que NÃO têm BreadcrumbList: a home e as duas sem JSON-LD. */
export const SEM_BREADCRUMB: ReadonlySet<string> = new Set([
  "/",
  "/politica-de-privacidade",
  "/carreiras",
]);

/** Corpo da issue. Sem dado pessoal: só caminhos públicos e mensagens técnicas. */
export function montarCorpoDaIssue(
  problemas: readonly string[],
  contexto: { site: string; execucao: string; verificadas: number },
): string {
  const lista = problemas.slice(0, 40).map((p) => `- ${p}`);
  if (problemas.length > 40) lista.push(`- ... e mais ${String(problemas.length - 40)}`);
  return [
    `O monitor diário encontrou ${String(problemas.length)} problema(s) em ${contexto.site} (${String(contexto.verificadas)} URLs verificadas).`,
    "",
    ...lista,
    "",
    `Execução: ${contexto.execucao}`,
    "",
    "Runbook: docs/auditoria/MONITORAMENTO.md (seção Incidente e rollback). Esta issue é atualizada a cada execução com falha e fechada sozinha quando tudo voltar ao normal.",
  ].join("\n");
}
