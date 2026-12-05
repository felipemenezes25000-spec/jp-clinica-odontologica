#!/usr/bin/env node
/**
 * RELATÓRIO SEMANAL DO SEARCH CONSOLE — somente leitura, pela API oficial.
 *
 *   node scripts/relatorio-search-console.mjs                 # DIAGNÓSTICO (padrão): não consulta nada
 *   GSC_CREDENCIAIS_JSON='{…}' node scripts/relatorio-search-console.mjs --executar
 *
 * Flags: --executar  [--inspecionar N]  [--data-state final|all]  [--ajuda]
 *
 * Credenciais SÓ por variável de ambiente (nunca impressas nem gravadas):
 *   GSC_CREDENCIAIS_JSON            o JSON da conta de serviço, inteiro; ou
 *   GSC_CLIENT_EMAIL + GSC_PRIVATE_KEY
 *   GSC_SITE_URL                    opcional; padrão https://www.jpclinicaodontologica.com.br/
 * Escopo: webmasters.readonly. Passo a passo para criar a conta de serviço:
 * docs/auditoria/SEO-LOCAL.md ("Relatório semanal do Search Console").
 *
 * Sem credenciais: imprime "indisponível: sem credenciais", grava um resumo
 * com status "sem_credenciais" e NENHUM número, e sai com 0 (o workflow
 * semanal não pode ficar vermelho antes de o dono criar a conta).
 * Códigos de saída: 0 ok / sem credenciais / diagnóstico; 2 uso errado;
 * 3 credencial inválida ou sem permissão; 1 erro de rede/HTTP.
 *
 * Saída (nunca sobrescreve): docs/monitoramento/search-console/AAAA-Wnn-<runId>.json e .md
 */
import { join } from "node:path";

import { gerarRunId } from "../src/lib/aeo/registro.ts";
import { janelaSemanal } from "../src/lib/search-console/janela.ts";
import { gravarRelatorio } from "../src/lib/search-console/registro.ts";
import {
  PROPRIEDADE_PADRAO,
  TETO_INSPECOES,
  gerarRelatorio,
} from "../src/lib/search-console/relatorio.ts";

const RAIZ = join(import.meta.dirname, "..");
const PASTA = join(RAIZ, "docs/monitoramento/search-console");
const FLAGS = "--executar --inspecionar N --data-state final|all --ajuda";

function lerArgs(argv) {
  const a = { executar: false, inspecionar: 0, dataState: "final", ajuda: false };
  for (let i = 0; i < argv.length; i++) {
    const f = argv[i];
    if (f === "--executar") a.executar = true;
    else if (f === "--ajuda") a.ajuda = true;
    else if (f === "--inspecionar") {
      const n = Number(argv[++i]);
      if (!Number.isInteger(n) || n < 0 || n > TETO_INSPECOES)
        throw new Error(`--inspecionar vai de 0 a ${String(TETO_INSPECOES)}`);
      a.inspecionar = n;
    } else if (f === "--data-state") {
      const v = argv[++i];
      if (v !== "final" && v !== "all") throw new Error("--data-state é final ou all");
      a.dataState = v;
    } else throw new Error(`flag desconhecida: ${f}`);
  }
  return a;
}

let args;
try {
  args = lerArgs(process.argv.slice(2));
} catch (e) {
  console.error(`Erro: ${e.message}\nFlags aceitas: ${FLAGS}`);
  process.exit(2);
}
if (args.ajuda) {
  console.log(`Flags aceitas: ${FLAGS}\nVeja o cabeçalho de scripts/relatorio-search-console.mjs.`);
  process.exit(0);
}

const agora = new Date();
const temCredencial = Boolean(
  process.env.GSC_CREDENCIAIS_JSON?.trim() ||
  process.env.GSC_CLIENT_EMAIL?.trim() ||
  process.env.GSC_PRIVATE_KEY?.trim(),
);

if (!args.executar) {
  const j = janelaSemanal(agora);
  console.log(
    [
      "DIAGNÓSTICO (nada foi consultado; use --executar).",
      `Propriedade: ${process.env.GSC_SITE_URL?.trim() || PROPRIEDADE_PADRAO}`,
      `Período que seria lido: ${j.inicio} a ${j.fim} (termina ${String(j.atrasoDias)} dias antes de hoje, por causa do atraso do Search Console)`,
      `Credenciais no ambiente: ${temCredencial ? "presentes (valor não exibido)" : "ausentes: o relatório sairia como sem_credenciais"}`,
      `Inspeção de URL: ${String(args.inspecionar)} (teto ${String(TETO_INSPECOES)}; cota oficial 2.000/dia e 600/min)`,
    ].join("\n"),
  );
  process.exit(0);
}

const relatorio = await gerarRelatorio({
  env: process.env,
  hoje: agora,
  runId: gerarRunId(agora),
  inspecionar: args.inspecionar,
  dataState: args.dataState,
});
const { json, md } = gravarRelatorio(PASTA, relatorio);

console.log(`Search Console ${relatorio.semana}: ${relatorio.status} — ${relatorio.mensagem}`);
if (relatorio.numeros !== null) {
  const t = relatorio.numeros.total;
  console.log(
    `Período ${relatorio.periodo.inicio} a ${relatorio.periodo.fim}: ${String(t.cliques)} cliques, ${String(t.impressoes)} impressões (consultas ocultas pela API: ${String(relatorio.numeros.consultasOcultas.impressoes)} impressões).`,
  );
}
console.log(`Arquivos: ${json}\n          ${md}`);

if (relatorio.status === "credencial_invalida" || relatorio.status === "sem_permissao")
  process.exit(3);
process.exit(relatorio.status === "erro" ? 1 : 0);
