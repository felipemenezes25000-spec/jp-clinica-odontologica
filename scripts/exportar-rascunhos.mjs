#!/usr/bin/env node
/**
 * Gera docs/conteudo/RASCUNHOS-PARA-REVISAO.md a partir de
 * src/lib/conteudo/rascunhos.ts (já aprovados) + em-revisao.ts (aguardando) —
 * o documento que vai para a dentista revisar.
 *
 *   node scripts/exportar-rascunhos.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { APROVACOES } from "../src/lib/conteudo/aprovacoes.ts";
import { EM_REVISAO } from "../src/lib/conteudo/em-revisao.ts";
import { RASCUNHOS } from "../src/lib/conteudo/rascunhos.ts";
import { versaoDoTexto } from "../src/lib/conteudo/versao.ts";

/** Publicado nesta versão, nunca aprovado, ou alterado depois da aprovação. */
function situacao(r) {
  const versao = versaoDoTexto(r);
  const doSlug = APROVACOES.filter((a) => a.slug === r.slug);
  const vigente = doSlug.find((a) => a.versao === versao);
  if (vigente)
    return `PUBLICADO — versão aprovada por ${vigente.revisor} (${vigente.registro}) em ${vigente.aprovadoEm}`;
  if (doSlug.length > 0) return "TEXTO ALTERADO DEPOIS DA APROVAÇÃO — fora do ar até nova revisão";
  return "AGUARDANDO REVISÃO — não publicado";
}

const l = [
  "# Textos clínicos e revisão",
  "",
  "> Gerado de `src/lib/conteudo/rascunhos.ts`, `em-revisao.ts` e `aprovacoes.ts` (`node scripts/exportar-rascunhos.mjs`). Só vai ao site o texto cuja **versão** foi aprovada por escrito. Para aprovar: corrija o que precisar, marque a checklist e devolva nome completo, CRO, data **e a versão** indicada no texto.",
  "",
];
const TODOS = [...RASCUNHOS, ...EM_REVISAO];
for (const r of TODOS) {
  l.push(
    `## ${r.pergunta}`,
    "",
    `\`/conteudo/${r.slug}\` · versão \`${versaoDoTexto(r)}\` · **${situacao(r)}**`,
    "",
    `**Resposta direta.** ${r.respostaDireta}`,
    "",
  );
  for (const s of r.secoes) l.push(`### ${s.titulo}`, "", s.texto, "");
  l.push(
    "### Quando procurar avaliação",
    "",
    r.quandoProcurarAvaliacao,
    "",
    "### Limitações",
    "",
    r.limitacoes,
    "",
  );
  l.push("**Perguntas relacionadas:** " + r.perguntasRelacionadas.join(" · "), "");
  l.push(
    "**Referências:**",
    "",
    ...r.referencias.map((x) => `- [${x.titulo}](${x.url}) — ${x.fonte}`),
    "",
  );
  l.push(
    "**Checklist da revisora:**",
    "",
    "- [ ] Informação clínica correta e atual",
    "- [ ] Nenhuma promessa de resultado nem afirmação absoluta",
    "- [ ] Referências adequadas (trocar/acrescentar se preciso)",
    "- [ ] Aprovo a publicação com meu nome e CRO",
    "",
    `Nome: ____________________  CRO: ____________  Data: ___/___/______  Versão: ${versaoDoTexto(r)}`,
    "",
    "---",
    "",
  );
}
const saida = join(import.meta.dirname, "..", "docs/conteudo/RASCUNHOS-PARA-REVISAO.md");
mkdirSync(join(saida, ".."), { recursive: true });
writeFileSync(saida, l.join("\n"));
console.log(`${String(TODOS.length)} textos (${String(EM_REVISAO.length)} em revisão) → ${saida}`);
