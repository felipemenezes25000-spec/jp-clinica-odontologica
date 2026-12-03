#!/usr/bin/env node
/**
 * Avisa Bing (e os demais buscadores do protocolo IndexNow) das URLs do
 * sitemap. O Bing alimenta a busca do Copilot e é uma das fontes do ChatGPT
 * Search, e as páginas de tratamento não apareciam em nenhuma busca testada
 * em 03/12/2026 — só a home.
 *
 *   node scripts/indexnow.mjs            # envia
 *   node scripts/indexnow.mjs --simular  # só mostra o que enviaria
 *
 * RODE SÓ DEPOIS DO DEPLOY: o buscador confere a chave baixando
 * https://www.jpclinicaodontologica.com.br/<chave>.txt. Não é ranqueamento
 * garantido; é só um aviso de que a URL existe/mudou.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const SITE = "https://www.jpclinicaodontologica.com.br";
const PUBLICO = join(import.meta.dirname, "..", "public");

const arquivoChave = readdirSync(PUBLICO).find((f) => /^[0-9a-f]{32}\.txt$/u.test(f));
if (arquivoChave === undefined) {
  console.error("Chave IndexNow não encontrada em public/<32 hex>.txt");
  process.exit(1);
}
const chave = arquivoChave.replace(/\.txt$/u, "");

const sitemap = readFileSync(join(PUBLICO, "sitemap.xml"), "utf8");
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/gu)].map((m) => m[1]);

const corpo = {
  host: new URL(SITE).host,
  key: chave,
  keyLocation: `${SITE}/${arquivoChave}`,
  urlList: urls,
};

if (process.argv.includes("--simular")) {
  console.log(JSON.stringify(corpo, null, 2));
  process.exit(0);
}

const r = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify(corpo),
});
console.log(`IndexNow: HTTP ${String(r.status)} para ${String(urls.length)} URLs`);
process.exit(r.ok ? 0 : 1);
