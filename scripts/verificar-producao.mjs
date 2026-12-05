#!/usr/bin/env node
/**
 * Verificador de produção — chamado pelo workflow diário (monitor-producao.yml)
 * e utilizável à mão contra qualquer base.
 *
 *   node scripts/verificar-producao.mjs <URL base> [--corpo-issue <arquivo>] [--json]
 *
 * Percorre TODAS as URLs do /sitemap.xml publicado (home, tratamentos,
 * /conteudo e artigos) e confere: 200, canonical, JSON-LD parseável e do tipo
 * esperado, cabeçalhos de segurança (home e um artigo), 404 real em slug
 * inexistente, robots.txt, llms.txt (tratamentos e artigos presentes) e o
 * redirecionamento http→https. Sai com 1 se houver qualquer problema.
 *
 * Com --corpo-issue grava o texto da issue do GitHub (só caminhos públicos e
 * mensagens técnicas; nenhum dado pessoal). Só leitura; sem dependências;
 * a lógica mora em src/lib/monitor-producao/ (testada com vitest).
 */
import { writeFileSync } from "node:fs";

import { avisosDeReferencias } from "../src/lib/monitor-producao/referencias.ts";
import { verificarProducao } from "../src/lib/monitor-producao/executar.ts";
import { montarCorpoDaIssue } from "../src/lib/monitor-producao/verificacoes.ts";

const args = process.argv.slice(2);
const base = (
  args.find((a) => /^https?:\/\//u.test(a)) ?? "https://www.jpclinicaodontologica.com.br"
).replace(/\/+$/u, "");
const iCorpo = args.indexOf("--corpo-issue");
const arquivoCorpo = iCorpo >= 0 ? args[iCorpo + 1] : undefined;

const { problemas, verificadas } = await verificarProducao({ base });
// Aviso, não falha: referência perecível vencida não derruba o CI nem abre issue.
const avisos = avisosDeReferencias(new Date().toISOString().slice(0, 10));

if (arquivoCorpo !== undefined && problemas.length > 0) {
  const execucao =
    process.env["GITHUB_SERVER_URL"] !== undefined
      ? `${process.env["GITHUB_SERVER_URL"]}/${process.env["GITHUB_REPOSITORY"] ?? ""}/actions/runs/${process.env["GITHUB_RUN_ID"] ?? ""}`
      : "execução manual";
  writeFileSync(arquivoCorpo, montarCorpoDaIssue(problemas, { site: base, execucao, verificadas }));
}

if (args.includes("--json"))
  console.log(JSON.stringify({ base, verificadas, problemas, avisos }, null, 2));
else {
  console.log(`${String(verificadas)} URLs verificadas em ${base}`);
  for (const p of problemas) console.error(`  ✗ ${p}`);
  for (const a of avisos) console.warn(`  ! aviso: ${a}`);
  console.log(
    problemas.length === 0 ? "✓ nenhum problema" : `✗ ${String(problemas.length)} problema(s)`,
  );
}
process.exit(problemas.length === 0 ? 0 : 1);
