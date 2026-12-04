#!/usr/bin/env node
/**
 * Mede o JavaScript e o CSS que cada página pública pede NO CARREGAMENTO
 * (scripts e modulepreload do HTML do servidor), em bytes gzip.
 *
 *   node scripts/medir-bundle.mjs <URL base> [--json] [--limites]
 *
 * As rotas medidas são as chaves de scripts/orcamento-de-bundle.json.
 * --limites compara com os tetos desse arquivo e sai com 1 se alguma página
 * passar do teto, não responder 200 ou não tiver teto. Serve contra produção
 * ou contra o servidor local do E2E (node scripts/servidor-site-e2e.mjs).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const base = (process.argv[2] ?? "http://127.0.0.1:3220").replace(/\/$/u, "");

// As rotas vêm do MESMO JSON dos tetos: uma lista aqui e outra lá divergiam em
// silêncio (rota medida sem teto passava sem ninguém ver).
const limites = JSON.parse(
  readFileSync(join(import.meta.dirname, "orcamento-de-bundle.json"), "utf8"),
);
const ROTAS = Object.keys(limites).filter((k) => k.startsWith("/"));
const problemas = [];

const cache = new Map();
async function tamanho(url) {
  if (!cache.has(url)) {
    const r = await fetch(url);
    const corpo = Buffer.from(await r.arrayBuffer());
    cache.set(url, gzipSync(corpo).length);
  }
  return cache.get(url);
}

const resultado = {};
for (const rota of ROTAS) {
  const resposta = await fetch(base + rota);
  // 404/500 com HTML pequeno cabe em qualquer teto: só 200 vale como medição.
  if (resposta.status !== 200) {
    problemas.push(`${rota}: HTTP ${String(resposta.status)} (esperado 200)`);
    continue;
  }
  const html = await resposta.text();
  const js = [
    ...new Set(
      // `[`, `,` e `s.src=`: a lista do carregador da home, que pede o JS
      // depois da primeira pintura (src/lib/js-depois-da-pintura.ts).
      [
        ...html.matchAll(
          /(?:modulepreload" href=|<script[^>]*src=|[[,]|s\.src=)"(\/assets\/[^"]+\.js)"/gu,
        ),
      ].map((m) => m[1]),
    ),
  ];
  const css = [
    ...new Set(
      [...html.matchAll(/<link rel="stylesheet" href="(\/assets\/[^"]+\.css)"/gu)].map((m) => m[1]),
    ),
  ];
  let jsGz = 0;
  for (const a of js) jsGz += await tamanho(base + a);
  let cssGz = 0;
  for (const a of css) cssGz += await tamanho(base + a);
  resultado[rota] = {
    arquivosJs: js.length,
    jsKbGz: Math.round(jsGz / 1024),
    cssKbGz: Math.round(cssGz / 1024),
    htmlKbGz: Math.round(gzipSync(html).length / 1024),
  };
}

if (process.argv.includes("--json")) console.log(JSON.stringify(resultado, null, 2));
else
  for (const [r, v] of Object.entries(resultado))
    console.log(
      `${r.padEnd(36)} JS ${String(v.jsKbGz).padStart(4)} KB (${String(v.arquivosJs)} arq.)  CSS ${String(v.cssKbGz).padStart(3)} KB  HTML ${String(v.htmlKbGz).padStart(3)} KB`,
    );

for (const p of problemas) console.error(`✗ ${p}`);
let falhou = problemas.length > 0;

if (process.argv.includes("--limites")) {
  for (const [rota, v] of Object.entries(resultado)) {
    const l = limites[rota];
    for (const k of ["jsKbGz", "cssKbGz", "htmlKbGz"]) {
      if (typeof l?.[k] !== "number") {
        console.error(`✗ ${rota}: sem teto de ${k} em orcamento-de-bundle.json`);
        falhou = true;
      } else if (v[k] > l[k]) {
        console.error(`✗ ${rota}: ${k} = ${String(v[k])} > teto ${String(l[k])}`);
        falhou = true;
      }
    }
  }
  if (!falhou) console.log("✓ dentro do orçamento");
}
process.exit(falhou ? 1 : 0);
