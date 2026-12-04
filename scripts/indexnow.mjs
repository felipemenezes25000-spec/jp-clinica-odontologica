#!/usr/bin/env node
/**
 * Avisa o Bing (e os demais buscadores do protocolo IndexNow) de URLs que
 * MUDARAM. O Bing alimenta a busca do Copilot e é uma das fontes do ChatGPT
 * Search. Não é ranqueamento garantido; é só um aviso de que a URL mudou.
 *
 *   node scripts/indexnow.mjs --desde <sha|AAAA-MM-DD>   # SIMULAÇÃO (padrão): só mostra
 *   node scripts/indexnow.mjs --desde <sha|data> --enviar # envio real
 *   node scripts/indexnow.mjs --urls /conteudo/x,/ --enviar
 *   node scripts/indexnow.mjs --tudo --enviar             # reenvio total, deliberado
 *
 * - Padrão é --simular; o envio real exige --enviar.
 * - Só URLs do host canônico, só as alteradas: --desde compara o <lastmod> do
 *   public/sitemap.xml com a data do commit (ou data) informada; --urls é lista
 *   explícita. Sem critério nada é enviado (--tudo é o reenvio total explícito).
 * - Áreas internas (/rh, /crc, /api) e o Disallow do public/robots.txt nunca vão.
 * - Valida host, chave, lote (10.000) e entidades XML; timeout de 15 s e retry
 *   com backoff para 429/5xx.
 *
 * RODE SÓ DEPOIS DO DEPLOY: o buscador confere a chave baixando
 * https://www.jpclinicaodontologica.com.br/<chave>.txt.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { buscarComRetry } from "../src/lib/monitor/http.ts";
import {
  SITE_INDEXNOW,
  interpretarStatus,
  lerSitemap,
  montarCorpo,
  selecionarUrls,
  validarCorpo,
} from "../src/lib/monitor/indexnow.ts";

const PUBLICO = join(import.meta.dirname, "..", "public");
const args = process.argv.slice(2);
const valor = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const FLAGS = ["--simular", "--enviar", "--desde", "--urls", "--tudo"];
const desconhecida = args.find((a) => a.startsWith("--") && !FLAGS.includes(a));
if (desconhecida) {
  console.error(`flag desconhecida: ${desconhecida} (aceitas: ${FLAGS.join(" ")})`);
  process.exit(2);
}
if (args.includes("--enviar") && args.includes("--simular")) {
  console.error("--enviar e --simular são excludentes");
  process.exit(2);
}
const enviar = args.includes("--enviar");

/** SHA vira a data do commit; data AAAA-MM-DD passa direto. */
function resolverDesde(v) {
  if (v === undefined) return undefined;
  if (/^\d{4}-\d{2}-\d{2}/u.test(v)) return v;
  if (!/^[0-9a-f]{7,40}$/iu.test(v)) {
    console.error("--desde aceita um SHA hexadecimal ou AAAA-MM-DD");
    process.exit(2);
  }
  try {
    return execFileSync("git", ["log", "-1", "--format=%cI", v], { encoding: "utf8" }).trim();
  } catch {
    console.error(`não consegui resolver o commit ${v}`);
    process.exit(2);
  }
}

const arquivoChave = readdirSync(PUBLICO).find((f) => /^[0-9a-f]{32}\.txt$/u.test(f));
if (arquivoChave === undefined) {
  console.error("Chave IndexNow não encontrada em public/<32 hex>.txt");
  process.exit(1);
}
const chave = arquivoChave.replace(/\.txt$/u, "");
if (readFileSync(join(PUBLICO, arquivoChave), "utf8").trim() !== chave) {
  console.error("O conteúdo do arquivo da chave não é o próprio nome");
  process.exit(1);
}

const entradas = lerSitemap(readFileSync(join(PUBLICO, "sitemap.xml"), "utf8"));
const robotsTexto = existsSync(join(PUBLICO, "robots.txt"))
  ? readFileSync(join(PUBLICO, "robots.txt"), "utf8")
  : undefined;
const lista = valor("--urls")
  ?.split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const desde = resolverDesde(valor("--desde"));
const selecao = selecionarUrls(entradas, {
  ...(desde ? { desde } : {}),
  ...(lista ? { lista } : {}),
  ...(args.includes("--tudo") ? { tudo: true } : {}),
  ...(robotsTexto ? { robotsTexto } : {}),
});

// Agrupa por motivo: 11 páginas sem lastmod são UMA informação, não 11 linhas.
const porMotivo = Map.groupBy(selecao.descartadas, (d) => d.motivo);
for (const [motivo, lista] of porMotivo) {
  console.error(`descartadas (${String(lista.length)}): ${motivo}`);
  for (const d of lista.slice(0, 3)) console.error(`  ${d.url}`);
  if (lista.length > 3) console.error(`  … e mais ${String(lista.length - 3)}`);
}
if (selecao.truncadas > 0)
  console.error(`${String(selecao.truncadas)} URLs cortadas pelo limite do lote`);

if (selecao.enviar.length === 0) {
  console.log("Nenhuma URL alterada para enviar (use --desde, --urls ou --tudo). Nada a fazer.");
  process.exit(enviar && desde === undefined && !lista && !args.includes("--tudo") ? 2 : 0);
}

const corpo = montarCorpo(chave, arquivoChave, selecao.enviar);
const erros = validarCorpo(corpo);
if (erros.length > 0) {
  console.error(`Corpo inválido:\n- ${erros.join("\n- ")}`);
  process.exit(1);
}

if (!enviar) {
  console.log(
    `SIMULAÇÃO (nada enviado). Host: ${corpo.host}; chave em ${corpo.keyLocation}; ${String(corpo.urlList.length)} URLs:`,
  );
  for (const u of corpo.urlList) console.log(`  ${u}`);
  console.log("Para enviar de verdade, repita com --enviar (só depois do deploy).");
  process.exit(0);
}

try {
  const r = await buscarComRetry(
    "https://api.indexnow.org/indexnow",
    {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify(corpo),
    },
    {
      tentativas: 3,
      baseMs: 2000,
      maxMs: 15_000,
      timeoutMs: 15_000,
      statusFatais: [],
      aceitarStatus: [400, 403, 422],
    },
  );
  const s = interpretarStatus(r.status);
  console.log(
    `IndexNow: HTTP ${String(r.status)} (${s.mensagem}) para ${String(corpo.urlList.length)} URLs de ${SITE_INDEXNOW}`,
  );
  process.exit(s.ok ? 0 : 1);
} catch (e) {
  const status = typeof e?.status === "number" ? interpretarStatus(e.status).mensagem : "";
  console.error(`IndexNow falhou: ${String(e?.message ?? e)}${status ? ` (${status})` : ""}`);
  process.exit(1);
}
