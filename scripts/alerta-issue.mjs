#!/usr/bin/env node
/**
 * Decide o que fazer com as issues do monitor de produção. NÃO chama o GitHub:
 * lê as issues abertas de um arquivo (saída de `gh issue list --json
 * number,title`), imprime as ações em JSON e grava o corpo final da issue. Quem
 * executa as ações é o workflow (monitor-producao.yml), com `gh`.
 *
 *   node scripts/alerta-issue.mjs --resultados "success failure success" \
 *     --issues issues.json --corpo-base corpo-issue.md --saida-corpo corpo-final.md \
 *     --titulo "..." --rotulo monitor-producao --execucao <url> --site <url>
 *
 * Cada argumento tem um equivalente em variável de ambiente (RESULTADOS,
 * TITULO_ISSUE, ROTULO_ISSUE, EXECUCAO, SITE). Lógica e testes:
 * src/lib/monitor-producao/alerta.ts e alerta.test.ts.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

import { decidirAlerta, montarCorpoFinal } from "../src/lib/monitor-producao/alerta.ts";
import { TITULO_ISSUE, ROTULO_ISSUE } from "../src/lib/monitor-producao/verificacoes.ts";

const args = process.argv.slice(2);
const valor = (nome, ambiente, padrao = "") => {
  const i = args.indexOf(`--${nome}`);
  if (i >= 0 && args[i + 1] !== undefined) return args[i + 1];
  return process.env[ambiente] ?? padrao;
};
const ler = (caminho) =>
  caminho !== "" && existsSync(caminho) ? readFileSync(caminho, "utf8") : "";

const resultados = valor("resultados", "RESULTADOS");
const titulo = valor("titulo", "TITULO_ISSUE", TITULO_ISSUE);
const rotulo = valor("rotulo", "ROTULO_ISSUE", ROTULO_ISSUE);
const execucao = valor("execucao", "EXECUCAO", "execução manual");
const site = valor("site", "SITE", "o site");

let issuesAbertas = [];
const bruto = ler(valor("issues", "ISSUES_JSON_ARQUIVO"));
if (bruto.trim() !== "") {
  try {
    const lista = JSON.parse(bruto);
    if (Array.isArray(lista)) issuesAbertas = lista;
  } catch {
    // Lista ilegível: sem ela o script não sabe se há issue. Falha alto, em vez
    // de abrir uma segunda issue em silêncio.
    console.error("alerta-issue: o arquivo de issues não é JSON válido");
    process.exit(2);
  }
}

const acoes = decidirAlerta({
  resultados,
  titulo,
  rotulo,
  issuesAbertas,
  execucao,
  data: new Date().toISOString().slice(0, 10),
});

const arquivoCorpo = valor("saida-corpo", "CORPO_FINAL_ARQUIVO");
if (arquivoCorpo !== "") {
  writeFileSync(
    arquivoCorpo,
    montarCorpoFinal({
      corpoDoVerificador: ler(valor("corpo-base", "CORPO_BASE_ARQUIVO")),
      site,
      resultados,
      execucao,
    }),
  );
}

console.log(JSON.stringify(acoes));
