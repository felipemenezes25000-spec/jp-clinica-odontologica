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
  // A revisão comunicada por Felipe em 12/12/2026 refere-se aos lotes originais.
  // Estes hashes registram o recorte editorial da versão 6 e a distribuição por página.
  it("mantém os textos e as respostas publicados na versão 6", () => {
    expect(createHash("sha256").update(JSON.stringify(base)).digest("hex")).toBe(
      "628f361690d52e6833e0fa3670dba77bd545d55371fe749483372be8ddcfbdc4",
    );
    expect(createHash("sha256").update(JSON.stringify(loteAlinhadores)).digest("hex")).toBe(
      "8be8a7b06fedcd545ae9c755092b6405f8ac5d8184de2e3050039bc46d7dc8b1",
    );
    // Revisão clínica e de gestão comunicada por Felipe em 13/12/2026.
    // Dra. Juliana Pelisser Barbosa, CROSP 75.159, lote 8d56b9030fe7.
    expect(createHash("sha256").update(JSON.stringify(indiceDoNovoLote)).digest("hex")).toBe(
      "a001cf3f4392872489296af7cf01c4084a99363abfc746f20850ee5ca9eed67f",
    );
    expect(createHash("sha256").update(JSON.stringify(novoLote)).digest("hex")).toBe(
      "42764d7a4708c43b1ba6919b6f5453befa4ff7aafbbd69345b57a2165728f3e5",
    );
    // A revisão da Dra. Juliana Pelisser Barbosa, confirmada em 13/12/2026,
    // refere-se ao lote original 3ad35edd1819. A versão 6 retirou um tema e dez guias.
    expect(createHash("sha256").update(JSON.stringify(indiceDoLoteClinico)).digest("hex")).toBe(
      "f58f83d27c09936ebb006a5b1b2c3fa58e79e59bfc7c75b6851be01b6986128c",
    );
    expect(createHash("sha256").update(JSON.stringify(loteClinico)).digest("hex")).toBe(
      "bf3df919f4f02e8c0813d757f8583a7cfff84e6cc0b6be97b98025bd29d64076",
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
    expect(paginas).toHaveLength(110 + novas.length);
    expect(perguntas).toHaveLength(571 + novas.flatMap((p) => p.perguntas).length);
    expect(new Set(perguntas.map((p) => p.pergunta)).size).toBe(perguntas.length);
    expect(textos).toHaveLength(109 + novas.flatMap((p) => p.textos).length);
    expect(
      [...perguntas, ...textos].every(
        (t) => t.fontes.length && t.fontes.every((f) => new URL(f).protocol === "https:"),
      ),
    ).toBe(true);
    expect(new Set(guias.map((g) => g.caminho)).size).toBe(75 + novas.length);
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
    const capitulosComNovePerguntas = new Set([
      "/conteudo/alimentacao-e-bebidas-com-alinhadores",
      "/conteudo/sono-e-viagens-com-alinhadores",
    ]);
    expect(loteAlinhadores[tratamento].perguntas).toHaveLength(8);
    for (const { caminho } of capitulos) {
      expect(loteAlinhadores[caminho].perguntas).toHaveLength(
        capitulosComNovePerguntas.has(caminho) ? 9 : 10,
      );
    }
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
