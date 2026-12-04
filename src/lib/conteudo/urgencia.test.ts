import { describe, expect, it } from "vitest";

import { CLINICA, FAQ, FAQ_SITE, TRATAMENTOS, URGENCIA } from "@/lib/jp";

import { APROVACOES_DE_BLOCOS } from "./aprovacoes";
import { ARTIGOS } from "./artigos";
import { FAQ_EM_REVISAO, TRATAMENTOS_EM_REVISAO } from "./tratamentos-em-revisao";
import { URGENCIA_TEXTO } from "./urgencia";
import { impressaoDigital } from "./versao";

/**
 * O texto da urgência foi aprovado pela RT (Dra. Juliana Pelisser Barbosa,
 * CROSP 75.159; informado pelo Felipe no chat em 04/12/2026) exatamente como
 * está. Qualquer mudança invalida a aprovação: este teste falha e a mudança só
 * volta com nova aprovação, registrada ao trocar a impressão digital.
 */
describe("texto de urgência aprovado", () => {
  it("a impressão digital do texto é a da versão aprovada", () => {
    const u = URGENCIA_TEXTO;
    const canonico = JSON.stringify([
      u.titulo,
      u.respostaDireta,
      u.secoes.map((s) => [s.titulo, s.texto]),
      u.sinaisDeAlarme,
      u.referencias.map((r) => [r.titulo, r.url, r.fonte]),
    ]);
    expect(impressaoDigital(canonico)).toBe("1b529b6badcd72");
  });

  it("o horário, o WhatsApp e o fixo do texto batem com URGENCIA e CLINICA", () => {
    const horas = URGENCIA.horario.match(/(\d{2}):\d{2} às (\d{2}):\d{2}/u);
    expect(horas).not.toBeNull();
    const [, de, ate] = horas ?? [];
    const resumo = `de segunda a sexta, das ${Number(de)}h às ${Number(ate)}h`;
    expect(URGENCIA_TEXTO.respostaDireta).toContain(resumo);
    expect(URGENCIA_TEXTO.secoes.map((s) => s.texto).join(" ")).toContain(resumo);
    expect(URGENCIA_TEXTO.respostaDireta).toContain(CLINICA.whatsapp);
    expect(URGENCIA_TEXTO.secoes.map((s) => s.texto).join(" ")).toContain(CLINICA.telefoneFixo);
  });

  it("toda referência é https e tem fonte", () => {
    for (const r of URGENCIA_TEXTO.referencias) {
      expect(r.url.startsWith("https://"), r.url).toBe(true);
      expect(r.fonte.length).toBeGreaterThan(0);
    }
  });
});

describe("sem marcador de preenchimento nos textos publicados", () => {
  const strings = (v: unknown): string[] =>
    typeof v === "string"
      ? [v]
      : Array.isArray(v)
        ? v.flatMap(strings)
        : v !== null && typeof v === "object"
          ? Object.values(v).flatMap(strings)
          : [];

  it.each([
    ["TRATAMENTOS", TRATAMENTOS],
    ["FAQ", FAQ],
    ["FAQ_SITE", FAQ_SITE],
    ["ARTIGOS", ARTIGOS],
    ["urgência", URGENCIA_TEXTO],
  ])("%s não tem {{ nem }}", (_nome, dados) => {
    expect(strings(dados).filter((t) => /\{\{|\}\}/u.test(t))).toEqual([]);
  });
});

describe("aprovações de blocos (APROVACOES_DE_BLOCOS)", () => {
  it("a contagem de perguntas de cada bloco bate com o que o site publica", () => {
    for (const b of APROVACOES_DE_BLOCOS) {
      if (b.perguntas === undefined) continue;
      if (b.bloco === "faq-site") {
        const publicadas = FAQ.map((f) => f.q);
        const doRascunho = FAQ_EM_REVISAO.filter((f) => publicadas.includes(f.q));
        // A do SUS fica retida: nenhuma pergunta do rascunho restante está no site.
        expect(doRascunho, b.bloco).toEqual([]);
        continue;
      }
      const slug = b.bloco.replace("tratamento:", "");
      const site = TRATAMENTOS.find((t) => t.slug === slug)?.faq.map((f) => f.q) ?? [];
      const rascunho = TRATAMENTOS_EM_REVISAO.find((t) => t.slug === slug)?.perguntas ?? [];
      const publicadas = rascunho.filter((p) => site.includes(p.q));
      expect(publicadas.length, b.bloco).toBe(b.perguntas);
    }
  });

  it("o bloco de urgência registra a impressão digital que o teste trava", () => {
    expect(APROVACOES_DE_BLOCOS.find((b) => b.bloco === "urgencia")?.versao).toBe("1b529b6badcd72");
  });
});
