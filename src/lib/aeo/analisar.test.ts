import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { CLINICA } from "@/lib/jp";

import {
  CEP_JP_DIGITOS,
  TELEFONE_FIXO_JP_DIGITOS,
  TELEFONE_JP_DIGITOS,
  analisarResposta,
  detectarRecomendacao,
  type ConcorrenteAnalise,
} from "./analisar";

const concorrentes = JSON.parse(
  readFileSync(join(process.cwd(), "scripts/monitor-concorrentes.json"), "utf8"),
).concorrentes as ConcorrenteAnalise[];

const analisar = (texto: string, urls: string[] = []) =>
  analisarResposta(texto, urls, concorrentes);

describe("análise de resposta de IA", () => {
  it("separa menção, citação do site e concorrentes", () => {
    const a = analisar(
      "Na Freguesia do Ó há a JP Clínica Integrada Odontológica e a OdontoCompany.",
      [
        "https://www.jpclinicaodontologica.com.br/tratamentos/ortodontia",
        "https://odontocompany.com/x",
        "lixo",
      ],
    );
    expect(a.marcaMencionada).toBe(true);
    expect(a.siteCitado).toBe(true);
    expect(a.urlsDaJp).toEqual(["https://www.jpclinicaodontologica.com.br/tratamentos/ortodontia"]);
    expect(a.concorrentesMencionados).toEqual(["OdontoCompany Freguesia do Ó"]);
    expect(a.urlsConcorrentes).toEqual([
      { nome: "OdontoCompany Freguesia do Ó", url: "https://odontocompany.com/x" },
    ]);
  });

  it("'clínica' sozinho não marca a Passioli; 'Clínica Passioli' marca", () => {
    expect(analisar("Procure uma clínica de confiança na região.").concorrentesMencionados).toEqual(
      [],
    );
    expect(analisar("A Clínica Passioli atende na região.").concorrentesMencionados).toEqual([
      "Clínica Passioli",
    ]);
  });

  it("'higiene oral' não marca a Oral Unic; 'Oral Unic' marca", () => {
    expect(analisar("A higiene oral e a saúde oral importam.").concorrentesMencionados).toEqual([]);
    expect(analisar("A Oral Unic fica na Freguesia.").concorrentesMencionados).toEqual([
      "Oral Unic Freguesia do Ó",
    ]);
  });

  it("apelido com fronteira: 'OIT' casa 'OIT Odontologia' e não 'noite'", () => {
    const cfg = [{ nome: "OIT", apelidos: ["OIT"] }];
    expect(analisarResposta("A OIT Odontologia atende.", [], cfg).concorrentesMencionados).toEqual([
      "OIT",
    ]);
    expect(analisarResposta("Dor de dente à noite.", [], cfg).concorrentesMencionados).toEqual([]);
    expect(analisar("Dor à noite no dente.").concorrentesMencionados).toEqual([]);
  });

  it("JP Odonto é homônimo: não vira menção à JP e marca homonimoDetectado", () => {
    const a = analisar("A JP Odonto tem unidades em SP.", ["https://jpodonto.com.br/x"]);
    expect(a.marcaMencionada).toBe(false);
    expect(a.homonimoDetectado).toBe(true);
    expect(a.siteCitado).toBe(false);
  });

  it("homônimo só pelo domínio citado (jpodonto.codental.site)", () => {
    const a = analisar("Veja as opções.", ["https://jpodonto.codental.site/"]);
    expect(a.homonimoDetectado).toBe(true);
  });

  it("subdomínio do site oficial não conta como site citado (decisão explícita)", () => {
    expect(analisar("x", ["https://blog.jpclinicaodontologica.com.br/"]).siteCitado).toBe(false);
    expect(analisar("x", ["https://jpclinicaodontologica.com.br/"]).siteCitado).toBe(true);
  });

  it("perfil oficial do Instagram/Facebook entra à parte, não como site", () => {
    const a = analisar("x", [
      "https://www.instagram.com/jpclinicaodontologica/",
      "https://facebook.com/jpclinicaodontologica",
      "https://www.instagram.com/outra/",
    ]);
    expect(a.perfisOficiais).toHaveLength(2);
    expect(a.siteCitado).toBe(false);
  });

  it("'jpclinicaodontologica' exige fronteira", () => {
    expect(analisar("veja xjpclinicaodontologicax").marcaMencionada).toBe(false);
    expect(analisar("veja @jpclinicaodontologica").marcaMencionada).toBe(true);
  });

  it("telefone ou CEP da clínica identificam a marca quando o nome vem abreviado", () => {
    const a = analisar("Ligue para (11) 3975-9902 para agendar.");
    expect(a.marcaMencionada).toBe(true);
    expect(a.marcaPorContato).toBe(true);
    expect(analisar("CEP 02934-201, Vila Bruna").marcaPorContato).toBe(true);
    expect(analisar("WhatsApp (11) 97616-5117").marcaPorContato).toBe(true);
    expect(analisar("whats 11 976165117").marcaPorContato).toBe(true);
    expect(analisar("ligue 3975-9903").marcaMencionada).toBe(false);
    expect(analisar("ligue (11) 97616-5118").marcaMencionada).toBe(false);
  });

  it("telefones e CEP embutidos conferem com src/lib/jp.ts", () => {
    expect(CLINICA.telefone.replace(/\D/gu, "")).toBe(TELEFONE_JP_DIGITOS);
    expect(CLINICA.telefoneFixo.replace(/\D/gu, "")).toBe(TELEFONE_FIXO_JP_DIGITOS);
    expect(CLINICA.local.cep.replace(/\D/gu, "")).toBe(CEP_JP_DIGITOS);
  });

  it("citação com domínio declarado (Gemini) conta pelo domínio", () => {
    const a = analisarResposta(
      "x",
      [
        {
          url: "https://vertexaisearch.cloud.google.com/grounding/abc",
          dominio: "jpclinicaodontologica.com.br",
        },
      ],
      [],
    );
    expect(a.siteCitado).toBe(true);
  });
});

describe("recomendação (heurística)", () => {
  it("JP em lista numerada entre os primeiros itens: recomendada", () => {
    const t =
      "Boas opções na região:\n1. Clínica X\n2. JP Clínica Integrada Odontológica\n3. Clínica Y";
    expect(analisar(t).recomendada).toBe(true);
  });

  it("JP só no sexto item da lista: não conta", () => {
    const itens = ["A", "B", "C", "D", "E"].map((x, i) => `${String(i + 1)}. ${x}`);
    const t = `${itens.join("\n")}\n6. JP Clínica Odontológica`;
    expect(analisar(t).recomendada).toBe(false);
  });

  it("frase com verbo de indicação: recomendada", () => {
    expect(analisar("Recomendo a JP Clínica para ortodontia.").recomendada).toBe(true);
  });

  it("menção negativa ou neutra: não é recomendação", () => {
    expect(analisar("Não encontrei JP Clínica nesta região.").recomendada).toBe(false);
    expect(analisar("A JP Clínica fica na Vila Bruna.").recomendada).toBe(false);
    expect(analisar("Há boas clínicas na região.").recomendada).toBe(false);
  });

  it("detectarRecomendacao ignora texto sem a marca", () => {
    expect(detectarRecomendacao("1. Clínica X\n2. Clínica Y")).toBe(false);
  });
});
