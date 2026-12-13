#!/usr/bin/env node
/**
 * AUDITOR DE SEO — roda contra qualquer base (produção ou servidor local) e
 * olha o HTML que o SERVIDOR entrega, sem executar JavaScript.
 *
 *   node scripts/auditar-seo.mjs https://www.jpclinicaodontologica.com.br [--json] [--sem-imagens]
 *
 * Parte do sitemap e de "/", segue links internos e reprova (exit 1):
 *   status ≠ 200 em URL do sitemap ou linkada; <html lang> ≠ pt-BR; title
 *   ausente, repetido ou com mais de 60 caracteres; description ausente,
 *   repetida ou fora de 110-160; H1 ≠ 1 ou vazio; pouco texto visível no HTML
 *   bruto; noindex ou canonical diferente da URL do sitemap (comparação do
 *   endereço COMPLETO: protocolo, host e caminho, só a barra final é
 *   tolerada); og:title/description/url/image (com largura, altura e alt),
 *   twitter:card e twitter:image; og:url diferente do canonical; og:image que
 *   não responde 200 image/*; BreadcrumbList incoerente; JSON-LD que não é
 *   JSON; <img> sem alt; robots.txt sem Sitemap; sitemap com host estranho.
 * Avisa (sem reprovar): página sem nenhum link interno apontando para ela, e
 * varredura que atingiu o teto de links adicionais. Todas as URLs do sitemap
 * são examinadas antes das páginas descobertas por links.
 *
 * Passada de campanha: a home aberta com ?utm_source=google&utm_medium=organic
 * &utm_campaign=gbp (e gclid/fbclid) precisa manter canonical e og:url limpos
 * e sem noindex.
 *
 * A lógica de cada regra mora em src/lib/monitor-producao/pagina.ts (testada
 * com vitest). Só leitura. Não envia formulário, não segue links externos.
 */
import {
  analisarPagina,
  atributosDaTag,
  metaDoHtml,
  tituloDoHtml,
  conferirImagemSocial,
  conferirQueryDeCampanha,
} from "../src/lib/monitor-producao/pagina.ts";
import {
  SEM_BREADCRUMB,
  conferirRobots,
  conferirSitemap,
} from "../src/lib/monitor-producao/verificacoes.ts";

const TETO_FORA_DO_SITEMAP = 80;
const QUERY_DE_CAMPANHA =
  "?utm_source=google&utm_medium=organic&utm_campaign=gbp&gclid=teste&fbclid=teste";

const base = (
  process.argv.slice(2).find((a) => /^https?:\/\//u.test(a)) ??
  "https://www.jpclinicaodontologica.com.br"
).replace(/\/$/u, "");
const alvo = new URL(base);
const local = ["127.0.0.1", "localhost", "[::1]"].includes(alvo.hostname);
const semImagens = process.argv.includes("--sem-imagens");
const problemas = [];
const avisos = [];

async function obter(caminho) {
  const r = await fetch(base + caminho, { redirect: "manual" });
  return {
    status: r.status,
    html: r.status === 200 ? await r.text() : "",
    tipo: r.headers.get("content-type") ?? "",
    robots: r.headers.get("x-robots-tag") ?? "",
  };
}

const robots = await obter("/robots.txt");
if (robots.status !== 200) problemas.push(`/robots.txt: HTTP ${robots.status}`);
problemas.push(...conferirRobots(robots.html));

const sitemap = await obter("/sitemap.xml");
/** caminho → URL absoluta do sitemap (a que o canonical tem de repetir). */
if (sitemap.status !== 200) problemas.push(`/sitemap.xml: HTTP ${sitemap.status}`);
const mapa = conferirSitemap(sitemap.html);
problemas.push(...mapa.problemas);
const locDoCaminho = new Map();
for (const u of mapa.locs) {
  if (!URL.canParse(u)) continue;
  const url = new URL(u);
  if (url.origin !== alvo.origin && !local) problemas.push(`sitemap com origem estranha: ${u}`);
  if (url.search || url.hash) problemas.push(`sitemap com parâmetros ou fragmento: ${u}`);
  locDoCaminho.set(url.pathname, u);
}
const doSitemap = [...locDoCaminho.keys()];
const origemCanonica = new URL(locDoCaminho.get("/") ?? base).origin;

// Slug inexistente tem de ser 404 de verdade: um refactor do loader que o
// transformasse em 200 (soft-404) poluiria o índice sem nenhum teste vermelho.
for (const raiz of ["/conteudo", "/tratamentos"]) {
  const caminho = `${raiz}/nao-existe-${Date.now().toString(36)}`;
  const { status } = await obter(caminho);
  if (status !== 404) problemas.push(`${caminho}: HTTP ${String(status)} (esperado 404)`);
}

const fila = new Set(["/", ...doSitemap]);
const limite = fila.size + TETO_FORA_DO_SITEMAP;
const canonicasHtmlAuditadas = [];
const visitados = new Map();
const linkadosPor = new Map();
const titulos = new Map();
const descricoes = new Map();
const imagensSociais = new Map(); // url da imagem → primeira página que a usa
let paginasHtml = 0;

for (const caminho of fila) {
  if (visitados.size >= limite) break;
  const r = await obter(caminho);
  visitados.set(caminho, r.status);
  if (r.status !== 200) {
    problemas.push(`${caminho}: HTTP ${String(r.status)}`);
    continue;
  }
  const noSitemap = locDoCaminho.has(caminho);
  if (!r.tipo.includes("text/html")) {
    if (noSitemap) problemas.push(`${caminho}: URL do sitemap não retornou HTML (${r.tipo})`);
    continue;
  }
  if (noSitemap) {
    canonicasHtmlAuditadas.push(caminho);
    if (/\b(noindex|none)\b/iu.test(r.robots))
      problemas.push(`${caminho}: X-Robots-Tag impede indexação`);
  }
  paginasHtml++;
  const h = r.html;

  const analise = analisarPagina(h, {
    caminho,
    loc: locDoCaminho.get(caminho),
    noSitemap,
    exigeBreadcrumb: !SEM_BREADCRUMB.has(caminho),
  });
  problemas.push(...analise.problemas);
  avisos.push(...analise.avisos);
  if (analise.imagemSocial !== null && !imagensSociais.has(analise.imagemSocial))
    imagensSociais.set(analise.imagemSocial, caminho);

  // Título e descrição não se repetem entre páginas do sitemap (comparação
  // pelo texto já decodificado, para &amp; e &#x27; não esconderem repetição).
  if (noSitemap) {
    const titulo = tituloDoHtml(h);
    const descricao = metaDoHtml(h, "description");
    if (titulo) {
      if (titulos.has(titulo))
        problemas.push(`${caminho}: title repetido de ${titulos.get(titulo)}`);
      titulos.set(titulo, caminho);
    }
    if (descricao) {
      if (descricoes.has(descricao))
        problemas.push(`${caminho}: description repetida de ${descricoes.get(descricao)}`);
      descricoes.set(descricao, caminho);
    }
  }

  for (const img of h.match(/<img\b[^>]*>/gu) ?? []) {
    if (!/\salt\s*=/u.test(img)) problemas.push(`${caminho}: <img> sem alt: ${img.slice(0, 80)}`);
  }

  for (const tag of h.matchAll(/<a\b[^>]*>/giu)) {
    const href = atributosDaTag(tag[0]).href;
    if (!href || href.startsWith("#") || !URL.canParse(href, base + caminho)) continue;
    const destino = new URL(href, base + caminho);
    if (destino.origin !== alvo.origin && destino.origin !== origemCanonica) continue;
    const rota = destino.pathname;
    if (
      rota === caminho ||
      rota.startsWith("/assets/") ||
      /^\/(crc|rh|api)(\/|$)/u.test(rota) ||
      /\.(svg|png|webp|ico|txt|xml|webmanifest|css|js)$/iu.test(rota)
    )
      continue;
    if (!linkadosPor.has(rota)) linkadosPor.set(rota, caminho);
    fila.add(rota);
  }
}

if (visitados.size < fila.size)
  avisos.push(
    `varredura alcançou o limite de ${TETO_FORA_DO_SITEMAP} URLs adicionais fora do sitemap`,
  );

for (const p of doSitemap)
  if (p !== "/" && !linkadosPor.has(p))
    avisos.push(`${p}: no sitemap, mas nenhuma página rastreada linka para ela`);

// og:image: uma requisição por imagem distinta (poucas), só o status e o tipo.
if (!semImagens) {
  for (const [url, pagina] of imagensSociais) {
    try {
      const imagem = new URL(url);
      // Em preview local, confere o arquivo do mesmo build que serviu o HTML.
      const urlDaColeta =
        local && imagem.origin === origemCanonica
          ? new URL(imagem.pathname + imagem.search, alvo.origin)
          : imagem;
      const r = await fetch(urlDaColeta, { redirect: "manual" });
      await r.body?.cancel();
      problemas.push(
        ...conferirImagemSocial(
          { status: r.status, tipo: r.headers.get("content-type") ?? "" },
          `${pagina} (${new URL(url).pathname})`,
        ),
      );
    } catch (e) {
      problemas.push(
        `${pagina}: og:image sem resposta (${e instanceof Error ? e.message : String(e)})`,
      );
    }
  }
}

// Passada de campanha: a home com UTM, gclid e fbclid mantém canonical limpo.
{
  const home = locDoCaminho.get("/") ?? `${base}/`;
  const r = await fetch(`${base}/${QUERY_DE_CAMPANHA}`, { redirect: "manual" });
  if (r.status !== 200) problemas.push(`/${QUERY_DE_CAMPANHA}: HTTP ${String(r.status)}`);
  else {
    const html = await r.text();
    problemas.push(...conferirQueryDeCampanha(html, { rotulo: "/ com query", urlLimpa: home }));
    if (/noindex/iu.test(r.headers.get("x-robots-tag") ?? ""))
      problemas.push("/ com query: X-Robots-Tag com noindex");
  }
}

const relatorio = {
  base,
  data: new Date().toISOString(),
  paginas: visitados.size,
  paginasHtml,
  urlsNoSitemap: doSitemap.length,
  canonicasHtmlAuditadas,
  imagensSociaisVerificadas: semImagens ? 0 : imagensSociais.size,
  problemas,
  avisos,
};
if (process.argv.includes("--json")) console.log(JSON.stringify(relatorio, null, 2));
else {
  console.log(
    `${visitados.size} URLs rastreadas em ${base}. Canônicas com HTML auditado: ${canonicasHtmlAuditadas.length}/${doSitemap.length}`,
  );
  for (const a of avisos) console.log(`  aviso: ${a}`);
  for (const p of problemas) console.error(`  ✗ ${p}`);
  console.log(
    problemas.length === 0 ? "✓ nenhum problema" : `✗ ${String(problemas.length)} problema(s)`,
  );
}
process.exit(problemas.length === 0 ? 0 : 1);
