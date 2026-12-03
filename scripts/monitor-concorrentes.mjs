#!/usr/bin/env node
/**
 * MONITOR DE CONCORRENTES — só o que é público e observável.
 *
 *   node scripts/monitor-concorrentes.mjs            # imprime o retrato e as mudanças
 *   node scripts/monitor-concorrentes.mjs --gravar   # grava docs/monitoramento/concorrentes.json
 *
 * Para cada URL de scripts/monitor-concorrentes.json: confere o robots.txt do
 * domínio, lê o HTML público e guarda title, description, H1, H2, tipos de
 * JSON-LD, nº de URLs do sitemap declarado e um hash do texto. Compara com o
 * retrato anterior e lista o que mudou. Uma requisição por vez, com pausa.
 * Não lê área logada, não envia formulário, não estima tráfego nem receita.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const RAIZ = join(import.meta.dirname, "..");
const SAIDA = join(RAIZ, "docs/monitoramento/concorrentes.json");
const AGENTE = "JPClinicaMonitor/1.0 (+https://www.jpclinicaodontologica.com.br)";
const { concorrentes } = JSON.parse(
  readFileSync(join(import.meta.dirname, "monitor-concorrentes.json"), "utf8"),
);
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const pegar = (h, re) =>
  [...h.matchAll(re)].map((m) =>
    (m[1] ?? "")
      .replace(/<[^>]+>/gu, "")
      .replace(/\s+/gu, " ")
      .trim(),
  );

async function texto(url) {
  const r = await fetch(url, {
    headers: { "user-agent": AGENTE },
    signal: AbortSignal.timeout(20_000),
  });
  return { status: r.status, corpo: r.ok ? await r.text() : "" };
}

/** Regras do grupo "*" do robots.txt; suficiente para leitura educada. */
function permitido(robots, caminho) {
  let ativo = false;
  const proibidos = [];
  const sitemaps = [];
  for (const linha of robots.split(/\r?\n/u)) {
    const [chave, ...resto] = linha.split(":");
    const valor = resto.join(":").trim();
    const k = (chave ?? "").trim().toLowerCase();
    if (k === "user-agent") ativo = valor === "*";
    else if (k === "disallow" && ativo && valor) proibidos.push(valor);
    else if (k === "sitemap") sitemaps.push(valor);
  }
  return { ok: !proibidos.some((p) => caminho.startsWith(p)), sitemaps };
}

const anterior = existsSync(SAIDA) ? JSON.parse(readFileSync(SAIDA, "utf8")) : { retratos: {} };
const retratos = {};
const mudancas = [];

for (const c of concorrentes) {
  if (!c.url) continue;
  const u = new URL(c.url);
  try {
    const robots = await texto(`${u.origin}/robots.txt`);
    const regra = permitido(robots.corpo, u.pathname);
    if (!regra.ok) {
      retratos[c.nome] = { url: c.url, pulado: "robots.txt não permite" };
      continue;
    }
    await pausa(1000);
    const pagina = await texto(c.url);
    const h = pagina.corpo;
    let urlsNoSitemap = null;
    if (regra.sitemaps[0]) {
      await pausa(1000);
      const sm = await texto(regra.sitemaps[0]);
      urlsNoSitemap = (sm.corpo.match(/<loc>/gu) ?? []).length;
    }
    const tipos = new Set();
    for (const bloco of pegar(h, /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gu)) {
      for (const m of bloco.matchAll(/"@type"\s*:\s*"([^"]+)"/gu)) tipos.add(m[1]);
    }
    const visivel = h
      .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gu, "")
      .replace(/<[^>]+>/gu, " ");
    retratos[c.nome] = {
      url: c.url,
      status: pagina.status,
      titulo: pegar(h, /<title[^>]*>([\s\S]*?)<\/title>/gu)[0] ?? null,
      descricao: pegar(h, /<meta name="description" content="([^"]*)"/gu)[0] ?? null,
      h1: pegar(h, /<h1[^>]*>([\s\S]*?)<\/h1>/gu),
      h2: pegar(h, /<h2[^>]*>([\s\S]*?)<\/h2>/gu).slice(0, 25),
      tiposJsonLd: [...tipos].sort(),
      urlsNoSitemap,
      hashTexto: createHash("sha256")
        .update(visivel.replace(/\s+/gu, " "))
        .digest("hex")
        .slice(0, 16),
    };
  } catch (e) {
    retratos[c.nome] = { url: c.url, erro: String(e?.message ?? e).slice(0, 120) };
  }
  const a = anterior.retratos?.[c.nome];
  const n = retratos[c.nome];
  if (a) {
    for (const k of [
      "titulo",
      "descricao",
      "h1",
      "h2",
      "tiposJsonLd",
      "urlsNoSitemap",
      "hashTexto",
    ]) {
      if (JSON.stringify(a[k]) !== JSON.stringify(n[k])) mudancas.push(`${c.nome}: ${k} mudou`);
    }
  }
  await pausa(1000);
}

const saida = { data: new Date().toISOString(), retratos, mudancas };
console.log(JSON.stringify(saida, null, 2));
if (process.argv.includes("--gravar")) {
  mkdirSync(dirname(SAIDA), { recursive: true });
  writeFileSync(SAIDA, `${JSON.stringify({ data: saida.data, retratos }, null, 2)}\n`);
}
