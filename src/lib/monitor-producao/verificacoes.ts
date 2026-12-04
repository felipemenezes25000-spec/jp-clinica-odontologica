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

/** Todo tratamento e artigo do sitemap precisa estar listado no llms.txt. */
export function conferirLlms(txt: string, locs: readonly string[]): string[] {
  const problemas: string[] = [];
  if (txt.trim() === "") return ["llms.txt vazio"];
  for (const l of locs) {
    const c = caminhoDe(l);
    if (!c.startsWith("/tratamentos/") && !c.startsWith("/conteudo/")) continue;
    if (!txt.includes(l)) problemas.push(`llms.txt não lista ${c}`);
  }
  return problemas;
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

/** Tipos de JSON-LD exigidos por rota (o que cada página publica hoje). */
export function tiposEsperados(caminho: string): readonly string[] {
  if (caminho === "/") return ["Dentist", "MedicalClinic"];
  if (/^\/conteudo\/[^/]+$/u.test(caminho)) return ["MedicalWebPage", "Article", "BlogPosting"];
  if (/^\/tratamentos\/[^/]+$/u.test(caminho)) return ["MedicalWebPage"];
  if (caminho === "/tratamentos" || caminho === "/conteudo") return ["CollectionPage"];
  if (caminho === "/sobre") return ["AboutPage"];
  if (caminho === "/urgencia-odontologica") return ["WebPage"];
  return [];
}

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
