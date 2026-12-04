#!/usr/bin/env node
/**
 * Gera docs/conteudo/RASCUNHOS-PARA-REVISAO.md a partir de
 * src/lib/conteudo/rascunhos.ts (já aprovados) + em-revisao.ts (aguardando) +
 * tratamentos-em-revisao.ts (tratamentos e FAQ: parte publicada em 04/12/2026,
 * parte retida) + urgencia.ts (publicado) — o documento que vai para a
 * dentista revisar.
 *
 *   node scripts/exportar-rascunhos.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { APROVACOES } from "../src/lib/conteudo/aprovacoes.ts";
import { EM_REVISAO } from "../src/lib/conteudo/em-revisao.ts";
import { RASCUNHOS } from "../src/lib/conteudo/rascunhos.ts";
import {
  FAQ_EM_REVISAO,
  TRATAMENTOS_EM_REVISAO,
} from "../src/lib/conteudo/tratamentos-em-revisao.ts";
import { URGENCIA_TEXTO } from "../src/lib/conteudo/urgencia.ts";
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
/** Checklist e linha de assinatura dos blocos de tratamentos-em-revisao.ts. */
function assinatura(rotulo) {
  l.push(
    "**Checklist da revisora:**",
    "",
    "- [ ] Informação clínica correta e atual",
    "- [ ] Nenhuma promessa de resultado nem afirmação absoluta",
    "- [ ] Aprovo a publicação com meu nome e CRO",
    "",
    `Nome: ____________________  CRO: ____________  Data: ___/___/______  Bloco: ${rotulo}`,
    "",
    "---",
    "",
  );
}

const pendencias = (lista) =>
  lista.length > 0 ? ["**Depende da clínica:**", "", ...lista.map((p) => `- ${p}`), ""] : [];
const fontes = (refs) => [
  "**Referências:**",
  "",
  ...refs.map((x) => `- [${x.titulo}](${x.url}) — ${x.fonte}`),
  "",
];

l.push(
  "# Tratamentos, FAQ e urgência",
  "",
  "> De `src/lib/conteudo/tratamentos-em-revisao.ts` e `urgencia.ts`. Em 04/12/2026 a RT aprovou (informado pelo Felipe no chat) e foram ao site, sem alteração, as perguntas de limpeza, restaurações, próteses, ortodontia, implantes e odontopediatria (só 2), 3 perguntas da FAQ e o texto da urgência. No mesmo dia, depois que o Felipe informou no chat que as respostas da clínica foram aprovadas, foram ao site, também sem alteração, 3 perguntas de clareamento, a de escovação do bebê, as 4 de harmonização orofacial e a do SUS. Seguem fora do site as duas perguntas com campo que só a clínica preenche (quais técnicas de clareamento a JP faz; a regra de acompanhante no consultório infantil) e a resposta direta, o texto de custo e as referências de cada tratamento (não há lugar no site para eles).",
  "",
);
for (const t of TRATAMENTOS_EM_REVISAO) {
  l.push(
    `## Tratamento: \`/tratamentos/${t.slug}\``,
    "",
    `**Resposta direta.** ${t.respostaDireta}`,
    "",
  );
  l.push(`**Do que depende o valor.** ${t.quantoCusta}`, "");
  for (const p of t.perguntas) l.push(`### ${p.q}`, "", p.a, "");
  l.push(...fontes(t.referencias), ...pendencias(t.preencher));
  assinatura(`tratamento ${t.slug}`);
}
l.push("## Perguntas frequentes (FAQ do site)", "");
for (const f of FAQ_EM_REVISAO) l.push(`### ${f.q}`, "", f.a, "");
assinatura("FAQ");
const u = URGENCIA_TEXTO;
l.push(
  `## Urgência: ${u.titulo}`,
  "",
  "**PUBLICADO** em `/urgencia-odontologica`, aprovado pela RT (informado pelo Felipe em 04/12/2026).",
  "",
  `**Resposta direta.** ${u.respostaDireta}`,
  "",
);
for (const s of u.secoes) l.push(`### ${s.titulo}`, "", s.texto, "");
l.push("### Sinais de alarme", "", u.sinaisDeAlarme, "");
l.push(...fontes(u.referencias));

const saida = join(import.meta.dirname, "..", "docs/conteudo/RASCUNHOS-PARA-REVISAO.md");
mkdirSync(join(saida, ".."), { recursive: true });
writeFileSync(saida, l.join("\n"));
console.log(
  `${String(TODOS.length)} textos (${String(EM_REVISAO.length)} em revisão) + ${String(TRATAMENTOS_EM_REVISAO.length)} tratamentos, FAQ e urgência → ${saida}`,
);
