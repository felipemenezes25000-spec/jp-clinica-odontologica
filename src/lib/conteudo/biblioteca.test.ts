import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { bibliotecaPublicada as acervo } from "../biblioteca-descoberta";
import { headDoGuia } from "./cabecalho-guia";
import { DESTINOS_COMPLEMENTARES_PUBLICADOS as guias } from "./destinos-complementares";

describe("Biblioteca da JP", () => {
  // Aprovação da Dra. Juliana Pelisser Barbosa (RT e gestão), comunicada
  // por Felipe em 12/12/2026. Vincula também a distribuição por página.
  it("mantém a versão aprovada dos textos e das respostas", () => {
    expect(createHash("sha256").update(JSON.stringify(acervo)).digest("hex")).toBe(
      "6c0e0d7f61161649db87e2654934510d9e88c0c68063d35329fcecc096867338",
    );
  });
  it("publica o contexto do Schema.org e apenas as respostas da página", () => {
    for (const guia of guias) {
      const pagina = acervo[guia.caminho]!;
      const dados = JSON.parse(headDoGuia(guia.caminho, pagina).scripts[0]!.children);
      expect(dados["@context"]).toBe("https://schema.org");
      expect(dados.hasPart.mainEntity).toEqual(
        pagina.perguntas.map((p) => ({
          "@type": "Question",
          name: p.pergunta,
          acceptedAnswer: { "@type": "Answer", text: p.resposta },
        })),
      );
    }
  });
  it("preserva perguntas distintas, fontes e vínculos dos guias", () => {
    const paginas = Object.values(acervo);
    const perguntas = paginas.flatMap((p) => p.perguntas);
    const textos = paginas.flatMap((p) => p.textos);
    expect(paginas).toHaveLength(100);
    expect(perguntas).toHaveLength(451);
    expect(new Set(perguntas.map((p) => p.pergunta)).size).toBe(451);
    expect(textos).toHaveLength(98);
    expect(
      [...perguntas, ...textos].every(
        (t) => t.fontes.length && t.fontes.every((f) => new URL(f).protocol === "https:"),
      ),
    ).toBe(true);
    expect(new Set(guias.map((g) => g.caminho)).size).toBe(65);
    for (const g of guias) {
      expect(acervo[g.caminho]?.textos[0]?.titulo).toBe(g.titulo);
      expect(acervo[g.caminho]?.revisadoEm).toBe(g.revisadoEm);
    }
  });
});
