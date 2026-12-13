#!/usr/bin/env node
/** Verifica os pacotes de revisão antes de permitir a distribuição do site. */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const raiz = join(import.meta.dirname, "..");
const pastasPrivadas = ["docs/content-review", "docs/seo-aeo-geo"];
const marcadores =
  /docs[/\\](?:content-review|seo-aeo-geo)|faq-250-respostas\.csv|content-review-queue\.csv|JP-FAQ-\d{3}\b|JP-INV-(?:P|Q)\d|fila-por-versao\.csv|mapeamento-intencoes-e-termos\.csv/iu;
// O acervo completo é dado de servidor. As páginas enviam apenas seus próprios itens.
const paginas = [
  "biblioteca.json",
  "alinhadores-publicados.json",
  "guias-de-tratamentos-conteudo.json",
  "guias-clinicos-conteudo.json",
].flatMap((nome) =>
  Object.values(JSON.parse(readFileSync(join(raiz, "src/lib/conteudo", nome), "utf8"))),
);
const amostras = paginas.map((pagina) => pagina.perguntas[0].resposta.slice(0, 75));
const problemas = [];
const versionados = execFileSync("git", ["ls-files", "--", ...pastasPrivadas], {
  cwd: raiz,
  encoding: "utf8",
}).trim();
if (versionados) problemas.push("Há material interno de revisão no índice do repositório público.");
for (const pasta of pastasPrivadas) {
  execFileSync("git", ["check-ignore", "--quiet", pasta + "/amostra.md"], { cwd: raiz });
  if (
    !readFileSync(join(raiz, ".vercelignore"), "utf8")
      .split(/\r?\n/u)
      .includes("/" + pasta)
  )
    problemas.push("Pacote interno ausente da exclusão de deploy.");
}

function conferir(diretorio) {
  for (const entrada of readdirSync(diretorio, { withFileTypes: true })) {
    const caminho = join(diretorio, entrada.name);
    if (entrada.isDirectory()) conferir(caminho);
    if (!entrada.isFile()) continue;
    const nome = relative(raiz, caminho);
    if (marcadores.test(nome)) problemas.push(nome);
    if (/\.(?:js|mjs|tsx?|html|xml|csv|json|md|txt)$/iu.test(nome) && !nome.endsWith(".test.ts")) {
      const dados = readFileSync(caminho, "utf8");
      if (marcadores.test(dados)) problemas.push(nome);
      if (
        nome.startsWith(".vercel") &&
        nome.endsWith(".js") &&
        amostras.some((t) => dados.includes(t))
      )
        problemas.push("O pacote de cliente contém texto da biblioteca: " + nome);
    }
  }
}

for (const nome of ["src", "public", ".vercel/output/static"]) conferir(join(raiz, nome));
if (problemas.length) {
  console.error("Revisão privada misturada ao site público:", [...new Set(problemas)].join("\n"));
  process.exitCode = 1;
} else {
  console.log("Pastas privadas excluídas de Git, deploy, código de aplicação e saída estática.");
}
