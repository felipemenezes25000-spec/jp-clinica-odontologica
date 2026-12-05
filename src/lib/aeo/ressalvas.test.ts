import { describe, expect, it, vi } from "vitest";

import { executarPlano, type DepsExecutor } from "./executor";
import type { PerguntaAeo } from "./cobertura";
import { custoPorConsulta, planejar } from "./plano";
import { PLATAFORMAS, lerResposta, localizacaoDeclarada, perguntarPlataforma } from "./plataformas";
import type { IdPlataforma } from "./plataformas";
import type { LinhaConsulta } from "./registro";
import { ErroFatalCredencial } from "../monitor/http";

const perguntas: PerguntaAeo[] = ["a", "b", "c"].map((p) => ({
  estagio: "decisão",
  tipo: "descoberta",
  pergunta: `Dentista ${p}?`,
  localizada: false,
  cobertura: "LACUNA",
  paginaAlvo: null,
  observacao: "",
}));

const ok = (citacoes: { url: string; dominio?: string | null }[] = []) => ({
  texto: "A JP Clínica atende.",
  citacoes,
  modeloRetornado: "m",
  promptEnviado: "p",
  buscaAcionada: true,
  consultasDeBusca: [],
});

function rodar(plataformas: IdPlataforma[], over: Partial<DepsExecutor>) {
  const linhas: LinhaConsulta[] = [];
  const itens = planejar(perguntas, plataformas, { limite: null, tetoUsd: null }).itens;
  const promessa = executarPlano(itens, {
    runId: "r1",
    concorrencia: 1,
    tetoUsd: null,
    concorrentes: [],
    semChave: [],
    gravar: (l) => linhas.push(l),
    consultar: () => Promise.resolve(ok()),
    ...over,
  });
  return { linhas, promessa };
}

describe("teto por tentativa", () => {
  const c = custoPorConsulta(PLATAFORMAS.openai);

  it("3 tentativas consomem 3x a estimativa", async () => {
    const { promessa } = rodar(["openai"], {
      consultar: (_i, onTentativa) => {
        onTentativa(1);
        onTentativa(2);
        onTentativa(3);
        return Promise.resolve(ok());
      },
    });
    // 3 perguntas x 3 tentativas
    expect((await promessa).gastoEstimadoUsd).toBeCloseTo(9 * c, 6);
  });

  it("o executor para ao atingir o teto no meio das tentativas", async () => {
    const consultar = vi.fn<DepsExecutor["consultar"]>().mockImplementation((_i, onTentativa) => {
      onTentativa(1);
      onTentativa(2);
      onTentativa(3);
      return Promise.resolve(ok());
    });
    const { linhas, promessa } = rodar(["openai"], { consultar, tetoUsd: c * 2.5 });
    const r = await promessa;
    expect(r.paradaPor).toBe("teto_usd");
    expect(consultar).toHaveBeenCalledTimes(1);
    expect(r.gastoEstimadoUsd).toBeCloseTo(2 * c, 6);
    expect(r.gastoEstimadoUsd).toBeLessThanOrEqual(c * 2.5);
    expect(linhas[0]).toMatchObject({ status: "erro", erro: "teto_usd_atingido" });
  });
});

describe("plataforma abortada por 401/403", () => {
  it("conta as consultas restantes como puladas, por plataforma", async () => {
    const { promessa } = rodar(["openai", "gemini"], {
      consultar: (item) =>
        item.plataforma === "openai"
          ? Promise.reject(new ErroFatalCredencial(403))
          : Promise.resolve(ok()),
    });
    const r = await promessa;
    expect(r.abortadas).toEqual(["openai"]);
    expect(r.puladas).toEqual({ openai: 2 });
    expect(r.consultasFeitas).toBe(4); // 1 openai (falhou) + 3 gemini
  });

  it("sem aborto, puladas fica vazio", async () => {
    expect((await rodar(["openai"], {}).promessa).puladas).toEqual({});
  });
});

describe("domínio de citação não resolvido", () => {
  it("Gemini: título sem domínio e URL vertexaisearch = null; URL direta é deduzida", () => {
    const r = lerResposta(PLATAFORMAS.gemini, {
      candidates: [
        {
          content: { parts: [{ text: "x" }] },
          groundingMetadata: {
            groundingChunks: [
              { web: { uri: "https://vertexaisearch.cloud.google.com/r/1", title: "Notícia" } },
              { web: { uri: "https://vertexaisearch.cloud.google.com/r/2" } },
              { web: { uri: "https://www.exemplo.com.br/a", title: "Notícia" } },
              { web: { uri: "https://vertexaisearch.cloud.google.com/r/3", title: "Site.com.br" } },
            ],
          },
        },
      ],
    });
    expect(r.citacoes.map((x) => x.dominio)).toEqual([null, null, undefined, "site.com.br"]);
  });

  it("executor grava null na linha e conta por rodada, sem rede extra", async () => {
    const { linhas, promessa } = rodar(["gemini"], {
      consultar: () =>
        Promise.resolve(
          ok([
            { url: "https://vertexaisearch.cloud.google.com/r/1", dominio: null },
            { url: "https://www.exemplo.com.br/a" },
            { url: "https://vertexaisearch.cloud.google.com/r/2", dominio: "fonte.com" },
          ]),
        ),
    });
    const r = await promessa;
    expect(linhas[0]?.citacoes.map((x) => x.dominio)).toEqual([
      null,
      "exemplo.com.br",
      "fonte.com",
    ]);
    expect(r.citacoesSemDominio).toBe(3); // 1 por consulta x 3 consultas
  });
});

describe("localização declarada com parâmetro de API", () => {
  it("OpenAI e Perplexity: BR declarado mesmo sem localizar", () => {
    for (const id of ["openai", "perplexity"] as const) {
      expect(localizacaoDeclarada(PLATAFORMAS[id], false)).toEqual({
        pais: "BR",
        cidade: null,
        bairro: null,
        metodo: "parametro_api",
      });
      expect(localizacaoDeclarada(PLATAFORMAS[id], true)).toMatchObject({
        pais: "BR",
        cidade: "São Paulo",
        bairro: null,
        metodo: "parametro_api",
      });
    }
  });

  it("Gemini sem localizar não envia nada: null", () => {
    expect(localizacaoDeclarada(PLATAFORMAS.gemini, false)).toBeNull();
  });

  it("o executor grava o BR na linha de pergunta não localizada", async () => {
    const { linhas, promessa } = rodar(["openai"], {});
    await promessa;
    expect(linhas[0]?.localizacaoDeclarada).toMatchObject({ pais: "BR", cidade: null });
  });
});

describe("perguntarPlataforma: API paga", () => {
  const corpo = JSON.stringify({ choices: [{ message: { content: "oi" } }] });

  it("503 não repete (a chamada pode ter sido cobrada)", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockImplementation(() => Promise.resolve(new Response("x", { status: 503 })));
    await expect(
      perguntarPlataforma(PLATAFORMAS.perplexity, "k", "p", false, {
        fetchImpl,
        dormir: () => Promise.resolve(),
      }),
    ).rejects.toMatchObject({ status: 503 });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("429 repete e chama onTentativa a cada tentativa", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("x", { status: 429 }))
      .mockResolvedValueOnce(new Response(corpo, { status: 200 }));
    const vistas: number[] = [];
    const r = await perguntarPlataforma(PLATAFORMAS.perplexity, "k", "p", false, {
      fetchImpl,
      dormir: () => Promise.resolve(),
      onTentativa: (n) => vistas.push(n),
    });
    expect(r.texto).toBe("oi");
    expect(vistas).toEqual([1, 2]);
  });
});
