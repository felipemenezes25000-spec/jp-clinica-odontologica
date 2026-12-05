#!/usr/bin/env node
/**
 * Gera src/lib/conteudo/indice.ts — o índice editorial LEVE (slug, pergunta,
 * resumo e tratamento relacionado) dos artigos PUBLICADOS, sem o corpo deles.
 *
 *   node scripts/gerar-indice-editorial.mjs            grava indice.ts (depois: npx prettier --write src/lib/conteudo/indice.ts)
 *   node scripts/gerar-indice-editorial.mjs --conferir só confere os dados (exit 1 se divergir)
 *
 * A regra de publicação é a MESMA de artigosPublicaveis (artigos.ts): só entra
 * rascunho cuja versão (versaoDoTexto) tem aprovação. Artigo não aprovado, ou
 * alterado depois da aprovação, nunca entra no índice. rascunhos.ts,
 * aprovacoes.ts, versao.ts e resumo.ts não usam "@/", então o Node os lê direto.
 *
 * O teste de deriva (indice.test.ts) compara os dados gravados com ARTIGOS: texto novo de artigo exige rodar o script e commitar o indice.ts.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { APROVACOES } from "../src/lib/conteudo/aprovacoes.ts";
import { RASCUNHOS } from "../src/lib/conteudo/rascunhos.ts";
import { resumoDoArtigo } from "../src/lib/conteudo/resumo.ts";
import { versaoDoTexto } from "../src/lib/conteudo/versao.ts";

const ARQUIVO = join(import.meta.dirname, "..", "src/lib/conteudo/indice.ts");

/** O índice, na ordem de RASCUNHOS, só com o que tem aprovação da versão atual. */
export function indiceDosPublicados() {
  return RASCUNHOS.filter((r) => {
    const versao = versaoDoTexto(r);
    return APROVACOES.some((a) => a.slug === r.slug && a.versao === versao);
  }).map((r) => ({
    slug: r.slug,
    pergunta: r.pergunta,
    resumo: resumoDoArtigo(r),
    ...(r.tratamentoRelacionado === undefined
      ? {}
      : { tratamentoRelacionado: r.tratamentoRelacionado }),
  }));
}

/** O conteúdo inteiro de indice.ts para a lista dada. */
export function conteudoDoIndice(lista = indiceDosPublicados()) {
  const itens = lista
    .map((a) => {
      const campos = [
        `slug: ${JSON.stringify(a.slug)}`,
        `pergunta: ${JSON.stringify(a.pergunta)}`,
        `resumo: ${JSON.stringify(a.resumo)}`,
        ...(a.tratamentoRelacionado === undefined
          ? []
          : [`tratamentoRelacionado: ${JSON.stringify(a.tratamentoRelacionado)}`]),
      ];
      return `  {\n${campos.map((c) => `    ${c},`).join("\n")}\n  },`;
    })
    .join("\n");
  return `/**
 * ÍNDICE EDITORIAL LEVE — GERADO, não editar à mão.
 *
 * Os artigos PUBLICADOS sem o corpo: slug, pergunta, resumo e tratamento
 * relacionado, na ordem de \`ARTIGOS\` (artigos.ts). É o que home, páginas de
 * tratamento, urgência e /conteudo carregam; o corpo (respostaDireta, seções,
 * referências, aprovações) só vai no pacote da rota do artigo.
 *
 * Gerado por \`node scripts/gerar-indice-editorial.mjs\` com a mesma regra de
 * publicação de artigosPublicaveis (versão aprovada). O teste indice.test.ts
 * reprova se este arquivo divergir de ARTIGOS e imprime o conteúdo novo.
 *
 * Só \`import type\`: nenhum import de runtime, para o índice nunca arrastar o
 * corpo dos artigos para o JavaScript de todas as páginas.
 */
import type { Artigo } from "./artigos";

export type ResumoDeArtigo = Pick<Artigo, "slug" | "pergunta" | "tratamentoRelacionado"> & {
  /** Começo da resposta direta (resumoDoArtigo), pré-calculado. */
  resumo: string;
};

export const INDICE_DE_ARTIGOS: readonly ResumoDeArtigo[] = [
${itens}
];

/** O resumo já está no índice; mesmo papel de resumoDoArtigo(artigo), sem o corpo. */
export const resumoDoIndice = (a: ResumoDeArtigo): string => a.resumo;
`;
}

const eEntrada = process.argv[1] !== undefined && import.meta.filename === process.argv[1];
if (eEntrada) {
  if (process.argv.includes("--conferir")) {
    // Compara os DADOS (o prettier pode reformatar o arquivo sem mudar nada).
    const { INDICE_DE_ARTIGOS } = await import("../src/lib/conteudo/indice.ts");
    if (JSON.stringify(INDICE_DE_ARTIGOS) !== JSON.stringify(indiceDosPublicados())) {
      console.error(
        "src/lib/conteudo/indice.ts diverge de ARTIGOS. Rode: node scripts/gerar-indice-editorial.mjs e prettier --write no arquivo.",
      );
      process.exit(1);
    }
    console.log("indice.ts confere com ARTIGOS.");
  } else {
    writeFileSync(ARQUIVO, conteudoDoIndice());
    console.log(
      `${String(indiceDosPublicados().length)} artigos → ${ARQUIVO} (rode o prettier nele)`,
    );
  }
}
