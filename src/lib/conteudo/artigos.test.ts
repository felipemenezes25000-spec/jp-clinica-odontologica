import { describe, expect, it } from "vitest";

import { ARTIGOS, dadosDoArtigo, validarArtigo, type Artigo } from "./artigos";
import { RASCUNHOS } from "./rascunhos";
import { EQUIPE, GESTOR, RESPONSAVEL_TECNICA } from "@/lib/jp";

const exemplo = (parcial: Partial<Artigo> = {}): Artigo => ({
  slug: "exemplo",
  pergunta: "Como funciona a avaliação?",
  respostaDireta:
    "A avaliação é uma consulta em que o dentista examina a boca, conversa sobre o que incomoda e indica os próximos passos.",
  secoes: [
    { titulo: "O exame", texto: "Texto." },
    { titulo: "Depois", texto: "Texto." },
  ],
  quandoProcurarAvaliacao: "Sempre que houver dor ou sangramento.",
  limitacoes: "Não substitui consulta.",
  perguntasRelacionadas: [],
  referencias: [
    { titulo: "A", url: "https://website.cfo.org.br/", fonte: "CFO" },
    { titulo: "B", url: "https://www.gov.br/saude/", fonte: "Ministério da Saúde" },
  ],
  autor: RESPONSAVEL_TECNICA.nome,
  revisor: RESPONSAVEL_TECNICA.nome,
  publicadoEm: "2026-11-01",
  revisadoEm: "2026-11-02",
  ...parcial,
});

describe("biblioteca editorial", () => {
  it("todo artigo publicado passa na validação", () => {
    for (const a of ARTIGOS) expect(validarArtigo(a), a.slug).toEqual([]);
  });

  it("um artigo completo passa", () => {
    expect(validarArtigo(exemplo(), new Date(2026, 11, 3))).toEqual([]);
  });

  it("revisor precisa ser dentista da equipe — não o gestor, não a fisioterapeuta, não um nome inventado", () => {
    const fisio = EQUIPE.find((p) => p.conselho === "CREFITO")?.nome ?? "";
    for (const revisor of [GESTOR.nome, fisio, "Dr. Inventado"]) {
      expect(validarArtigo(exemplo({ revisor })).join()).toContain("revisor");
    }
  });

  it("barra promessa de resultado e falta de fontes", () => {
    const e = validarArtigo(
      exemplo({
        respostaDireta:
          "Resultado garantido e sem dor, com tudo resolvido na hora para todo paciente da clínica, sempre.",
        referencias: [],
      }),
    );
    expect(e.join()).toMatch(/linguagem vedada/u);
    expect(e.join()).toMatch(/referências/u);
  });

  it("o JSON-LD aponta autor e revisor para pessoas do grafo", () => {
    const j = dadosDoArtigo(exemplo());
    expect(j.reviewedBy["@id"]).toMatch(/#pessoa-juliana-pelisser-barbosa$/u);
    expect(j.lastReviewed).toBe("2026-11-02");
  });
});

describe("revisora externa e rascunhos", () => {
  it("aceita dentista de fora com CRO, como autora e revisora", () => {
    const a = exemplo({
      autor: "Dra. Fulana Exemplo",
      revisor: "Dra. Fulana Exemplo",
      revisorExterno: { nome: "Dra. Fulana Exemplo", registro: "CRO-SP 123456" },
    });
    expect(validarArtigo(a, new Date(2026, 11, 3))).toEqual([]);
    const j = dadosDoArtigo(a);
    expect(j.reviewedBy).toMatchObject({
      "@type": "Person",
      identifier: { propertyID: "CRO-SP", value: "123456" },
    });
  });

  it("recusa registro fora do formato e nome divergente", () => {
    const e = validarArtigo(
      exemplo({ revisor: "Dra. A", revisorExterno: { nome: "Dra. B", registro: "123" } }),
    ).join();
    expect(e).toMatch(/igual a revisor/u);
    expect(e).toMatch(/registro/u);
  });

  it("rascunhos não estão publicados e já cumprem o contrato de conteúdo", () => {
    const slugs = new Set(ARTIGOS.map((a) => a.slug));
    for (const r of RASCUNHOS) {
      expect(slugs.has(r.slug)).toBe(false);
      const simulado = exemplo({
        ...r,
        autor: "Dra. X",
        revisor: "Dra. X",
        revisorExterno: { nome: "Dra. X", registro: "CRO-SP 1" },
      });
      expect(validarArtigo(simulado, new Date(2026, 11, 3)), r.slug).toEqual([]);
    }
  });
});
