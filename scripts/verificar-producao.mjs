#!/usr/bin/env node
/**
 * Verificador de produção — chamado pelo workflow diário (monitor-producao.yml)
 * e utilizável à mão contra qualquer base.
 *
 *   node scripts/verificar-producao.mjs <URL base> [--corpo-issue <arquivo>] [--json]
 *        [--esperar-sha <sha|HEAD|origin/main>] [--alias-vercel <URL *.vercel.app>]
 *        [--grafo-como-aviso]
 *
 * Percorre TODAS as URLs do /sitemap.xml publicado e confere: 200, canonical,
 * JSON-LD parseável, do tipo esperado e sem @id solto, cache e X-Robots-Tag das
 * páginas, cabeçalhos de segurança (home e um artigo), 404 real em slug
 * inexistente (sem cache de borda), robots.txt, llms.txt (todas as URLs do
 * sitemap, nenhuma privada), llms-full.txt (noindex), http→https e apex→www.
 * Sai com 1 se houver qualquer problema.
 *
 * VERSÃO NO AR: a home devolve X-JP-Build (SHA curto do deploy). O script
 * imprime o valor ("não identificado" se o cabeçalho não existir, sem
 * reprovar). Com --esperar-sha, divergência (ou ausência) reprova; aceita um
 * SHA, HEAD (git rev-parse) ou origin/main (git ls-remote, só leitura).
 *
 * --alias-vercel: URL pública *.vercel.app do projeto; o app tem de mandar
 * X-Robots-Tag: noindex nela (alias protegido por login só gera aviso).
 *
 * Com --corpo-issue grava o texto da issue do GitHub (só caminhos públicos e
 * mensagens técnicas; nenhum dado pessoal). Só leitura; sem dependências;
 * a lógica mora em src/lib/monitor-producao/ (testada com vitest).
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

import { avisosDeReferencias } from "../src/lib/monitor-producao/referencias.ts";
import { verificarProducao } from "../src/lib/monitor-producao/executar.ts";
import { montarCorpoDaIssue } from "../src/lib/monitor-producao/verificacoes.ts";

const args = process.argv.slice(2);
const base = (
  args.find((a) => /^https?:\/\//u.test(a)) ?? "https://www.jpclinicaodontologica.com.br"
).replace(/\/+$/u, "");
const valorDe = (nome) => {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
};
const arquivoCorpo = valorDe("--corpo-issue");

/** SHA literal, ou HEAD / origin/main resolvidos pelo git (somente leitura). */
function resolverSha(pedido) {
  if (pedido === undefined) return undefined;
  const git = (...a) => execFileSync("git", a, { encoding: "utf8", timeout: 30000 }).trim();
  if (pedido === "HEAD") return git("rev-parse", "HEAD");
  if (pedido === "origin/main")
    return git("ls-remote", "origin", "refs/heads/main").split(/\s+/u)[0];
  return pedido;
}

let esperarSha;
try {
  esperarSha = resolverSha(valorDe("--esperar-sha"));
} catch (e) {
  console.error(
    `✗ não consegui resolver --esperar-sha: ${e instanceof Error ? e.message : String(e)}`,
  );
  process.exit(2);
}

const {
  problemas,
  avisos: avisosDoSite,
  verificadas,
  build,
} = await verificarProducao({
  base,
  esperarSha,
  aliasVercel: valorDe("--alias-vercel"),
  grafoComoFalha: !args.includes("--grafo-como-aviso"),
});
// Referência perecível vencida (J) é aviso, não falha: não derruba o CI nem abre issue.
const avisos = [...avisosDoSite, ...avisosDeReferencias(new Date().toISOString().slice(0, 10))];

if (arquivoCorpo !== undefined && problemas.length > 0) {
  const execucao =
    process.env["GITHUB_SERVER_URL"] !== undefined
      ? `${process.env["GITHUB_SERVER_URL"]}/${process.env["GITHUB_REPOSITORY"] ?? ""}/actions/runs/${process.env["GITHUB_RUN_ID"] ?? ""}`
      : "execução manual";
  writeFileSync(arquivoCorpo, montarCorpoDaIssue(problemas, { site: base, execucao, verificadas }));
}

if (args.includes("--json"))
  console.log(JSON.stringify({ base, verificadas, build, problemas, avisos }, null, 2));
else {
  console.log(`${String(verificadas)} URLs verificadas em ${base}`);
  console.log(`build no ar: ${build ?? "não identificado"}`);
  for (const a of avisos) console.warn(`  ! aviso: ${a}`);
  for (const p of problemas) console.error(`  ✗ ${p}`);
  console.log(
    problemas.length === 0 ? "✓ nenhum problema" : `✗ ${String(problemas.length)} problema(s)`,
  );
}
process.exit(problemas.length === 0 ? 0 : 1);
