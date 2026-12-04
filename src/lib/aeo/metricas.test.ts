import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { formatarTaxa, metricasDe, resumir } from "./metricas";
import { ESQUEMA_VERSAO, gerarRunId, gravarResumo, type LinhaConsulta } from "./registro";

const base: LinhaConsulta = {
  esquema: ESQUEMA_VERSAO,
  runId: "r1",
  data: "2026-12-04T10:00:00.000Z",
  plataforma: "openai",
  modeloPedido: "m",
  modeloRetornado: "m",
  ferramentaBusca: "f",
  idioma: "pt-BR",
  localizacaoDeclarada: null,
  canal: "api",
  pergunta: "p",
  tipo: "descoberta",
  estagio: "descoberta",
  promptEnviado: "p",
  status: "ok",
  erro: null,
  resposta: "texto",
  citacoes: [],
  marcaMencionada: false,
  marcaPorContato: false,
  recomendada: false,
  siteCitado: false,
  urlsDaJp: [],
  perfisOficiais: [],
  concorrentesMencionados: [],
  urlsConcorrentes: [],
  homonimoDetectado: false,
};
const l = (o: Partial<LinhaConsulta>): LinhaConsulta => ({ ...base, ...o });

describe("métricas com denominador de consultas válidas", () => {
  it("10 linhas (6 ok, 2 erro, 1 timeout, 1 sem credencial): validas=6, taxa=menções/6", () => {
    const linhas = [
      ...Array.from({ length: 6 }, (_, i) => l({ marcaMencionada: i < 3 })),
      l({ status: "erro", erro: "HTTP 503", resposta: null }),
      l({ status: "erro", erro: "HTTP 503", resposta: null }),
      l({ status: "erro", erro: "timeout após 60000 ms", resposta: null }),
      l({ status: "sem_credencial", pergunta: null, tipo: null, resposta: null }),
    ];
    const m = metricasDe(linhas);
    expect(m.validas).toBe(6);
    expect(m.tentadas).toBe(9);
    expect(m.indisponiveis).toBe(3);
    expect(m.taxaMencao).toBe(3 / 6);
  });

  it("plataforma só com falhas: taxa null, nunca 0", () => {
    const m = metricasDe([
      l({ status: "erro", resposta: null }),
      l({ status: "erro", resposta: null }),
    ]);
    expect(m.validas).toBe(0);
    expect(m.taxaMencao).toBeNull();
    expect(m.taxaSiteCitado).toBeNull();
    expect(m.taxaRecomendada).toBeNull();
    expect(formatarTaxa(m.taxaMencao)).toBe("indisponível");
  });

  it("resposta vazia fica fora do denominador", () => {
    const m = metricasDe([l({ resposta: "   " }), l({ marcaMencionada: true })]);
    expect(m.validas).toBe(1);
    expect(m.taxaMencao).toBe(1);
    expect(m.indisponiveis).toBe(1);
  });

  it("separa marca de descoberta e sinaliza credencial", () => {
    const r = resumir([
      l({ tipo: "marca", marcaMencionada: true }),
      l({ tipo: "descoberta", marcaMencionada: false }),
      l({
        plataforma: "gemini",
        status: "sem_credencial",
        pergunta: null,
        tipo: null,
        resposta: null,
      }),
      l({
        plataforma: "perplexity",
        status: "erro",
        erro: "credencial_invalida (HTTP 401)",
        resposta: null,
      }),
    ]);
    expect(r.porPlataforma["openai"]?.marca.taxaMencao).toBe(1);
    expect(r.porPlataforma["openai"]?.descoberta.taxaMencao).toBe(0);
    expect(r.porPlataforma["gemini"]?.semCredencial).toBe(true);
    expect(r.porPlataforma["gemini"]?.total.taxaMencao).toBeNull();
    expect(r.porPlataforma["perplexity"]?.credencialInvalida).toBe(true);
  });

  it("resumir filtra por runId", () => {
    const r = resumir([l({ runId: "a", marcaMencionada: true }), l({ runId: "b" })], "a");
    expect(r.porPlataforma["openai"]?.total.validas).toBe(1);
    expect(r.porPlataforma["openai"]?.total.taxaMencao).toBe(1);
  });
});

describe("runId e resumo imutável", () => {
  let dir = "";
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("runId é ordenável, sem dois-pontos e muda a cada sorteio", () => {
    const a = gerarRunId(new Date("2026-12-04T15:30:12Z"), () => 0);
    expect(a).toBe("20261204T153012Z-000000");
    expect(gerarRunId(new Date("2026-12-04T15:30:12Z"), () => 0.99)).not.toBe(a);
  });

  it("gravarResumo falha com EEXIST ao repetir o runId; rodadas distintas coexistem", () => {
    dir = mkdtempSync(join(tmpdir(), "aeo-"));
    gravarResumo(dir, "r1", { a: 1 });
    expect(() => gravarResumo(dir, "r1", { a: 2 })).toThrow(/EEXIST/u);
    expect(() => gravarResumo(dir, "r2", { a: 2 })).not.toThrow();
  });
});
