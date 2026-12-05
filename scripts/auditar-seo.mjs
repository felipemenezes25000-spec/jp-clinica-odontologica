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
 * varredura que bateu no teto de páginas.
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
  conferirImagemSocial,
  conferirQueryDeCampanha,
} from "../src/lib/monitor-producao/pagina.ts";
import { SEM_BREADCRUMB } from "../src/lib/monitor-producao/verificacoes.ts";

const TETO_DE_PAGINAS = 80;
const QUERY_DE_CAMPANHA =
  "?utm_source=google&utm_medium=organic&utm_campaign=gbp&gclid=teste&fbclid=teste";

const base = (
  process.argv.slice(2).find((a) => /^https?:\/\//u.test(a)) ??
  "https://www.jpclinicaodontologica.com.br"
).replace(/\/$/u, "");
const host = new URL(base).host;
const local = base.includes("127.0.0.1") || base.includes("localhost");
const semImagens = process.argv.includes("--sem-imagens");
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
/** caminho → URL absoluta do sitemap (a que o canonical tem de repetir). */
const locDoCaminho = new Map();
for (const u of pegar(sitemap.html, /<loc>([^<]+)<\/loc>/gu)) {
  const url = new URL(u);
  if (url.host !== host && !local) problemas.push(`sitemap com host estranho: ${u}`);
  locDoCaminho.set(url.pathname, u);
}
const doSitemap = [...locDoCaminho.keys()];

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
const imagensSociais = new Map(); // url da imagem → primeira página que a usa
let paginasHtml = 0;

while (fila.length > 0 && visitados.size < TETO_DE_PAGINAS) {
  const caminho = fila.shift();
  if (visitados.has(caminho)) continue;
  const r = await obter(caminho);
  visitados.set(caminho, r.status);
  if (r.status !== 200) {
    problemas.push(`${caminho}: HTTP ${String(r.status)}`);
    continue;
  }
  if (!r.tipo.includes("text/html")) continue;
  paginasHtml++;
  const h = r.html;
  const noSitemap = locDoCaminho.has(caminho);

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
    const titulo = pegar(h, /<title[^>]*>([^<]*)<\/title>/gu)[0];
    const descricao =
      /<meta\b(?=[^>]*\b(?:name|property)="description")[^>]*\bcontent="([^"]*)"/u.exec(h)?.[1];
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

if (fila.some((c) => !visitados.has(c)))
  avisos.push(
    `varredura parou no teto de ${String(TETO_DE_PAGINAS)} páginas: ainda havia páginas na fila`,
  );

for (const p of doSitemap)
  if (p !== "/" && !linkadosPor.has(p))
    avisos.push(`${p}: no sitemap, mas nenhuma página rastreada linka para ela`);

// og:image: uma requisição por imagem distinta (poucas), só o status e o tipo.
if (!semImagens) {
  for (const [url, pagina] of imagensSociais) {
    try {
      const r = await fetch(url, { redirect: "manual" });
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
