#!/usr/bin/env node
/**
 * RELATÓRIO TEMPORAL AEO — somente leitura. Lê todos os docs/monitoramento/aeo/AAAA-MM.jsonl
 * (e as amostras manuais em docs/monitoramento/aeo/manual/) e imprime tabelas com
 * denominadores explícitos. Não faz rede, não gasta nada, não altera o histórico.
 *
 *   node scripts/relatorio-aeo.mjs                         # Markdown no terminal
 *   node scripts/relatorio-aeo.mjs --formato csv --saida relatorio.csv
 *   node scripts/relatorio-aeo.mjs --baseline 2026-12 --mes 2027-01
 *
 * Flags: --pasta DIR  --formato md|json|csv  --saida ARQ (nunca sobrescreve)
 *        --minimo N (válidas por célula; padrão 5)  --baseline AAAA-MM --mes AAAA-MM  --ajuda
 *
 * Sem dados gravados, diz "não medido". Veja docs/auditoria/AEO-GEO-MONITORAMENTO.md.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";

import { lerAmostrasManuais, lerLinhasDaPasta } from "../src/lib/aeo/registro.ts";
import {
  MINIMO_POR_CELULA,
  compararBaseline,
  montarRelatorio,
  relatorioCsv,
  relatorioMarkdown,
} from "../src/lib/aeo/relatorio.ts";

const RAIZ = join(import.meta.dirname, "..");
const FLAGS = ["--pasta", "--formato", "--saida", "--minimo", "--baseline", "--mes", "--ajuda"];

function usar(msg) {
  console.error(`Erro: ${msg}\nFlags aceitas: ${FLAGS.join(" ")}`);
  process.exit(2);
}

const valores = new Map();
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const nome = argv[i];
  if (!FLAGS.includes(nome)) usar(`flag desconhecida: ${nome}`);
  if (nome === "--ajuda") {
    valores.set(nome, true);
    continue;
  }
  const v = argv[++i];
  if (v === undefined || v.startsWith("--")) usar(`${nome} exige um valor`);
  valores.set(nome, v);
}
if (valores.has("--ajuda")) {
  console.log(`Flags aceitas: ${FLAGS.join(" ")}\nVeja o cabeçalho de scripts/relatorio-aeo.mjs.`);
  process.exit(0);
}

const formato = valores.get("--formato") ?? "md";
if (!["md", "json", "csv"].includes(formato)) usar("--formato é md, json ou csv");
const minimo = valores.has("--minimo") ? Number(valores.get("--minimo")) : MINIMO_POR_CELULA;
if (!Number.isInteger(minimo) || minimo < 1) usar("--minimo precisa ser um inteiro positivo");
const mes = /^\d{4}-\d{2}$/u;
const baseline = valores.get("--baseline");
const atual = valores.get("--mes");
if ((baseline === undefined) !== (atual === undefined)) usar("--baseline e --mes vêm juntos");
if (baseline !== undefined && (!mes.test(baseline) || !mes.test(atual))) usar("meses são AAAA-MM");

const pasta = valores.has("--pasta")
  ? resolve(valores.get("--pasta"))
  : join(RAIZ, "docs/monitoramento/aeo");

const lerJson = (arq) => JSON.parse(readFileSync(join(RAIZ, arq), "utf8"));
const concorrentes = lerJson("scripts/monitor-concorrentes.json").concorrentes ?? [];
const diretorios = lerJson("docs/auditoria/aeo-conjuntos/diretorios.json").diretorios;

const relatorio = montarRelatorio(
  lerLinhasDaPasta(pasta),
  lerAmostrasManuais(join(pasta, "manual")),
  {
    minimoPorCelula: minimo,
    diretorios,
    dominiosConcorrentes: concorrentes.flatMap((c) => c.dominios ?? []),
  },
);
const comparacao = baseline === undefined ? [] : compararBaseline(relatorio, baseline, atual);

const saida =
  formato === "json"
    ? `${JSON.stringify({ relatorio, comparacao }, null, 2)}\n`
    : formato === "csv"
      ? relatorioCsv(relatorio)
      : `${relatorioMarkdown(relatorio, comparacao)}\n`;

if (valores.has("--saida")) {
  const arq = valores.get("--saida");
  // wx: nunca sobrescreve um relatório existente.
  writeFileSync(isAbsolute(arq) ? arq : resolve(arq), saida, { flag: "wx" });
  console.log(`Relatório gravado em ${arq}`);
} else {
  process.stdout.write(saida);
}
