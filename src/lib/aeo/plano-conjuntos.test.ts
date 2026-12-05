import { describe, expect, it } from "vitest";

import { carregarConjunto, filtrarPerguntas } from "./conjuntos";
import { ehSemResposta, metricasDe } from "./metricas";
import { ErroDeUso, descreverSimulacao, parsearArgs, planejar } from "./plano";
import { PLATAFORMAS, configsEfetivas } from "./plataformas";
import type { LinhaConsulta } from "./registro";

const CHAVES = { OPENAI_API_KEY: "sk-teste", GEMINI_API_KEY: "g-teste" };
const bench = carregarConjunto(process.cwd(), "benchmark");

describe("flags de conjunto, grupo, região, concorrentes e retomada", () => {
  it("padrão: conjunto 101, sem filtros", () => {
    const a = parsearArgs([], {});
    expect(a).toMatchObject({
      conjunto: "101",
      grupo: null,
      regiao: null,
      concorrentes: null,
      retomar: null,
    });
  });

  it("aceita --conjunto benchmark, --grupo, --regiao, --concorrentes e --retomar", () => {
    const a = parsearArgs(
      [
        "--conjunto=benchmark",
        "--grupo",
        "urgencia",
        "--regiao",
        "Zona Norte",
        "--concorrentes",
        "Sorridents, OdontoCompany",
        "--executar",
        "--limite",
        "3",
        "--teto-usd",
        "1",
        "--retomar",
        "20261204T153012Z-a1b2c3",
      ],
      CHAVES,
    );
    expect(a).toMatchObject({
      conjunto: "benchmark",
      grupo: "urgencia",
      regiao: "Zona Norte",
      concorrentes: ["Sorridents", "OdontoCompany"],
      retomar: "20261204T153012Z-a1b2c3",
    });
  });

  it("recusa valor inválido e usos que só fazem sentido no benchmark", () => {
    expect(() => parsearArgs(["--conjunto", "x"], {})).toThrow(ErroDeUso);
    expect(() => parsearArgs(["--grupo", "urgencia"], {})).toThrow(/benchmark/u);
    expect(() => parsearArgs(["--conjunto", "benchmark", "--grupo", "x"], {})).toThrow(/grupo/u);
    expect(() => parsearArgs(["--regiao", "Zona Norte"], {})).toThrow(/benchmark/u);
    expect(() => parsearArgs(["--retomar", "20261204T153012Z-a1b2c3"], {})).toThrow(/--executar/u);
    expect(() =>
      parsearArgs(["--executar", "--limite", "1", "--teto-usd", "1", "--retomar", "../x"], {}),
    ).toThrow(/runId/u);
  });

  it("modelo desligado vindo do ambiente é erro de uso (nada de gastar com modelo roteado)", () => {
    expect(() => parsearArgs([], { AEO_MODELO_GEMINI: "gemini-2.5-flash" })).toThrow(/desligado/u);
    expect(parsearArgs([], { AEO_MODELO_OPENAI: "gpt-6.2-astra" }).configs.openai.modelo).toBe(
      "gpt-6.2-astra",
    );
  });
});

describe("planejamento sobre o benchmark", () => {
  it("--grupo recorta; o plano respeita limite e preserva a ordem pergunta a pergunta", () => {
    const urg = filtrarPerguntas(bench.perguntas, {
      estagio: null,
      tipo: null,
      grupo: "urgencia",
      regiao: null,
    });
    const p = planejar(urg, ["openai", "gemini"], { limite: 3, tetoUsd: null });
    expect(p.itens).toHaveLength(3);
    expect(p.itens.every((i) => i.pergunta.grupo === "urgencia")).toBe(true);
    expect(p.itens.map((i) => i.plataforma)).toEqual(["openai", "gemini", "openai"]);
  });

  it("a simulação do benchmark mostra o conjunto e não gasta nada", () => {
    const a = parsearArgs(["--conjunto", "benchmark", "--limite", "10"], CHAVES);
    const { linhas } = descreverSimulacao(a, bench.perguntas);
    const texto = linhas.join("\n");
    expect(texto).toContain("Conjunto: benchmark");
    expect(texto).toContain("SIMULAÇÃO");
    expect(texto).not.toContain("sk-teste");
    expect(texto).toContain("--conjunto benchmark");
  });

  it("o custo estimado usa as buscas médias por consulta", () => {
    const cfg = configsEfetivas({});
    const sem = planejar(
      bench.perguntas.slice(0, 1),
      ["gemini"],
      { limite: null, tetoUsd: null },
      cfg,
    );
    expect(sem.custoEstimadoUsd).toBeGreaterThan(PLATAFORMAS.gemini.preco.usdPorChamadaBusca);
  });
});

describe("sem resposta é diferente de erro", () => {
  const base = {
    esquema: 3,
    runId: "r",
    data: "2026-12-04T00:00:00Z",
    plataforma: "openai",
    status: "ok",
    erro: null,
    resposta: "t",
    marcaMencionada: false,
    siteCitado: false,
    recomendada: false,
    homonimoDetectado: false,
  } as unknown as LinhaConsulta;
  const l = (o: Partial<LinhaConsulta>): LinhaConsulta => ({ ...base, ...o });

  it("resposta vazia entra em semResposta, não em erros; ambos fora do denominador", () => {
    const m = metricasDe([
      l({}),
      l({ status: "erro", erro: "resposta_vazia", resposta: null }),
      l({ status: "erro", erro: "HTTP 500", resposta: null }),
      l({ status: "erro", erro: "timeout após 60000 ms", resposta: null }),
    ]);
    expect(m).toMatchObject({
      tentadas: 4,
      validas: 1,
      semResposta: 1,
      erros: 2,
      indisponiveis: 3,
    });
    expect(ehSemResposta(l({ status: "erro", erro: "HTTP 500", resposta: null }))).toBe(false);
  });
});
