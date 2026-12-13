import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { bibliotecaPublicada as acervo } from "../biblioteca-descoberta";
import { SITE_URL } from "../jp";
import { gerarLlmsFullTxt, gerarLlmsTxt } from "../llms";
import loteAlinhadores from "./alinhadores-publicados.json";
import base from "./biblioteca.json";
import { headDoGuia } from "./cabecalho-guia";
import { DESTINOS_COMPLEMENTARES_PUBLICADOS as guias } from "./destinos-complementares";
import {
  CAMINHO_DO_TRATAMENTO_COM_ALINHADORES as tratamento,
  CAPITULOS_DE_ALINHADORES as capitulos,
} from "./indice-de-alinhadores";
import { linksDeLeitura } from "./links-de-leitura";

describe("Biblioteca da JP", () => {
  // Aprovação da Dra. Juliana Pelisser Barbosa (RT e gestão), comunicada
  // por Felipe em 12/12/2026. Vincula também a distribuição por página.
  it("mantém a versão aprovada dos textos e das respostas", () => {
    expect(createHash("sha256").update(JSON.stringify(base)).digest("hex")).toBe(
      "3226a9bb9f96444862d63ccabee5ffd05ed776cda7ccef50ef84c267fbe0c0e3",
    );
    expect(createHash("sha256").update(JSON.stringify(loteAlinhadores)).digest("hex")).toBe(
      "54935ec9c00e0a05dd7ee5b7eb8f5d1a1943d380840471bd46f32d0befefd8ea",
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
          ...(p.id ? { url: SITE_URL + guia.caminho + "#" + p.id } : {}),
          acceptedAnswer: { "@type": "Answer", text: p.resposta },
        })),
      );
    }
  });
  it("preserva perguntas distintas, fontes e vínculos dos guias", () => {
    const paginas = Object.values(acervo);
    const perguntas = paginas.flatMap((p) => p.perguntas);
    const textos = paginas.flatMap((p) => p.textos);
    expect(paginas).toHaveLength(112);
    expect(perguntas).toHaveLength(579);
    expect(new Set(perguntas.map((p) => p.pergunta)).size).toBe(perguntas.length);
    expect(textos).toHaveLength(111);
    expect(
      [...perguntas, ...textos].every(
        (t) => t.fontes.length && t.fontes.every((f) => new URL(f).protocol === "https:"),
      ),
    ).toBe(true);
    expect(new Set(guias.map((g) => g.caminho)).size).toBe(77);
    for (const g of guias) {
      expect(acervo[g.caminho]?.textos[0]?.titulo).toBe(g.titulo);
      expect(acervo[g.caminho]?.revisadoEm).toBe(g.revisadoEm);
    }
  });

  it("mantém a introdução no tratamento e inclui os capítulos e respostas na descoberta", () => {
    expect(capitulos).toHaveLength(12);
    expect(Object.keys(loteAlinhadores)).toEqual([tratamento, ...capitulos.map((c) => c.caminho)]);
    expect(Object.values(loteAlinhadores).map((lote) => lote.perguntas.length)).toEqual([
      8,
      ...Array.from({ length: 12 }, () => 10),
    ]);
    expect(acervo[tratamento]?.textos).toEqual([
      ...base[tratamento].textos,
      ...loteAlinhadores[tratamento].textos,
    ]);
    expect(acervo[tratamento]?.perguntas).toEqual([
      ...base[tratamento].perguntas,
      ...loteAlinhadores[tratamento].perguntas,
    ]);
    const resumo = gerarLlmsTxt();
    const completo = gerarLlmsFullTxt();
    for (const [caminho, lote] of Object.entries(loteAlinhadores)) {
      expect(resumo).toContain(SITE_URL + caminho);
      expect(completo).toContain(SITE_URL + caminho);
      expect(new Set(lote.perguntas.map((p) => p.id)).size).toBe(lote.perguntas.length);
      for (const p of lote.perguntas) expect(completo).toContain(p.pergunta + "\n" + p.resposta);
      if (caminho !== tratamento)
        expect(linksDeLeitura(caminho).map((link) => link.caminho)).toContain(tratamento);
    }
  });
});
