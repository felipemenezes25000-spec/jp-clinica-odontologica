import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  ErroAmostra,
  ESQUEMA_MANUAL_VERSAO,
  anexarLinha,
  gravarResumo,
  lerAmostrasManuais,
  lerLinhas,
  lerLinhasDaPasta,
  linhasDoRunId,
  paresFeitos,
  proximaRetomada,
  validarAmostraManual,
  type LinhaConsulta,
} from "./registro";
import { resumir } from "./metricas";

const pastas: string[] = [];
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), "aeo-reg-"));
  pastas.push(d);
  return d;
};
afterEach(() => {
  for (const p of pastas.splice(0)) rmSync(p, { recursive: true, force: true });
});

const base: LinhaConsulta = {
  esquema: 3,
  runId: "r1",
  data: "2026-12-04T10:00:00.000Z",
  plataforma: "openai",
  modeloPedido: "m",
  modeloRetornado: "m",
  ferramentaBusca: "f",
  idioma: "pt-BR",
  localizacaoDeclarada: null,
  canal: "api",
  pergunta: "p1",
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

describe("leitura por esquema e por runId", () => {
  it("aceita v2 e v3 e ignora esquemas desconhecidos", () => {
    const texto = [l({ esquema: 2 }), l({ esquema: 3 }), { ...l({}), esquema: 99 }]
      .map((x) => JSON.stringify(x))
      .join("\n");
    expect(lerLinhas(texto).map((x) => x.esquema)).toEqual([2, 3]);
  });

  it("lerLinhasDaPasta lê só AAAA-MM.jsonl, em ordem; pasta inexistente = vazio", () => {
    const d = tmp();
    anexarLinha(join(d, "2026-12.jsonl"), l({ runId: "b" }));
    anexarLinha(join(d, "2026-11.jsonl"), l({ runId: "a", esquema: 2 }));
    writeFileSync(join(d, "resumo-x.json"), "{}");
    expect(lerLinhasDaPasta(d).map((x) => x.runId)).toEqual(["a", "b"]);
    expect(lerLinhasDaPasta(join(d, "nao-existe"))).toEqual([]);
  });

  it("linhasDoRunId e paresFeitos: ok e erro contam; erro de teto refaz; sem_credencial não conta", () => {
    const linhas = [
      l({ pergunta: "p1" }),
      l({ pergunta: "p2", status: "erro", erro: "HTTP 503", resposta: null }),
      l({ pergunta: "p3", status: "erro", erro: "teto_usd_atingido", resposta: null }),
      l({ pergunta: null, status: "sem_credencial", resposta: null }),
      l({ pergunta: "p1", runId: "outro" }),
    ];
    expect(linhasDoRunId(linhas, "r1")).toHaveLength(4);
    expect([...paresFeitos(linhas, "r1")].sort()).toEqual(["openai|p1", "openai|p2"]);
  });
});

describe("resumo imutável e retomada", () => {
  it("retomada grava resumo-<runId>-retomada-N.json, sem sobrescrever o original", () => {
    const d = tmp();
    expect(proximaRetomada(d, "r1")).toBe(1);
    gravarResumo(d, "r1", { a: 1 });
    expect(() => gravarResumo(d, "r1", { a: 2 })).toThrow(/EEXIST/u);
    expect(proximaRetomada(d, "r1")).toBe(1);
    gravarResumo(d, "r1", { a: 3 }, 1);
    expect(proximaRetomada(d, "r1")).toBe(2);
    expect(readdirSync(d).sort()).toEqual(["resumo-r1-retomada-1.json", "resumo-r1.json"]);
  });
});

describe("canal manual fica fora das métricas de API", () => {
  const amostra = {
    esquema: ESQUEMA_MANUAL_VERSAO,
    canal: "manual",
    observador: "Fulana",
    data: "2026-12-05",
    local: "Freguesia do Ó, rede móvel",
    logado: false,
    plataforma: "copilot-bing",
    pergunta: "dentista na Freguesia do Ó",
    resumo: "Lista de 5 clínicas; JP não apareceu.",
    urlsCitadas: ["https://exemplo.com/"],
    jpMencionada: false,
    siteOficialCitado: false,
  };

  it("valida campo a campo e recusa canal diferente de manual", () => {
    expect(validarAmostraManual(amostra).plataforma).toBe("copilot-bing");
    expect(() => validarAmostraManual({ ...amostra, canal: "api" })).toThrow(ErroAmostra);
    expect(() => validarAmostraManual({ ...amostra, data: "05/12/2026" })).toThrow(/data/u);
    expect(() => validarAmostraManual({ ...amostra, logado: "não" })).toThrow(/logado/u);
    expect(() => validarAmostraManual({ ...amostra, urlsCitadas: "x" })).toThrow(/urlsCitadas/u);
  });

  it("amostras em manual/ nunca entram em lerLinhasDaPasta nem em resumir()", () => {
    const d = tmp();
    mkdirSync(join(d, "manual"));
    writeFileSync(join(d, "manual", "2026-12-05-bing.json"), JSON.stringify(amostra));
    writeFileSync(join(d, "manual", "modelo-amostra.json"), "{ nao e json valido");
    anexarLinha(join(d, "2026-12.jsonl"), l({ marcaMencionada: true }));
    expect(lerAmostrasManuais(join(d, "manual"))).toHaveLength(1);
    const linhas = lerLinhasDaPasta(d);
    expect(linhas).toHaveLength(1);
    expect(resumir(linhas).porPlataforma["copilot-bing"]).toBeUndefined();
  });
});
