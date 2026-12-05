import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { janelaAnterior, janelaDosUltimosDias } from "../dominio/growth-funil";

import { adaptadorAeo, resumirAeo } from "./adaptadores/aeo";
import { adaptadorConcorrencia, resumirConcorrencia } from "./adaptadores/concorrencia";
import {
  adaptadorPerformance,
  lerLaboratorio,
  lerOrcamento,
  lerTextosDoBuildPerformance,
  ultimaMedicaoPorPagina,
} from "./adaptadores/performance";
import { executarAdaptador, type ContextoDeLeitura } from "./contrato";

const AGORA = new Date("2026-12-04T18:00:00.000Z");
const janela = janelaDosUltimosDias(30, AGORA);

const contexto = (agora = AGORA): ContextoDeLeitura => ({
  organizationId: "org-1",
  clinicIds: [],
  escopoCompleto: true,
  podeVerFinanceiro: false,
  periodo: { de: janela.de, ate: janela.ate, fuso: "America/Sao_Paulo" },
  janela,
  janelaAnterior: janelaAnterior(janela),
  agora,
  ambiente: () => undefined,
});

const semEspera = { esperar: () => Promise.resolve(), timeoutMs: 200 };

describe("performance: o JSON REAL do repositório", () => {
  const texto = readFileSync("docs/auditoria/performance-lab.json", "utf8");

  it("passa no esquema", () => {
    const r = lerLaboratorio(texto);
    expect(r.ok, r.ok ? "" : r.motivo).toBe(true);
  });

  it("é laboratório em todas as medições e o CrUX é nulo", () => {
    const bruto = JSON.parse(texto) as {
      tipoDeDado: string;
      crux: unknown;
      medicoes: { tipo: string; id: string }[];
    };
    expect(bruto.tipoDeDado).toBe("laboratorio");
    expect(bruto.crux).toBeNull();
    expect(bruto.medicoes.length).toBeGreaterThan(0);
    for (const m of bruto.medicoes) expect(m.tipo).toBe("laboratorio");
    expect(new Set(bruto.medicoes.map((m) => m.id)).size).toBe(bruto.medicoes.length);
  });

  it("traz os resultados já documentados em PERFORMANCE.md (home 97/100/98 em 05/12, LCP 1,7 s)", () => {
    const r = lerLaboratorio(texto);
    if (!r.ok) throw new Error(r.motivo);
    const home = ultimaMedicaoPorPagina(r.medicoes).find((m) => m.pagina === "/");
    expect(home?.desempenho).toEqual([97, 100, 98]);
    expect(home?.lcpSegundos).toBe(1.7);
    expect(home?.deploy).toBe("dpl_FmANjSNz9s1r6QUAPsgAtJKvHyEU");
    expect(home?.commit).toBe("c7fa186");
  });

  it("a medição antiga continua no histórico (nunca é editada)", () => {
    const r = lerLaboratorio(texto);
    if (!r.ok) throw new Error(r.motivo);
    const antiga = r.medicoes.find((m) => m.pagina === "/" && m.commit === "0536ec9");
    expect(antiga?.desempenho).toEqual([99, 99, 97]);
    expect(antiga?.deploy).toBe("dpl_GBxtfsKF3KZszSzcjbkPEdJZmn5S");
  });

  it("o carregador do build (import.meta.glob) entrega o mesmo arquivo", async () => {
    const t = await lerTextosDoBuildPerformance();
    expect(t.laboratorio).not.toBeNull();
    expect(JSON.parse(t.laboratorio ?? "null")).toEqual(JSON.parse(texto));
    expect(lerOrcamento(t.orcamento).length).toBeGreaterThan(0);
  });

  it("o adaptador real lê, rotula como laboratório e avisa que é retrato do build", async () => {
    const r = await executarAdaptador(adaptadorPerformance(), contexto(), semEspera);
    expect(r.estado).toBe("conectado");
    expect(r.dados?.crux).toBeNull();
    expect(r.aviso).toMatch(/Laboratório/u);
    expect(r.aviso).toMatch(/deploy/u);
  });

  it("passados 35 dias da última medição, vira desatualizado", async () => {
    const depois = new Date(AGORA.getTime() + 40 * 86_400_000);
    const r = await executarAdaptador(adaptadorPerformance(), contexto(depois), semEspera);
    expect(r.estado).toBe("desatualizado");
  });
});

describe("performance: esquema recusa o que não presta", () => {
  const valido = {
    esquema: 1,
    tipoDeDado: "laboratorio",
    crux: null,
    medicoes: [
      {
        id: "x",
        data: "2026-12-04T07:00:00-03:00",
        ambiente: "producao",
        pagina: "/",
        ferramenta: "PSI",
        deploy: null,
        commit: null,
        tipo: "laboratorio",
        execucoes: 1,
        desempenho: [90],
        lcpSegundos: 1,
        tbtMs: 0,
        cls: 0,
        fonteDoRegistro: "teste",
      },
    ],
  };
  const com = (mudanca: Record<string, unknown>) =>
    JSON.stringify({ ...valido, medicoes: [{ ...valido.medicoes[0], ...mudanca }] });

  it("aceita o mínimo válido", () => {
    expect(lerLaboratorio(JSON.stringify(valido)).ok).toBe(true);
  });

  it.each([
    ["JSON quebrado", "{nao-e-json"],
    ["esquema desconhecido", JSON.stringify({ ...valido, esquema: 2 })],
    ["CrUX preenchido sem dado de campo", JSON.stringify({ ...valido, crux: { lcp: 1 } })],
    ["tipo que não é laboratório", com({ tipo: "campo" })],
    ["nota acima de 100", com({ desempenho: [101] })],
    ["data inválida", com({ data: "ontem" })],
    ["página sem barra", com({ pagina: "home" })],
    ["LCP em texto", com({ lcpSegundos: "1,7" })],
  ])("recusa: %s", (_nome, json) => {
    expect(lerLaboratorio(json).ok).toBe(false);
  });

  it("arquivo inválido vira sem_dados com o motivo, e não derruba", async () => {
    const r = await executarAdaptador(
      adaptadorPerformance(() => Promise.resolve({ laboratorio: "{x", orcamento: null })),
      contexto(),
      semEspera,
    );
    expect(r.estado).toBe("sem_dados");
    expect(r.aviso).toMatch(/recusado/u);
  });

  it("sem o arquivo no build, é sem_dados", async () => {
    const r = await executarAdaptador(
      adaptadorPerformance(() => Promise.resolve({ laboratorio: null, orcamento: null })),
      contexto(),
      semEspera,
    );
    expect(r.estado).toBe("sem_dados");
  });
});

/* -------------------------------------------------------------------------- */

const linhaAeo = (o: Record<string, unknown>): string =>
  JSON.stringify({
    runId: "20261201T120000Z-abc123",
    data: "2026-12-01T12:00:00.000Z",
    plataforma: "perplexity",
    status: "ok",
    tipo: "descoberta",
    erro: null,
    resposta: "TEXTO-BRUTO-DA-IA que nunca pode aparecer",
    marcaMencionada: false,
    siteCitado: false,
    recomendada: false,
    homonimoDetectado: false,
    ...o,
  });

describe("AEO com texto sintético em memória", () => {
  it("sem arquivos: sem_dados", async () => {
    const r = await executarAdaptador(
      adaptadorAeo(() => Promise.resolve({})),
      contexto(),
      semEspera,
    );
    expect(r.estado).toBe("sem_dados");
    expect(r.dados).toBeNull();
  });

  it("calcula taxas pelo denominador válido e nunca expõe o texto da resposta", async () => {
    const jsonl = [
      linhaAeo({ marcaMencionada: true, siteCitado: true }),
      linhaAeo({}),
      linhaAeo({ status: "erro", resposta: null, erro: "http_500" }),
      linhaAeo({ resposta: "   " }),
    ].join("\n");
    const r = await executarAdaptador(
      adaptadorAeo(() => Promise.resolve({ "/docs/monitoramento/aeo/2026-12.jsonl": jsonl })),
      { ...contexto(), agora: new Date("2026-12-04T00:00:00Z") },
      semEspera,
    );
    expect(r.estado).toBe("conectado");
    const p = r.dados?.plataformas[0];
    expect(p?.consultasValidas).toBe(2);
    expect(p?.consultasIndisponiveis).toBe(2);
    expect(p?.taxaDeMencaoNaDescoberta).toBe(0.5);
    expect(p?.taxaDeSiteCitadoNaDescoberta).toBe(0.5);
    expect(JSON.stringify(r)).not.toContain("TEXTO-BRUTO");
    expect(r.aviso).toMatch(/novo deploy/u);
  });

  it("sem consulta válida a taxa é null, e não 0", () => {
    const resumo = resumirAeo({ a: linhaAeo({ status: "erro", resposta: null }) });
    expect(resumo?.dados.plataformas[0]?.taxaDeMencaoNaDescoberta).toBeNull();
  });

  it("mais velho que 35 dias: desatualizado", async () => {
    const r = await executarAdaptador(
      adaptadorAeo(() => Promise.resolve({ a: linhaAeo({}) })),
      { ...contexto(), agora: new Date("2027-02-01T00:00:00Z") },
      semEspera,
    );
    expect(r.estado).toBe("desatualizado");
  });

  it("linhas quebradas são ignoradas e contadas", () => {
    const resumo = resumirAeo({ a: `${linhaAeo({})}\nlixo\n{"x":1}` });
    expect(resumo?.dados.linhasIgnoradas).toBe(2);
  });

  it("só considera a rodada mais recente", () => {
    const nova = linhaAeo({
      runId: "nova",
      data: "2026-12-03T00:00:00.000Z",
      marcaMencionada: true,
    });
    const velha = linhaAeo({ runId: "velha", data: "2026-11-01T00:00:00.000Z" });
    const resumo = resumirAeo({ a: `${velha}\n${nova}` });
    expect(resumo?.dados.dataDaRodada).toBe("2026-12-03");
    expect(resumo?.dados.plataformas[0]?.taxaDeMencaoNaDescoberta).toBe(1);
  });
});

describe("concorrência com texto sintético em memória", () => {
  const snapshot = (o: Record<string, unknown> = {}): string =>
    JSON.stringify({
      esquema: 1,
      data: "2026-12-03T16:05:07.188Z",
      retratos: { A: { status: 200 }, B: { status: 403 }, C: { status: 200 } },
      mudancas: [{ nome: "A", campo: "titulo", de: "x", para: "y" }],
      cobertura: { lidos: 2, total: 3, texto: "2 de 3" },
      pendentesDeIdentificacao: ["D"],
      ...o,
    });

  it("sem arquivos: sem_dados", async () => {
    const r = await executarAdaptador(
      adaptadorConcorrencia(() => Promise.resolve({})),
      contexto(),
      semEspera,
    );
    expect(r.estado).toBe("sem_dados");
  });

  it("mostra a cobertura e vira parcial quando nem todos foram lidos", async () => {
    const r = await executarAdaptador(
      adaptadorConcorrencia(() => Promise.resolve({ a: snapshot() })),
      contexto(),
      semEspera,
    );
    expect(r.estado).toBe("parcial");
    expect(r.dados).toMatchObject({
      lidos: 2,
      total: 3,
      pendentesDeIdentificacao: 1,
      mudancasDetectadas: 1,
      respondemos: 2,
      naoResponderam: 1,
    });
    expect(r.aviso).toMatch(/2 de 3/u);
  });

  it("não estima tráfego: o resultado não tem nenhum campo de tráfego", async () => {
    const r = await executarAdaptador(
      adaptadorConcorrencia(() => Promise.resolve({ a: snapshot() })),
      contexto(),
      semEspera,
    );
    expect(JSON.stringify(r)).not.toMatch(/tr[aá]fego estimado|visitas/iu);
  });

  it("escolhe o snapshot mais recente e ignora arquivo ilegível", () => {
    const novo = snapshot({ data: "2026-12-03T00:00:00.000Z" });
    const velho = snapshot({ data: "2026-10-01T00:00:00.000Z", mudancas: [] });
    const r = resumirConcorrencia({ a: velho, b: novo, c: "{lixo" });
    expect(r?.mudancasDetectadas).toBe(1);
    expect(resumirConcorrencia({ c: "{lixo" })).toBeNull();
  });
});
