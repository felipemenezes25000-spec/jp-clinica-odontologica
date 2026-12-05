#!/usr/bin/env node
/**
 * Varredura de segredos nos arquivos RASTREADOS pelo git (`git ls-files`).
 *
 * Procura formatos conhecidos de credencial: token do GitHub (ghp_, github_pat_),
 * chave de API no estilo sk-, ID de chave AWS (AKIA), chave privada PEM e JWT
 * de três partes.
 *
 * NUNCA IMPRIME O TRECHO ENCONTRADO. A saída é "arquivo: padrão x N" e mais
 * nada: o log do CI é público num repositório público, e um segredo impresso ali
 * é um segredo vazado de novo.
 *
 * Uso:
 *   node scripts/varrer-segredos.mjs              # arquivos rastreados do repositório
 *   node scripts/varrer-segredos.mjs --dir <pasta> # todos os arquivos de uma pasta (testes)
 *
 * Sai com 1 se achar algo fora da lista de exceções; 0 caso contrário.
 * Sem dependência npm: só `node:`.
 */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

/** Cada padrão tem um NOME (é o que aparece na saída) e uma expressão. */
const PADROES = [
  { nome: "token GitHub (ghp_)", re: /ghp_[A-Za-z0-9]{30,}/g },
  { nome: "token GitHub (github_pat_)", re: /github_pat_[A-Za-z0-9_]{30,}/g },
  { nome: "chave de API (sk-)", re: /(?<![A-Za-z0-9])sk-[A-Za-z0-9_-]{20,}/g },
  { nome: "ID de chave AWS (AKIA)", re: /(?<![A-Za-z0-9])AKIA[0-9A-Z]{16}(?![A-Za-z0-9])/g },
  { nome: "chave privada PEM", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
  {
    nome: "JWT de três partes",
    re: /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
  },
];

/**
 * EXCEÇÕES JUSTIFICADAS. Por arquivo E por padrão, com teto de ocorrências: se
 * aparecer mais do que o teto, reprova (um segredo novo no mesmo arquivo não
 * passa de carona).
 */
const EXCECOES = [
  {
    arquivo: "docs/crc/dental-office-api/customers.yml",
    padrao: "ID de chave AWS (AKIA)",
    maximo: 3,
    motivo:
      "Exemplo da documentação da API de TERCEIRO (Dental Office): ID de chave de URL pré-assinada já expirada em 2023. O ID de chave AWS, sozinho, não é segredo.",
  },
  {
    arquivo: "src/lib/crc/integracoes/ia/gateway.test.ts",
    padrao: "chave de API (sk-)",
    maximo: 5,
    motivo:
      "Valores FICTÍCIOS de teste (sk-proj-chave-...), usados para provar que a chave nunca vai ao log nem à resposta.",
  },
  {
    arquivo: "src/lib/crc/servidor/segredo.test.ts",
    padrao: "chave de API (sk-)",
    maximo: 1,
    motivo: "Valor FICTÍCIO de teste da cifragem de segredos (sk-proj-uma-chave-...).",
  },
  {
    arquivo: "src/lib/search-console/search-console.test.ts",
    padrao: "chave privada PEM",
    maximo: 1,
    motivo:
      'PEM FICTÍCIO (corpo "SEGREDO") para provar que a credencial nunca vai à saída do relatório; a chave usada nas assinaturas é gerada em tempo de teste (generateKeyPairSync).',
  },
];

const TAMANHO_MAXIMO = 5 * 1024 * 1024;

/** Conta ocorrências por padrão num texto. Pura; não devolve trechos. */
function contar(texto) {
  const r = {};
  for (const { nome, re } of PADROES) {
    const n = (texto.match(re) ?? []).length;
    if (n > 0) r[nome] = n;
  }
  return r;
}

function listarGit() {
  const saida = execFileSync("git", ["ls-files", "-z"], { maxBuffer: 64 * 1024 * 1024 });
  return saida.toString("utf-8").split("\0").filter(Boolean);
}

function listarPasta(raiz, dir = raiz, acc = []) {
  for (const nome of readdirSync(dir)) {
    const c = join(dir, nome);
    if (statSync(c).isDirectory()) listarPasta(raiz, c, acc);
    else acc.push(relative(raiz, c).split(sep).join("/"));
  }
  return acc;
}

function principal() {
  const i = process.argv.indexOf("--dir");
  const raiz = i > -1 ? process.argv[i + 1] : null;
  const arquivos = raiz ? listarPasta(raiz) : listarGit();
  const abrir = (a) => (raiz ? join(raiz, a) : a);

  const achados = [];
  const aprovados = [];
  let lidos = 0;

  for (const arquivo of arquivos) {
    let buf;
    try {
      if (statSync(abrir(arquivo)).size > TAMANHO_MAXIMO) continue;
      buf = readFileSync(abrir(arquivo));
    } catch {
      continue; // removido da árvore de trabalho, ou não é arquivo regular
    }
    if (buf.includes(0)) continue; // binário
    lidos += 1;
    const contagem = contar(buf.toString("utf-8"));
    for (const [padrao, n] of Object.entries(contagem)) {
      const ex = EXCECOES.find((e) => e.arquivo === arquivo && e.padrao === padrao);
      if (ex && n <= ex.maximo) aprovados.push({ arquivo, padrao, n, motivo: ex.motivo });
      else achados.push({ arquivo, padrao, n });
    }
  }

  console.log(`Varredura de segredos: ${String(lidos)} arquivos de texto lidos.`);
  for (const a of aprovados) {
    console.log(`  exceção justificada: ${a.arquivo}: ${a.padrao} x ${String(a.n)}`);
  }
  if (achados.length === 0) {
    console.log("Nenhum segredo encontrado fora das exceções.");
    return 0;
  }
  console.error("POSSÍVEL SEGREDO (o trecho não é impresso de propósito):");
  for (const a of achados) console.error(`  ${a.arquivo}: ${a.padrao} x ${String(a.n)}`);
  console.error(
    "Se for credencial real: REVOGUE-A primeiro e só depois remova do repositório. Se for falso positivo, justifique em EXCECOES.",
  );
  return 1;
}

process.exit(principal());
