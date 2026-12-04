/**
 * Orquestra o monitor de produção sobre um `fetch` injetável (o teste usa um
 * falso; o script usa o do Node). Só GET contra páginas públicas; nada é
 * enviado, gravado ou autenticado.
 *
 * LIMITE DE REQUISIÇÕES: sequencial, com pausa entre pedidos e teto de URLs.
 * Se o sitemap crescer além do teto o monitor REPROVA em vez de pular URLs em
 * silêncio: quem publicar o 60º artigo precisa subir o teto de propósito.
 */
import {
  caminhoDe,
  conferirCabecalhos,
  conferirCanonical,
  conferirJsonLd,
  conferirLlms,
  conferirRobots,
  conferirSitemap,
  tiposEsperados,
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
};

export type ResultadoDoMonitor = { problemas: string[]; verificadas: number };

export async function verificarProducao(op: OpcoesDoMonitor): Promise<ResultadoDoMonitor> {
  const base = op.base.replace(/\/+$/u, "");
  const buscar: Buscar = op.buscar ?? ((u, i) => fetch(u, i));
  const esperar = op.esperar ?? ((ms) => new Promise<void>((r) => setTimeout(r, ms)));
  const pausaMs = op.pausaMs ?? 150;
  const maxUrls = op.maxUrls ?? 60;
  const tentativas = op.tentativas ?? 3;
  const sufixo = op.sufixo ?? Math.random().toString(36).slice(2, 8);
  const https = base.startsWith("https://");
  const problemas: string[] = [];
  let verificadas = 0;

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

  // 1) sitemap: a lista de URLs que o resto do monitor percorre.
  const sitemap = await texto("/sitemap.xml");
  if (sitemap === null) return { problemas, verificadas };
  const { locs, problemas: pSitemap } = conferirSitemap(sitemap.corpo);
  problemas.push(...pSitemap);
  if (locs.length > maxUrls)
    problemas.push(
      `sitemap.xml tem ${String(locs.length)} URLs e o monitor verifica no máximo ${String(maxUrls)}: suba o teto de propósito`,
    );

  // 2) cada URL publicada: 200, canonical e JSON-LD; cabeçalhos na home e em
  //    um artigo (as demais passam pelo mesmo código de server.ts).
  let artigoJaConferido = false;
  for (const loc of locs.slice(0, maxUrls)) {
    const caminho = caminhoDe(loc);
    if (caminho === "") continue;
    const pagina = await texto(caminho);
    if (pagina === null) continue;
    problemas.push(...conferirCanonical(pagina.corpo, loc, caminho));
    problemas.push(...conferirJsonLd(pagina.corpo, caminho, tiposEsperados(caminho)));
    const ehArtigo = caminho.startsWith("/conteudo/");
    if (caminho === "/" || (ehArtigo && !artigoJaConferido)) {
      if (ehArtigo) artigoJaConferido = true;
      problemas.push(...conferirCabecalhos(pagina.headers, { rotulo: caminho, exigirHsts: https }));
    }
  }

  // 3) slug inexistente tem de ser 404 de verdade (soft-404 polui o índice).
  for (const raiz of ["/conteudo", "/tratamentos", ""]) {
    const caminho = `${raiz}/nao-existe-${sufixo}`;
    const { r, erro } = await pegar(base + caminho);
    verificadas++;
    if (r === null) problemas.push(`${caminho}: sem resposta (${erro})`);
    else if (r.status !== 404)
      problemas.push(`${caminho}: HTTP ${String(r.status)} (esperado 404)`);
  }

  // 4) robots.txt e llms.txt.
  const robots = await texto("/robots.txt");
  if (robots !== null) problemas.push(...conferirRobots(robots.corpo));
  const llms = await texto("/llms.txt");
  if (llms !== null) problemas.push(...conferirLlms(llms.corpo, locs));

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
  }

  return { problemas, verificadas };
}
