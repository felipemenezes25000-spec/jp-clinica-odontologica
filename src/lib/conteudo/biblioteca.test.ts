import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { bibliotecaPublicada as acervo } from "../biblioteca-descoberta";
import { SITE_URL } from "../jp";
import { gerarLlmsFullTxt, gerarLlmsTxt } from "../llms";
import loteAlinhadores from "./alinhadores-publicados.json";
import base from "./biblioteca.json";
import novoLote from "./guias-de-tratamentos-conteudo.json";
import loteClinico from "./guias-clinicos-conteudo.json";
import indiceDoLoteClinico from "./guias-clinicos-publicados.json";
import { headDoGuia } from "./cabecalho-guia";
import { DESTINOS_PUBLICADOS as guias } from "./destinos-publicados";
import {
  CAMINHO_DO_TRATAMENTO_COM_ALINHADORES as tratamento,
  CAPITULOS_DE_ALINHADORES as capitulos,
} from "./indice-de-alinhadores";
import { GUIAS_DE_TRATAMENTOS_PUBLICADOS } from "./indice-de-guias-de-tratamentos";
import { GUIAS_CLINICOS_PUBLICADOS } from "./indice-de-guias-clinicos";
import indiceDoNovoLote from "./guias-de-tratamentos-publicados.json";
import { linksDeLeitura } from "./links-de-leitura";

describe("Biblioteca da JP", () => {
  // Aprovação da Dra. Juliana Pelisser Barbosa (RT e gestão), comunicada
  // por Felipe em 12/12/2026. Vincula também a distribuição por página.
  it("mantém a versão aprovada dos textos e das respostas", () => {
    expect(createHash("sha256").update(JSON.stringify(base)).digest("hex")).toBe(
      "569c4bef3a43f2ca405ccb100aeaa0e11ebf8054ab389d59adb768016a0efacf",
    );
    expect(createHash("sha256").update(JSON.stringify(loteAlinhadores)).digest("hex")).toBe(
      "54935ec9c00e0a05dd7ee5b7eb8f5d1a1943d380840471bd46f32d0befefd8ea",
    );
    // Revisão clínica e de gestão comunicada por Felipe em 13/12/2026.
    // Dra. Juliana Pelisser Barbosa, CROSP 75.159, lote 8d56b9030fe7.
    expect(createHash("sha256").update(JSON.stringify(indiceDoNovoLote)).digest("hex")).toBe(
      "a001cf3f4392872489296af7cf01c4084a99363abfc746f20850ee5ca9eed67f",
    );
    expect(createHash("sha256").update(JSON.stringify(novoLote)).digest("hex")).toBe(
      "42764d7a4708c43b1ba6919b6f5453befa4ff7aafbbd69345b57a2165728f3e5",
    );
    // Lote 3ad35edd1819, revisado e aprovado pela Dra. Juliana Pelisser Barbosa,
    // CROSP 75.159. Felipe confirmou a revisão completa em 13/12/2026.
    expect(createHash("sha256").update(JSON.stringify(indiceDoLoteClinico)).digest("hex")).toBe(
      "d3b639ecc5086d3f5c28bdd4c8dae9793af631fb33958211b48974b1599c521a",
    );
    expect(createHash("sha256").update(JSON.stringify(loteClinico)).digest("hex")).toBe(
      "168d3077056144b74adadd59383ac3565279f978c377cf91b24285e84b4bae7b",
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
    const novas = Object.values({ ...novoLote, ...loteClinico }) as (typeof paginas)[number][];
    expect(paginas).toHaveLength(112 + novas.length);
    expect(perguntas).toHaveLength(581 + novas.flatMap((p) => p.perguntas).length);
    expect(new Set(perguntas.map((p) => p.pergunta)).size).toBe(perguntas.length);
    expect(textos).toHaveLength(111 + novas.flatMap((p) => p.textos).length);
    expect(
      [...perguntas, ...textos].every(
        (t) => t.fontes.length && t.fontes.every((f) => new URL(f).protocol === "https:"),
      ),
    ).toBe(true);
    expect(new Set(guias.map((g) => g.caminho)).size).toBe(77 + novas.length);
    for (const g of guias) {
      expect(acervo[g.caminho]?.textos[0]?.titulo).toBe(g.titulo);
      expect(acervo[g.caminho]?.revisadoEm).toBe(g.revisadoEm);
    }
  });

  it("mantém a navegação, as âncoras e a descoberta dos guias clínicos", () => {
    expect(GUIAS_CLINICOS_PUBLICADOS.map(({ caminho }) => caminho).sort()).toEqual(
      Object.keys(loteClinico).sort(),
    );
    const resumo = gerarLlmsTxt();
    const completo = gerarLlmsFullTxt();
    for (const guia of GUIAS_CLINICOS_PUBLICADOS) {
      const pagina = acervo[guia.caminho]!;
      expect(acervo[guia.tema.caminho], guia.tema.caminho).toBeDefined();
      expect(linksDeLeitura(guia.caminho)[0]).toEqual(guia.tema);
      expect(resumo).toContain(SITE_URL + guia.caminho);
      expect(completo).toContain(SITE_URL + guia.caminho);
      expect(new Set(pagina.perguntas.map(({ id }) => id)).size).toBe(pagina.perguntas.length);
      for (const pergunta of pagina.perguntas) {
        expect(completo).toContain(pergunta.pergunta + "\n" + pergunta.resposta);
      }
      if (pagina.video) expect(completo).toContain(SITE_URL + pagina.video.arquivo);
    }
  });

  it("mantém o índice e a descoberta dos guias de tratamento em sincronia", () => {
    expect(GUIAS_DE_TRATAMENTOS_PUBLICADOS.map((guia) => guia.caminho).sort()).toEqual(
      Object.keys(novoLote).sort(),
    );
    const resumo = gerarLlmsTxt();
    const completo = gerarLlmsFullTxt();
    for (const guia of GUIAS_DE_TRATAMENTOS_PUBLICADOS) {
      expect(resumo).toContain(SITE_URL + guia.caminho);
      expect(completo).toContain(SITE_URL + guia.caminho);
      expect(linksDeLeitura(guia.caminho).map(({ caminho }) => caminho)).toContain(
        `/tratamentos/${guia.tratamento}`,
      );
      const pagina = acervo[guia.caminho]!;
      if (pagina.video) {
        const dados = JSON.parse(headDoGuia(guia.caminho, pagina).scripts[0]!.children);
        expect(dados.video.contentUrl).toBe(SITE_URL + pagina.video.arquivo);
        expect(completo).toContain(SITE_URL + pagina.video.arquivo);
      }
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
