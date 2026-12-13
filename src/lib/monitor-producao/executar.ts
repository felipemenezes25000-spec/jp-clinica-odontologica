/**
 * Orquestra o monitor de produção sobre um `fetch` injetável (o teste usa um
 * falso; o script usa o do Node). Só GET contra páginas públicas; nada é
 * enviado, gravado ou autenticado.
 *
 * LIMITE DE REQUISIÇÕES: sequencial, com pausa entre pedidos e teto de URLs.
 * Se o sitemap crescer além do teto o monitor REPROVA em vez de pular URLs em
 * silêncio. O limite padrão cobre os 100 destinos atuais e mais 50 futuras publicações.
 * Também confere os dois sitemaps, 3 slugs 404, robots, llms.txt,
 * llms-full.txt, http→https e (só em https com www) o apex.
 */
import { conferirGrafoJsonLd } from "./pagina.ts";
import {
  caminhoDe,
  conferirBuild,
  conferirCabecalhos,
  conferirCache,
  conferirCadeiaParaWww,
  conferirCanonical,
  conferirJsonLd,
  conferirLlms,
  conferirRobots,
  conferirSitemap,
  conferirSitemapTexto,
  conferirUrlsPrivadas,
  conferirXRobots,
  ehRotaCacheavel,
  tiposEsperados,
  type SaltoHttp,
} from "./verificacoes.ts";

type Buscar = (url: string, init?: RequestInit) => Promise<Response>;

export type OpcoesDoMonitor = {
  base: string;
  buscar?: Buscar;
  esperar?: (ms: number) => Promise<void>;
  /** Pausa entre pedidos, em ms. */
  pausaMs?: number;
  /** Máximo de URLs do sitemap verificadas. */
  maxUrls?: number;
  /** Tentativas por pedido em erro de rede/5xx. */
  tentativas?: number;
  /** Sufixo dos slugs inexistentes (o teste fixa para ficar determinístico). */
  sufixo?: string;
  /** SHA (curto ou completo) que deve estar no ar; sem ele o build só é informado. */
  esperarSha?: string;
  /** URL pública *.vercel.app do projeto: deve responder X-Robots-Tag: noindex. */
  aliasVercel?: string;
  /**
   * @id soltos no JSON-LD: falha por padrão (o grafo está fechado desde que o
   * revisor passou a ser definido nos artigos); `false` rebaixa a aviso.
   */
  grafoComoFalha?: boolean;
};

export type ResultadoDoMonitor = {
  problemas: string[];
  avisos: string[];
  verificadas: number;
  /** Valor do X-JP-Build da home, ou null se o cabeçalho não existe. */
  build: string | null;
};

const SALTOS_MAX = 4;

export async function verificarProducao(op: OpcoesDoMonitor): Promise<ResultadoDoMonitor> {
  const base = op.base.replace(/\/+$/u, "");
  const buscar: Buscar = op.buscar ?? ((u, i) => fetch(u, i));
  const esperar = op.esperar ?? ((ms) => new Promise<void>((r) => setTimeout(r, ms)));
  const pausaMs = op.pausaMs ?? 150;
  // O sitemap atual tem 285 URLs. A margem preserva a verificação do acervo completo.
  const maxUrls = op.maxUrls ?? 320;
  const tentativas = op.tentativas ?? 3;
  const sufixo = op.sufixo ?? Math.random().toString(36).slice(2, 8);
  const https = base.startsWith("https://");
  const problemas: string[] = [];
  const avisos: string[] = [];
  let verificadas = 0;
  let build: string | null = null;

  /** GET com retry em erro de rede e 5xx: um timeout isolado não derruba o dia. */
  async function pegar(url: string) {
    let ultimo = "";
    for (let i = 0; i < tentativas; i++) {
      await esperar(i === 0 ? pausaMs : 1000 * i);
      try {
        const r = await buscar(url, { redirect: "manual", signal: AbortSignal.timeout(20000) });
        if (r.status < 500) return { r, erro: "" };
        ultimo = `HTTP ${String(r.status)}`;
      } catch (e) {
        ultimo = e instanceof Error ? e.message : String(e);
      }
    }
    return { r: null, erro: ultimo };
  }

  async function texto(caminho: string) {
    const { r, erro } = await pegar(base + caminho);
    verificadas++;
    if (r === null) {
      problemas.push(`${caminho}: sem resposta (${erro})`);
      return null;
    }
    if (r.status !== 200) {
      problemas.push(`${caminho}: HTTP ${String(r.status)} (esperado 200)`);
      return null;
    }
    return { corpo: await r.text(), headers: r.headers };
  }

  /** Segue os redirecionamentos à mão (até SALTOS_MAX) e devolve a cadeia. */
  async function cadeiaDe(inicio: string): Promise<{ cadeia: SaltoHttp[]; erro: string }> {
    const cadeia: SaltoHttp[] = [];
    let url = inicio;
    for (let i = 0; i <= SALTOS_MAX; i++) {
      const { r, erro } = await pegar(url);
      verificadas++;
      if (r === null) return { cadeia, erro };
      const location = r.headers.get("location");
      cadeia.push({ url, status: r.status, location });
      if (location === null || ![301, 302, 303, 307, 308].includes(r.status)) break;
      try {
        url = new URL(location, url).href;
      } catch {
        break;
      }
    }
    return { cadeia, erro: "" };
  }

  // 1) sitemap: a lista de URLs que o resto do monitor percorre.
  const sitemap = await texto("/sitemap.xml");
  if (sitemap === null) return { problemas, avisos, verificadas, build };
  const { locs, problemas: pSitemap } = conferirSitemap(sitemap.corpo);
  problemas.push(...pSitemap, ...conferirUrlsPrivadas(sitemap.corpo, "sitemap.xml"));
  if (locs.length > maxUrls)
    problemas.push(
      `sitemap.xml tem ${String(locs.length)} URLs e o monitor verifica no máximo ${String(maxUrls)}: suba o teto de propósito`,
    );

  // 2) cada URL publicada: 200, canonical, JSON-LD (tipo e grafo), cache e
  //    X-Robots-Tag; cabeçalhos de segurança na home e em um artigo (as demais
  //    passam pelo mesmo código de server.ts).
  let artigoJaConferido = false;
  for (const loc of locs.slice(0, maxUrls)) {
    const caminho = caminhoDe(loc);
    if (caminho === "") continue;
    const pagina = await texto(caminho);
    if (pagina === null) continue;
    problemas.push(...conferirCanonical(pagina.corpo, loc, caminho));
    const tipos = tiposEsperados(caminho);
    if (tipos === undefined)
      problemas.push(
        `${caminho}: rota nova sem tipo de JSON-LD mapeado (acrescente em tiposEsperados, mesmo que seja "sem JSON-LD")`,
      );
    else problemas.push(...conferirJsonLd(pagina.corpo, caminho, tipos, loc));
    (op.grafoComoFalha === false ? avisos : problemas).push(
      ...conferirGrafoJsonLd(pagina.corpo, caminho),
    );
    problemas.push(
      ...conferirXRobots(pagina.headers, { rotulo: caminho, noindex: false }),
      ...conferirCache(pagina.headers, { rotulo: caminho, cacheavel: ehRotaCacheavel(caminho) }),
    );
    const ehArtigo = caminho.startsWith("/conteudo/");
    if (caminho === "/" || (ehArtigo && !artigoJaConferido)) {
      if (ehArtigo) artigoJaConferido = true;
      problemas.push(...conferirCabecalhos(pagina.headers, { rotulo: caminho, exigirHsts: https }));
    }
    if (caminho === "/") {
      const b = conferirBuild(pagina.headers.get("x-jp-build"), op.esperarSha);
      build = b.build;
      problemas.push(...b.problemas);
      avisos.push(...b.avisos);
    }
  }

  // 3) slug inexistente tem de ser 404 de verdade (soft-404 polui o índice) e
  //    o 404 nunca vai para a borda.
  for (const raiz of ["/conteudo", "/tratamentos", ""]) {
    const caminho = `${raiz}/nao-existe-${sufixo}`;
    const { r, erro } = await pegar(base + caminho);
    verificadas++;
    if (r === null) problemas.push(`${caminho}: sem resposta (${erro})`);
    else if (r.status !== 404)
      problemas.push(`${caminho}: HTTP ${String(r.status)} (esperado 404)`);
    else problemas.push(...conferirCache(r.headers, { rotulo: caminho, cacheavel: false }));
  }

  // 4) Regras dos robôs e paridade com o índice XML publicado.
  const mapaTexto = await texto("/sitemap.txt");
  if (mapaTexto !== null) {
    problemas.push(...conferirSitemapTexto(mapaTexto.corpo, locs));
  }
  const robots = await texto("/robots.txt");
  if (robots !== null) problemas.push(...conferirRobots(robots.corpo));
  const llms = await texto("/llms.txt");
  if (llms !== null) {
    problemas.push(
      ...conferirLlms(llms.corpo, locs),
      ...conferirUrlsPrivadas(llms.corpo, "llms.txt"),
      ...conferirXRobots(llms.headers, { rotulo: "/llms.txt", noindex: false }),
    );
  }
  const llmsFull = await texto("/llms-full.txt");
  if (llmsFull !== null) {
    problemas.push(
      ...conferirLlms(llmsFull.corpo, locs, "llms-full.txt"),
      ...conferirUrlsPrivadas(llmsFull.corpo, "llms-full.txt"),
      ...conferirXRobots(llmsFull.headers, { rotulo: "/llms-full.txt", noindex: true }),
    );
  }

  // 5) http deve redirecionar para https (só faz sentido contra produção).
  if (https) {
    const { r, erro } = await pegar(`http://${base.slice("https://".length)}/`);
    verificadas++;
    if (r === null) problemas.push(`http→https: sem resposta (${erro})`);
    else if (
      ![301, 302, 307, 308].includes(r.status) ||
      !(r.headers.get("location") ?? "").startsWith("https://")
    )
      problemas.push(`http→https: HTTP ${String(r.status)} sem redirecionamento para https`);

    // 5b) apex→www: http e https do apex terminam em https://www (308).
    const host = base.slice("https://".length);
    if (host.startsWith("www.")) {
      const apex = host.slice("www.".length);
      for (const esquema of ["http", "https"]) {
        const rotulo = `${esquema}://${apex} → www`;
        const { cadeia, erro: e } = await cadeiaDe(`${esquema}://${apex}/`);
        if (cadeia.length === 0) problemas.push(`${rotulo}: sem resposta (${e})`);
        else problemas.push(...conferirCadeiaParaWww(cadeia, { rotulo, destino: `${base}/` }));
      }
    }
  }

  // 6) host *.vercel.app público (opcional): o app precisa mandar noindex.
  if (op.aliasVercel !== undefined && op.aliasVercel !== "") {
    const alias = op.aliasVercel.replace(/\/+$/u, "");
    const { r, erro } = await pegar(`${alias}/`);
    verificadas++;
    if (r === null) problemas.push(`alias ${alias}: sem resposta (${erro})`);
    else if (r.status !== 200)
      avisos.push(
        `alias ${alias}: HTTP ${String(r.status)} (protegido ou fora do ar): sem prova do noindex do app`,
      );
    else problemas.push(...conferirXRobots(r.headers, { rotulo: `alias ${alias}`, noindex: true }));
  }

  return { problemas, avisos, verificadas, build };
}
