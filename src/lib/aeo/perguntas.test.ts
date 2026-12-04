import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { perguntaLocalizada, tipoDaPergunta } from "./classificar";
import {
  COBERTURAS,
  ESTAGIOS,
  resumirCobertura,
  tabelaCobertura,
  type PerguntaAeo,
} from "./cobertura";

const raiz = process.cwd();
const perguntas = JSON.parse(
  readFileSync(join(raiz, "docs/auditoria/aeo-perguntas.json"), "utf8"),
) as PerguntaAeo[];
const urlsDoSitemap = new Set(
  [...readFileSync(join(raiz, "public/sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/gu)].map(
    (m) => m[1],
  ),
);

describe("docs/auditoria/aeo-perguntas.json", () => {
  it("tem 101 perguntas e nenhuma repetida", () => {
    expect(perguntas).toHaveLength(101);
    expect(new Set(perguntas.map((p) => p.pergunta)).size).toBe(101);
  });

  it("cada item tem os campos esperados, sem sobra do campo antigo 'pagina'", () => {
    for (const p of perguntas) {
      expect(Object.keys(p).sort()).toEqual(
        [
          "cobertura",
          "estagio",
          "localizada",
          "observacao",
          "paginaAlvo",
          "pergunta",
          "tipo",
        ].sort(),
      );
      expect(ESTAGIOS as readonly string[]).toContain(p.estagio);
      expect(COBERTURAS as readonly string[]).toContain(p.cobertura);
      expect(["marca", "descoberta"]).toContain(p.tipo);
      expect(typeof p.localizada).toBe("boolean");
      expect(p.observacao.trim().length).toBeGreaterThan(0);
      expect(p.observacao.length).toBeLessThanOrEqual(140);
    }
  });

  it("toda paginaAlvo existe no public/sitemap.xml", () => {
    for (const p of perguntas) {
      if (p.paginaAlvo !== null) expect(urlsDoSitemap, p.pergunta).toContain(p.paginaAlvo);
    }
  });

  it("RESPONDIDA e PARCIAL têm página; LACUNA e BLOQUEADA não fingem ter", () => {
    for (const p of perguntas) {
      if (p.cobertura === "RESPONDIDA" || p.cobertura === "PARCIAL")
        expect(p.paginaAlvo, p.pergunta).not.toBeNull();
      if (
        p.cobertura === "LACUNA" ||
        p.cobertura === "BLOQUEADA PELA CLÍNICA" ||
        p.cobertura === "NÃO APLICÁVEL"
      ) {
        expect(p.paginaAlvo, p.pergunta).toBeNull();
      }
    }
  });

  it("tipo e localizada seguem a regra de classificar.ts, e há descoberta suficiente", () => {
    for (const p of perguntas) {
      expect(p.tipo, p.pergunta).toBe(tipoDaPergunta(p.pergunta));
      expect(p.localizada, p.pergunta).toBe(perguntaLocalizada(p.pergunta));
    }
    expect(perguntas.filter((p) => p.tipo === "descoberta").length).toBeGreaterThanOrEqual(70);
  });

  it("perguntas de localização são LACUNA e apontam o SEOL-01", () => {
    for (const q of [
      "Clínica odontológica na Vila Bruna",
      "Dentista perto da Av. Edgar Facó",
      "Dentista em Pirituba",
      "Dentista na Cachoeirinha",
    ]) {
      const p = perguntas.find((x) => x.pergunta === q);
      expect(p?.cobertura, q).toBe("LACUNA");
      expect(p?.observacao, q).toContain("SEOL-01 cria /como-chegar");
    }
  });

  it("perguntas que dependem da clínica ficam BLOQUEADAS e nunca RESPONDIDAS", () => {
    for (const q of [
      "Quanto custa um implante dentário?",
      "Quanto custa um aparelho ortodôntico?",
      "Quanto custa clareamento dental?",
      "Dá para parcelar o tratamento?",
      "Tem estacionamento?",
      "Atende urgência odontológica?",
      "A JP abre sábado?",
      "A JP Clínica é a mesma coisa que a JP Odonto?",
      "A clínica tem acessibilidade para cadeirantes?",
      "Como chegar à JP Clínica de transporte público?",
    ]) {
      expect(perguntas.find((x) => x.pergunta === q)?.cobertura, q).toBe("BLOQUEADA PELA CLÍNICA");
    }
  });

  it("os 5 artigos publicados em /conteudo/<slug> estão mapeados nas perguntas que respondem", () => {
    const alvos = new Set(perguntas.map((p) => p.paginaAlvo));
    for (const slug of [
      "tratamento-de-canal",
      "gengiva-sangrando",
      "siso-precisa-extrair",
      "dentadura-ou-protocolo",
      "dor-na-mandibula-dtm",
    ]) {
      expect(alvos).toContain(`https://www.jpclinicaodontologica.com.br/conteudo/${slug}`);
    }
  });

  it("resumo de cobertura por estado soma 101 e é o mesmo da tabela", () => {
    const r = resumirCobertura(perguntas);
    expect(Object.values(r).reduce((a, b) => a + b, 0)).toBe(101);
    expect(r["NÃO APLICÁVEL"]).toBe(1);
    // Aparece no relatório quando algo falha, como o teste de contagem pede.
    console.info(`cobertura: ${JSON.stringify(r)}`);
    expect(tabelaCobertura(perguntas)).toContain(`| RESPONDIDA | ${String(r.RESPONDIDA)} |`);
  });
});
