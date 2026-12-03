#!/usr/bin/env node
/**
 * MONITOR AEO — perguntas de docs/auditoria/aeo-perguntas.json feitas às APIs
 * OFICIAIS que tiverem chave no ambiente. Nada é simulado: sem chave, a
 * plataforma é pulada e isso fica registrado.
 *
 *   OPENAI_API_KEY=… PERPLEXITY_API_KEY=… GEMINI_API_KEY=… \
 *     node scripts/monitor-aeo.mjs [--limite 20] [--estagio decisão]
 *
 * Grava uma linha JSON por consulta em docs/monitoramento/aeo/AAAA-MM.jsonl:
 *   data, plataforma, modelo, canal ("api" — NUNCA comparar com o que a
 *   interface de consumo mostra a um usuário logado), pergunta, resposta,
 *   urlsCitadas, marcaMencionada, siteCitado, urlsDaJp, concorrentesMencionados.
 *
 * Custo: cada consulta é cobrada pela plataforma. Rode com --limite primeiro.
 */
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { analisarResposta } from "../src/lib/aeo/analisar.ts";

const RAIZ = join(import.meta.dirname, "..");
const args = process.argv.slice(2);
const valor = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const limite = Number(valor("--limite") ?? 1000);
const estagio = valor("--estagio");

const perguntas = JSON.parse(readFileSync(join(RAIZ, "docs/auditoria/aeo-perguntas.json"), "utf8"))
  .filter((p) => !estagio || p.estagio === estagio)
  .slice(0, limite);
const concorrentes = JSON.parse(
  readFileSync(join(RAIZ, "scripts/monitor-concorrentes.json"), "utf8"),
).concorrentes.map((c) => c.nome);
const CONTEXTO = "Responda como para uma pessoa em São Paulo, bairro Freguesia do Ó. ";

const PLATAFORMAS = {
  openai: {
    chave: "OPENAI_API_KEY",
    modelo: "gpt-4.1-mini",
    async perguntar(p, chave) {
      const r = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { authorization: `Bearer ${chave}`, "content-type": "application/json" },
        body: JSON.stringify({
          model: this.modelo,
          tools: [{ type: "web_search_preview" }],
          input: CONTEXTO + p,
        }),
      });
      if (!r.ok) throw new Error(`HTTP ${String(r.status)}`);
      const j = await r.json();
      const msg = (j.output ?? []).find((o) => o.type === "message");
      const partes = msg?.content ?? [];
      return {
        resposta: partes.map((c) => c.text ?? "").join("\n"),
        urls: partes.flatMap((c) => (c.annotations ?? []).map((a) => a.url).filter(Boolean)),
      };
    },
  },
  perplexity: {
    chave: "PERPLEXITY_API_KEY",
    modelo: "sonar",
    async perguntar(p, chave) {
      const r = await fetch("https://api.perplexity.ai/chat/completions", {
        method: "POST",
        headers: { authorization: `Bearer ${chave}`, "content-type": "application/json" },
        body: JSON.stringify({
          model: this.modelo,
          messages: [{ role: "user", content: CONTEXTO + p }],
        }),
      });
      if (!r.ok) throw new Error(`HTTP ${String(r.status)}`);
      const j = await r.json();
      return { resposta: j.choices?.[0]?.message?.content ?? "", urls: j.citations ?? [] };
    },
  },
  gemini: {
    chave: "GEMINI_API_KEY",
    modelo: "gemini-2.5-flash",
    async perguntar(p, chave) {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${this.modelo}:generateContent`,
        {
          method: "POST",
          headers: { "x-goog-api-key": chave, "content-type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: CONTEXTO + p }] }],
            tools: [{ google_search: {} }],
          }),
        },
      );
      if (!r.ok) throw new Error(`HTTP ${String(r.status)}`);
      const j = await r.json();
      const c = j.candidates?.[0];
      return {
        resposta: (c?.content?.parts ?? []).map((x) => x.text ?? "").join("\n"),
        urls: (c?.groundingMetadata?.groundingChunks ?? []).map((g) => g.web?.uri).filter(Boolean),
      };
    },
  },
};

const agora = new Date();
const pasta = join(RAIZ, "docs/monitoramento/aeo");
mkdirSync(pasta, { recursive: true });
const arquivo = join(pasta, `${agora.toISOString().slice(0, 7)}.jsonl`);

let feitas = 0;
for (const [nome, plat] of Object.entries(PLATAFORMAS)) {
  const chave = process.env[plat.chave];
  if (!chave) {
    console.log(`– ${nome}: sem ${plat.chave}, pulado (nada registrado)`);
    continue;
  }
  for (const { pergunta, estagio: e } of perguntas) {
    try {
      const { resposta, urls } = await plat.perguntar(pergunta, chave);
      const linha = {
        data: new Date().toISOString(),
        plataforma: nome,
        modelo: plat.modelo,
        canal: "api",
        localizacaoDeclarada: "São Paulo — Freguesia do Ó (no prompt)",
        estagio: e,
        pergunta,
        resposta,
        ...analisarResposta(resposta, urls, concorrentes),
      };
      appendFileSync(arquivo, `${JSON.stringify(linha)}\n`);
      feitas++;
    } catch (err) {
      console.error(`✗ ${nome}: ${pergunta}: ${String(err?.message ?? err)}`);
    }
  }
}
console.log(
  feitas ? `${String(feitas)} consultas gravadas em ${arquivo}` : "Nenhuma consulta feita.",
);
