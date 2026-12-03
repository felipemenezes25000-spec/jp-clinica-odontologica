#!/usr/bin/env node
/**
 * Gera docs/conteudo/RASCUNHOS-PARA-REVISAO.md a partir de
 * src/lib/conteudo/rascunhos.ts — o documento que vai para a dentista revisar.
 *
 *   node scripts/exportar-rascunhos.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { RASCUNHOS } from "../src/lib/conteudo/rascunhos.ts";

const l = [
  "# Rascunhos para revisão clínica",
  "",
  "> Gerado de `src/lib/conteudo/rascunhos.ts`. **Nada disto está publicado.** Para cada texto: corrija o que precisar, marque a checklist e informe nome completo, CRO e a data da aprovação. Só depois ele vai ao site.",
  "",
];
for (const r of RASCUNHOS) {
  l.push(
    `## ${r.pergunta}`,
    "",
    `\`/conteudo/${r.slug}\``,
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
    "Nome: ____________________  CRO: ____________  Data: ___/___/______",
    "",
    "---",
    "",
  );
}
const saida = join(import.meta.dirname, "..", "docs/conteudo/RASCUNHOS-PARA-REVISAO.md");
mkdirSync(join(saida, ".."), { recursive: true });
writeFileSync(saida, l.join("\n"));
console.log(`${String(RASCUNHOS.length)} rascunhos → ${saida}`);
