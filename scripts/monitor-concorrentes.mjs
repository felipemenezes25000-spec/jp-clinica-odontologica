#!/usr/bin/env node
/**
 * MONITOR DE CONCORRENTES — só o que é público e observável.
 *
 *   node scripts/monitor-concorrentes.mjs            # imprime o retrato e as mudanças
 *   node scripts/monitor-concorrentes.mjs --gravar   # grava docs/monitoramento/concorrentes/AAAA-MM-DD.json
 *   node scripts/monitor-concorrentes.mjs --texto    # também imprime títulos/H1/H2 (SÓ no console)
 *   node scripts/monitor-concorrentes.mjs --comparativo  # matriz de intenção JP x concorrentes, SÓ lê snapshots
 *
 * Para cada URL de scripts/monitor-concorrentes.json: confere o robots.txt
 * (RFC 9309: Allow, curingas, grupo do nosso agente; robots fora do ar, 401, 403
 * ou 429 = NÃO coletar; cada redirecionamento é reconferido), lê o HTML público
 * e guarda metadados observáveis e hashes (esquema 2: título/descrição/headings
 * em hash, canonical, meta robots, links, tipos de JSON-LD, serviços por
 * vocabulário controlado, sinais locais, endereço público, sitemap, hash do corpo).
 *
 * 403, erro de rede, robots negado e corpo vazio viram LACUNA, não retrato:
 * nunca contornamos bloqueio nem trocamos User-Agent. O diff compara apenas
 * retratos ok com o último retrato ok do mesmo concorrente. Cada --gravar cria
 * um snapshot novo (flag "wx"); o histórico nunca é sobrescrito. Uma requisição
 * por vez, com pausa, retry curto para 429/5xx. Não lê área logada, não envia
 * formulário, não estima tráfego nem receita.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { coletarConcorrente } from "../src/lib/monitor/coleta.ts";
import {
  avisosConfig,
  pendentes,
  urlDoConcorrente,
  validarConfig,
} from "../src/lib/monitor/config.ts";
import { montarMatriz, relatorioComparativo } from "../src/lib/monitor/intencoes.ts";
import {
  cobertura,
  compararRetratos,
  descreverMudanca,
  extrairTextos,
  lacunasPersistentes,
} from "../src/lib/monitor/retrato.ts";
import {
  LIMITACOES_PADRAO,
  gravarRelatorioDeMudancas,
  gravarSnapshot,
  lerSnapshots,
  ultimoOkPorConcorrente,
} from "../src/lib/monitor/snapshots.ts";

const RAIZ = join(import.meta.dirname, "..");
const PASTA = join(RAIZ, "docs/monitoramento/concorrentes");
const AGENTE = "JPClinicaMonitor/1.0 (+https://www.jpclinicaodontologica.com.br)";
const config = JSON.parse(
  readFileSync(join(import.meta.dirname, "monitor-concorrentes.json"), "utf8"),
);

const problemas = validarConfig(config);
if (problemas.length > 0) {
  console.error(`monitor-concorrentes.json inválido:\n- ${problemas.join("\n- ")}`);
  process.exit(2);
}
for (const a of avisosConfig(config)) console.warn(`Aviso do catálogo: ${a}`);

const historico = lerSnapshots(PASTA);

// --comparativo: LEITOR de snapshots já gravados, não coleta nada.
if (process.argv.includes("--comparativo")) {
  const md = relatorioComparativo(
    montarMatriz({ snapshots: historico, concorrentes: config.concorrentes }),
    new Date().toISOString().slice(0, 10),
  );
  console.log(md);
  if (process.argv.includes("--gravar")) {
    mkdirSync(PASTA, { recursive: true });
    const arq = join(PASTA, `comparativo-${new Date().toISOString().slice(0, 10)}.md`);
    writeFileSync(arq, md, { flag: "wx" });
    console.log(`Gravado em ${arq}`);
  }
  process.exit(0);
}

const ultimoOk = ultimoOkPorConcorrente(historico);
const retratos = {};
const mudancas = [];
const textos = {};
const notas = {};

for (const c of config.concorrentes) {
  const url = urlDoConcorrente(c);
  if (url === null) continue;
  const r = await coletarConcorrente(url, { agente: AGENTE });
  retratos[c.nome] = r.retrato;
  if (r.notas.length > 0) notas[c.nome] = r.notas;
  if (r.retrato.estado === "ok" && r.html !== null && process.argv.includes("--texto"))
    textos[c.nome] = extrairTextos(r.html);
  for (const m of compararRetratos(ultimoOk[c.nome] ?? null, r.retrato)) {
    mudancas.push({ nome: c.nome, ...m });
  }
  await new Promise((ok) => setTimeout(ok, 1000));
}

const snapshot = {
  esquema: 2,
  data: new Date().toISOString(),
  retratos,
  mudancas,
  cobertura: cobertura(retratos),
  pendentesDeIdentificacao: pendentes(config),
  limitacoes: [...LIMITACOES_PADRAO],
};
console.log(JSON.stringify(snapshot, null, 2));
console.log(`\nCobertura: ${snapshot.cobertura.texto} concorrentes lidos.`);
for (const n of snapshot.pendentesDeIdentificacao)
  console.log(`Pendente de identificação (sem URL): ${n}`);
for (const [nome, r] of Object.entries(retratos)) {
  if (r.estado === "lacuna") console.log(`Sem leitura: ${nome}: ${r.motivoLacuna}`);
}
for (const [nome, n] of Object.entries(notas)) console.log(`Nota: ${nome}: ${n.join("; ")}`);
for (const m of mudancas) console.log(descreverMudanca(m.nome, m));
const persistentes = lacunasPersistentes([...historico.map((h) => h.retratos), retratos]);
for (const n of persistentes)
  console.log(
    `Pendência MANUAL: ${n} sem leitura há 3 rodadas; abrir no navegador e conferir (não contornar bloqueio).`,
  );
if (process.argv.includes("--texto")) console.log(JSON.stringify(textos, null, 2));

if (process.argv.includes("--gravar")) {
  const agora = new Date();
  console.log(`Gravado em ${gravarSnapshot(PASTA, agora, snapshot)}`);
  console.log(`Relatório de mudanças em ${gravarRelatorioDeMudancas(PASTA, agora, snapshot)}`);
}
