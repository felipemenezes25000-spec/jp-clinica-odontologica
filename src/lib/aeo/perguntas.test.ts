import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { ARTIGOS } from "../conteudo/artigos";
import { perguntaLocalizada, tipoDaPergunta } from "./classificar";
import {
  COBERTURAS,
  ESTAGIOS,
  resumirCobertura,
  tabelaCobertura,
  type Cobertura,
  type PerguntaAeo,
} from "./cobertura";

const raiz = process.cwd();
/** Campos acrescentados ao mapa (prioridade, URL proposta, evidência e aprovador). */
type Linha = PerguntaAeo & {
  prioridade: "comercial" | "informativa";
  urlProposta: string | null;
  evidencia: { tipo: string; trecho: string } | null;
  aprovador: string | null;
};
const perguntas = JSON.parse(
  readFileSync(join(raiz, "docs/auditoria/aeo-perguntas.json"), "utf8"),
) as Linha[];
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
          "aprovador",
          "cobertura",
          "estagio",
          "evidencia",
          "localizada",
          "observacao",
          "paginaAlvo",
          "pergunta",
          "prioridade",
          "tipo",
          "urlProposta",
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

  it("/como-chegar existe: as perguntas de localização apontam para ela e ninguém cita o SEOL-01", () => {
    const comoChegar = "https://www.jpclinicaodontologica.com.br/como-chegar";
    expect(urlsDoSitemap).toContain(comoChegar);
    const esperado: Record<string, Cobertura> = {
      "Clínica odontológica na Vila Bruna": "RESPONDIDA",
      "Dentista perto da Av. Edgar Facó": "RESPONDIDA",
      // Pirituba e Cachoeirinha são regiões atendidas, não o endereço: PARCIAL.
      "Dentista em Pirituba": "PARCIAL",
      "Dentista na Cachoeirinha": "PARCIAL",
      "Onde fica a JP Clínica?": "RESPONDIDA",
    };
    for (const [q, cobertura] of Object.entries(esperado)) {
      const p = perguntas.find((x) => x.pergunta === q);
      expect(p?.cobertura, q).toBe(cobertura);
      expect(p?.paginaAlvo, q).toBe(comoChegar);
    }
    // SEOL-01 (criar /como-chegar) já foi atendido: nenhuma linha o cita.
    for (const p of perguntas) expect(p.observacao, p.pergunta).not.toContain("SEOL-01");
  });

  it("prioridade segue a regra do estágio e urlProposta só existe onde falta resposta", () => {
    const comerciais = new Set(["comparação", "consideração", "decisão", "agendamento"]);
    for (const p of perguntas) {
      expect(p.prioridade, p.pergunta).toBe(
        comerciais.has(p.estagio) ? "comercial" : "informativa",
      );
      if (p.cobertura === "RESPONDIDA" || p.cobertura === "NÃO APLICÁVEL") {
        expect(p.urlProposta, p.pergunta).toBeNull();
      } else {
        expect(p.urlProposta, p.pergunta).toMatch(/^\/[a-z0-9\-/]*$/u);
      }
      // O aprovador só vem do registro (aprovacoes.ts), conferido em visibilidade.test.ts.
      if (p.cobertura !== "RESPONDIDA") expect(p.aprovador, p.pergunta).toBeNull();
    }
  });

  it("a observação não afirma que Facetas 'não constam' enquanto jp.ts as lista", () => {
    for (const p of perguntas.filter((x) => /faceta/iu.test(x.pergunta)))
      expect(p.observacao, p.pergunta).not.toMatch(/não constam/iu);
  });

  it("perguntas que dependem da clínica ficam BLOQUEADAS e nunca RESPONDIDAS", () => {
    for (const q of [
      "Quanto custa um implante dentário?",
      "Quanto custa um aparelho ortodôntico?",
      "Quanto custa clareamento dental?",
      "Dá para parcelar o tratamento?",
      "Tem estacionamento?",
      "A JP abre sábado?",
      "Quais as formas de pagamento?",
      "Resina ou faceta de porcelana?",
      "A clínica tem acessibilidade para cadeirantes?",
      "Como chegar à JP Clínica de transporte público?",
    ]) {
      expect(perguntas.find((x) => x.pergunta === q)?.cobertura, q).toBe("BLOQUEADA PELA CLÍNICA");
    }
  });

  it("os 14 artigos publicados em /conteudo/<slug> estão mapeados nas perguntas que respondem", () => {
    expect(ARTIGOS).toHaveLength(14);
    // Estes dois não têm pergunta própria no mapa: o primeiro responde a uma
    // pergunta de preço (BLOQUEADA, o site não publica valores) e o segundo é
    // uma pergunta de confiança que o mapa não traz.
    const semPergunta = new Set([
      "quanto-custa-implante-dentario",
      "como-saber-se-um-dentista-e-bom",
    ]);
    const alvos = new Set(perguntas.map((p) => p.paginaAlvo));
    for (const { slug } of ARTIGOS) {
      if (semPergunta.has(slug)) continue;
      expect(alvos, slug).toContain(`https://www.jpclinicaodontologica.com.br/conteudo/${slug}`);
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
