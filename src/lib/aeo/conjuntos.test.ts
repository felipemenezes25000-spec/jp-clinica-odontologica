import { describe, expect, it } from "vitest";

import { tipoDaPergunta } from "./classificar";
import {
  ErroConjunto,
  GRUPOS_BENCHMARK,
  carregarConjunto,
  filtrarPerguntas,
  hashConteudo,
  recorteDaRodada,
  lerBenchmark,
} from "./conjuntos";

const raiz = process.cwd();
const bench = carregarConjunto(raiz, "benchmark");

describe("conjunto de benchmark (perguntas não marcadas)", () => {
  it("tem ao menos 10 perguntas e cobre todos os grupos", () => {
    expect(bench.perguntas.length).toBeGreaterThanOrEqual(10);
    for (const g of GRUPOS_BENCHMARK)
      expect(
        bench.perguntas.some((p) => p.grupo === g),
        g,
      ).toBe(true);
  });

  it("nenhuma pergunta contém JP, Pelisser, Juliana, Sempre Sorrindo (tipo descoberta)", () => {
    for (const p of bench.perguntas) {
      expect(tipoDaPergunta(p.pergunta), p.pergunta).toBe("descoberta");
      expect(p.tipo).toBe("descoberta");
      expect(p.pergunta).not.toMatch(/\bJP\b|Pelisser|Juliana|Sempre Sorrindo|jpclinica/iu);
    }
  });

  it("inclui as perguntas pedidas, sem repetição", () => {
    const textos = bench.perguntas.map((p) => p.pergunta.toLowerCase());
    for (const q of [
      "dentista na Freguesia do Ó",
      "clínica odontológica Vila Cruz das Almas",
      "dentista infantil Freguesia do Ó",
      "implante dentário na Freguesia do Ó",
      "urgência odontológica na Zona Norte",
    ])
      expect(textos, q).toContain(q.toLowerCase());
    expect(new Set(textos).size).toBe(textos.length);
  });

  it("pergunta localizada declara região; as de saúde geral não", () => {
    for (const p of bench.perguntas) {
      if (p.localizada) expect(p.regiao, p.pergunta).not.toBeNull();
    }
    expect(bench.perguntas.some((p) => !p.localizada && p.regiao === null)).toBe(true);
  });

  it("a versão do conjunto é o hash do conteúdo: muda quando o texto muda", () => {
    expect(bench.versaoConjunto).toMatch(/^[0-9a-f]{12}$/u);
    expect(hashConteudo("a")).not.toBe(hashConteudo("b"));
    expect(hashConteudo("a\r\nb")).toBe(hashConteudo("a\nb"));
  });

  it("o conjunto 101 continua intacto, com versão por hash", () => {
    const c = carregarConjunto(raiz, "101");
    expect(c.perguntas).toHaveLength(101);
    expect(c.versaoConjunto).toMatch(/^[0-9a-f]{12}$/u);
  });
});

describe("validação do benchmark", () => {
  const um = (o: object) =>
    JSON.stringify({
      versao: "x",
      perguntas: [{ grupo: "servico", estagio: "informação", pergunta: "q?", ...o }],
    });

  it("recusa pergunta que nomeia a clínica, grupo ou estágio inválidos e localizada sem região", () => {
    expect(() => lerBenchmark(um({ pergunta: "Telefone da JP Clínica" }))).toThrow(ErroConjunto);
    expect(() => lerBenchmark(um({ grupo: "outro" }))).toThrow(/grupo/u);
    expect(() => lerBenchmark(um({ estagio: "nada" }))).toThrow(/estágio/u);
    expect(() => lerBenchmark(um({ localizada: true }))).toThrow(/regiao/u);
    expect(() => lerBenchmark(JSON.stringify({ versao: "x", perguntas: [] }))).toThrow(
      ErroConjunto,
    );
  });
});

describe("filtros", () => {
  it("--grupo e --regiao (sem acento nem caixa) recortam o benchmark", () => {
    const f = { estagio: null, tipo: null, grupo: null, regiao: null };
    const urg = filtrarPerguntas(bench.perguntas, { ...f, grupo: "urgencia" });
    expect(urg.length).toBeGreaterThan(0);
    expect(urg.every((p) => p.grupo === "urgencia")).toBe(true);
    const fo = filtrarPerguntas(bench.perguntas, { ...f, regiao: "freguesia do o" });
    expect(fo.length).toBeGreaterThan(0);
    expect(fo.every((p) => p.regiao === "Freguesia do Ó")).toBe(true);
    expect(filtrarPerguntas(bench.perguntas, { ...f, regiao: "Marte" })).toEqual([]);
  });
});

describe("recorte da rodada", () => {
  it("não depende da ordem e muda com qualquer pergunta ou concorrente", () => {
    const base = recorteDaRodada(["a", "b"], ["X"]);
    expect(recorteDaRodada(["b", "a", "a"], ["X"])).toBe(base);
    expect(recorteDaRodada(["a"], ["X"])).not.toBe(base);
    expect(recorteDaRodada(["a", "b"], ["X", "Y"])).not.toBe(base);
  });
});
