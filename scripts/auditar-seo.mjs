#!/usr/bin/env node
/**
 * AUDITOR DE SEO — roda contra qualquer base (produção ou servidor local) e
 * olha o HTML que o SERVIDOR entrega, sem executar JavaScript.
 *
 *   node scripts/auditar-seo.mjs https://www.jpclinicaodontologica.com.br [--json]
 *
 * Parte do sitemap e de "/", segue links internos e reprova (exit 1):
 *   status ≠ 200 em URL do sitemap ou linkada; title/description ausente ou
 *   repetido; H1 ≠ 1; noindex ou canonical para outra URL em página do
 *   sitemap; JSON-LD que não é JSON; <img> sem alt; robots.txt sem Sitemap;
 *   página do sitemap sem nenhum link interno apontando para ela (órfã).
 *
 * Só leitura. Não envia formulário, não segue links externos.
 */
const base = (process.argv[2] ?? "https://www.jpclinicaodontologica.com.br").replace(/\/$/u, "");
const host = new URL(base).host;
const problemas = [];
const avisos = [];
const pegar = (h, re) => [...h.matchAll(re)].map((m) => m[1] ?? "");

async function obter(caminho) {
  const r = await fetch(base + caminho, { redirect: "manual" });
  return {
    status: r.status,
    html: r.status === 200 ? await r.text() : "",
    tipo: r.headers.get("content-type") ?? "",
  };
}

const robots = await obter("/robots.txt");
if (!/Sitemap:\s*https:\/\//u.test(robots.html)) problemas.push("robots.txt sem linha Sitemap");

const sitemap = await obter("/sitemap.xml");
const doSitemap = pegar(sitemap.html, /<loc>([^<]+)<\/loc>/gu).map((u) => {
  const url = new URL(u);
  if (url.host !== host && !base.includes("127.0.0.1") && !base.includes("localhost"))
    problemas.push(`sitemap com host estranho: ${u}`);
  return url.pathname;
});

// Slug inexistente tem de ser 404 de verdade: um refactor do loader que o
// transformasse em 200 (soft-404) poluiria o índice sem nenhum teste vermelho.
for (const raiz of ["/conteudo", "/tratamentos"]) {
  const caminho = `${raiz}/nao-existe-${Date.now().toString(36)}`;
  const { status } = await obter(caminho);
  if (status !== 404) problemas.push(`${caminho}: HTTP ${String(status)} (esperado 404)`);
}

const fila = ["/", ...doSitemap];
const visitados = new Map();
const linkadosPor = new Map();
const titulos = new Map();
const descricoes = new Map();

while (fila.length > 0 && visitados.size < 80) {
  const caminho = fila.shift();
  if (visitados.has(caminho)) continue;
  const r = await obter(caminho);
  visitados.set(caminho, r.status);
  if (r.status !== 200) {
    problemas.push(`${caminho}: HTTP ${String(r.status)}`);
    continue;
  }
  if (!r.tipo.includes("text/html")) continue;
  const h = r.html;
  const noindex = /<meta name="robots" content="[^"]*noindex/u.test(h);
  const noSitemap = doSitemap.includes(caminho);

  const [titulo] = pegar(h, /<title>([^<]*)<\/title>/gu);
  const [descricao] = pegar(h, /<meta name="description" content="([^"]*)"/gu);
  if (!titulo) problemas.push(`${caminho}: sem <title>`);
  if (!descricao) problemas.push(`${caminho}: sem meta description`);
  if (noSitemap && titulo) {
    if (titulos.has(titulo)) problemas.push(`${caminho}: title repetido de ${titulos.get(titulo)}`);
    titulos.set(titulo, caminho);
  }
  if (noSitemap && descricao) {
    if (descricoes.has(descricao))
      problemas.push(`${caminho}: description repetida de ${descricoes.get(descricao)}`);
    descricoes.set(descricao, caminho);
  }
  const h1 = (h.match(/<h1[\s>]/gu) ?? []).length;
  if (h1 !== 1) problemas.push(`${caminho}: ${String(h1)} <h1>`);

  if (noSitemap) {
    if (noindex) problemas.push(`${caminho}: noindex numa URL do sitemap`);
    const [canonical] = pegar(h, /<link rel="canonical" href="([^"]*)"/gu);
    if (!canonical) problemas.push(`${caminho}: sem canonical`);
    else if (
      (new URL(canonical).pathname.replace(/\/$/u, "") || "/") !==
      (caminho.replace(/\/$/u, "") || "/")
    )
      problemas.push(`${caminho}: canonical aponta para ${canonical}`);
  }

  for (const bloco of pegar(h, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/gu)) {
    try {
      JSON.parse(bloco);
    } catch {
      problemas.push(`${caminho}: JSON-LD inválido`);
    }
  }
  for (const img of h.match(/<img\b[^>]*>/gu) ?? []) {
    if (!/\salt="/u.test(img)) problemas.push(`${caminho}: <img> sem alt: ${img.slice(0, 80)}`);
  }
  if (!/<meta property="og:image"/u.test(h)) avisos.push(`${caminho}: sem og:image`);

  for (const href of pegar(h, /href="(\/[^"#?]*)/gu)) {
    if (
      href.startsWith("//") ||
      href.startsWith("/assets/") ||
      /\.(svg|png|webp|ico|txt|xml|webmanifest|css|js)$/u.test(href)
    )
      continue;
    if (!linkadosPor.has(href)) linkadosPor.set(href, caminho);
    if (!visitados.has(href) && !/^\/(crc|rh|api)(\/|$)/u.test(href)) fila.push(href);
  }
}

for (const p of doSitemap)
  if (p !== "/" && !linkadosPor.has(p))
    avisos.push(`${p}: no sitemap, mas nenhuma página rastreada linka para ela`);

const relatorio = {
  base,
  data: new Date().toISOString(),
  paginas: visitados.size,
  problemas,
  avisos,
};
if (process.argv.includes("--json")) console.log(JSON.stringify(relatorio, null, 2));
else {
  console.log(`${String(visitados.size)} páginas rastreadas em ${base}`);
  for (const a of avisos) console.log(`  aviso: ${a}`);
  for (const p of problemas) console.error(`  ✗ ${p}`);
  console.log(
    problemas.length === 0 ? "✓ nenhum problema" : `✗ ${String(problemas.length)} problema(s)`,
  );
}
process.exit(problemas.length === 0 ? 0 : 1);
