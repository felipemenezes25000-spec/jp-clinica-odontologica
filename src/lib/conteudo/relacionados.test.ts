import { describe, expect, it } from "vitest";

import { ARTIGOS } from "./artigos";
import type { ResumoDeArtigo } from "./indice";
import { artigosDoTratamento, outrosArtigos, tratamentoDoArtigo } from "./relacionados";
import { TRATAMENTOS } from "@/lib/jp";

const falso = (slug: string, tratamentoRelacionado?: string): ResumoDeArtigo => ({
  pergunta: `Pergunta de ${slug}?`,
  resumo: `Resumo de ${slug}.`,
  slug,
  ...(tratamentoRelacionado === undefined ? {} : { tratamentoRelacionado }),
});

describe("relações reais entre tratamento e artigo", () => {
  it("todo tratamentoRelacionado dos artigos publicados é um tratamento de TRATAMENTOS", () => {
    for (const a of ARTIGOS) {
      if (a.tratamentoRelacionado === undefined) continue;
      expect(
        TRATAMENTOS.some((t) => t.slug === a.tratamentoRelacionado),
        `${a.slug} aponta para ${a.tratamentoRelacionado}`,
      ).toBe(true);
    }
  });

  it("artigosDoTratamento devolve só o que a RT ligou ao tratamento", () => {
    expect(artigosDoTratamento("limpeza-profilaxia").map((a) => a.slug)).toEqual([
      "gengiva-sangrando",
      "mau-halito-gengiva",
      "boca-seca-carie",
      "gestante-no-dentista",
    ]);
    expect(artigosDoTratamento("proteses-dentarias").map((a) => a.slug)).toEqual([
      "dentadura-ou-protocolo",
    ]);
    expect(artigosDoTratamento("restauracoes").map((a) => a.slug)).toEqual([
      "dor-de-dente-a-noite",
      "dente-sensivel-ao-gelado",
    ]);
    expect(artigosDoTratamento("implantes-dentarios").map((a) => a.slug)).toEqual([
      "quanto-custa-implante-dentario",
      "implante-dentario-como-funciona-e-dor",
      "cuidados-depois-do-implante-dentario",
    ]);
    expect(artigosDoTratamento("odontopediatria").map((a) => a.slug)).toEqual([
      "carie-no-dente-de-leite",
    ]);
    expect(artigosDoTratamento("clareamento-dental").map((a) => a.slug)).toEqual([
      "clareamento-caseiro-ou-no-consultorio",
      "dente-amarelado-e-clareamento",
    ]);
  });

  it("tratamento sem artigo devolve lista vazia — sem relação inventada por palavra-chave", () => {
    expect(artigosDoTratamento("ortodontia")).toEqual([]);
    expect(artigosDoTratamento("harmonizacao-orofacial")).toEqual([]);
    expect(artigosDoTratamento("inexistente")).toEqual([]);
  });

  it("tratamentoDoArtigo devolve o tratamento com página, ou undefined", () => {
    expect(tratamentoDoArtigo("gengiva-sangrando")?.slug).toBe("limpeza-profilaxia");
    expect(tratamentoDoArtigo("siso-precisa-extrair")).toBeUndefined();
    expect(tratamentoDoArtigo("dor-na-mandibula-dtm")).toBeUndefined();
    expect(tratamentoDoArtigo("tratamento-de-canal")).toBeUndefined();
    expect(tratamentoDoArtigo("retracao-gengival-tem-tratamento")).toBeUndefined();
    expect(tratamentoDoArtigo("nao-existe")).toBeUndefined();
  });

  it("slug de tratamento inválido não vira link: tratamentoDoArtigo devolve undefined", () => {
    expect(tratamentoDoArtigo("x", [falso("x", "inexistente")])).toBeUndefined();
  });

  it("um tratamento pode ter mais de um artigo, na ordem de publicação", () => {
    const lista = [falso("a", "ortodontia"), falso("b"), falso("c", "ortodontia")];
    expect(artigosDoTratamento("ortodontia", lista).map((a) => a.slug)).toEqual(["a", "c"]);
  });
});

describe("outros artigos (leia também)", () => {
  it("devolve de 2 a 3 outros, nunca o próprio, sem repetir", () => {
    for (const a of ARTIGOS) {
      const outros = outrosArtigos(a.slug);
      expect(outros.length).toBeGreaterThanOrEqual(2);
      expect(outros.length).toBeLessThanOrEqual(3);
      expect(outros.map((o) => o.slug)).not.toContain(a.slug);
      expect(new Set(outros.map((o) => o.slug)).size).toBe(outros.length);
    }
  });

  it("todo artigo recebe link de pelo menos um outro: nenhuma folha órfã", () => {
    for (const a of ARTIGOS) {
      const recebe = ARTIGOS.some((o) => outrosArtigos(o.slug).some((x) => x.slug === a.slug));
      expect(recebe, a.slug).toBe(true);
    }
  });

  it("ordem circular: o último volta ao primeiro", () => {
    const lista = ["a", "b", "c", "d"].map((s) => falso(s));
    expect(outrosArtigos("c", 3, lista).map((a) => a.slug)).toEqual(["d", "a", "b"]);
  });
});
