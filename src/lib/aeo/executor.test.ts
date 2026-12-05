import { describe, expect, it, vi } from "vitest";

import { executarPlano, type DepsExecutor } from "./executor";
import type { PerguntaAeo } from "./cobertura";
import { custoPorConsulta, planejar } from "./plano";
import { PLATAFORMAS } from "./plataformas";
import type { LinhaConsulta } from "./registro";
import { ErroFatalCredencial, ErroHttp } from "../monitor/http";

const perguntas: PerguntaAeo[] = ["a", "b", "c"].map((p) => ({
  estagio: "decisão",
  tipo: p === "c" ? "marca" : "descoberta",
  pergunta: `Dentista ${p}?`,
  localizada: p === "a",
  cobertura: "LACUNA",
  paginaAlvo: null,
  observacao: "",
}));

const resposta = (texto: string) => ({
  texto,
  citacoes: [{ url: "https://www.jpclinicaodontologica.com.br/" }],
  modeloRetornado: "modelo-x",
  promptEnviado: "prompt",
  buscaAcionada: true,
  consultasDeBusca: ["dentista"],
});

function rodar(over: Partial<DepsExecutor>, plataformas = ["openai"] as const) {
  const linhas: LinhaConsulta[] = [];
  const itens = planejar(perguntas, plataformas, { limite: null, tetoUsd: null }).itens;
  const deps: DepsExecutor = {
    runId: "r1",
    concorrencia: 1,
    tetoUsd: null,
    concorrentes: [],
    semChave: [],
    gravar: (l) => linhas.push(l),
    consultar: () => Promise.resolve(resposta("A JP Clínica atende.")),
    agora: () => new Date("2026-12-04T10:00:00Z"),
    ...over,
  };
  return { linhas, promessa: executarPlano(itens, deps) };
}

describe("executor", () => {
  it("grava uma linha por consulta, com o esquema v3 completo", async () => {
    const { linhas, promessa } = rodar({});
    const r = await promessa;
    expect(r.consultasFeitas).toBe(3);
    expect(linhas).toHaveLength(3);
    expect(linhas[0]).toMatchObject({
      esquema: 3,
      runId: "r1",
      plataforma: "openai",
      modeloPedido: PLATAFORMAS.openai.modelo,
      modeloRetornado: "modelo-x",
      ferramentaBusca: "openai:web_search",
      idioma: "pt-BR",
      canal: "api",
      pergunta: "Dentista a?",
      tipo: "descoberta",
      status: "ok",
      marcaMencionada: true,
      siteCitado: true,
      localizacaoDeclarada: {
        pais: "BR",
        cidade: "São Paulo",
        bairro: null,
        metodo: "parametro_api",
      },
    });
    // pergunta não localizada: o OpenAI recebe só country BR, e o registro diz isso
    expect(linhas[1]?.localizacaoDeclarada).toEqual({
      pais: "BR",
      cidade: null,
      bairro: null,
      metodo: "parametro_api",
    });
  });

  it("falha vira linha de erro (indisponível), sem segredo, e o laço segue", async () => {
    const consultar = vi
      .fn<DepsExecutor["consultar"]>()
      .mockRejectedValueOnce(new ErroHttp(503))
      .mockResolvedValue(resposta("ok"));
    const { linhas, promessa } = rodar({ consultar });
    await promessa;
    expect(linhas[0]).toMatchObject({ status: "erro", erro: "HTTP 503", resposta: null });
    expect(linhas[1]?.status).toBe("ok");
  });

  it("erro desconhecido não vaza a mensagem original", async () => {
    const { linhas, promessa } = rodar({
      consultar: () => Promise.reject(new Error("Bearer sk-teste vazou")),
    });
    await promessa;
    expect(JSON.stringify(linhas)).not.toContain("sk-teste");
    expect(linhas[0]?.erro).toBe("erro_desconhecido");
  });

  it("401 encerra a plataforma na primeira falha e segue para a próxima", async () => {
    const consultar = vi
      .fn<DepsExecutor["consultar"]>()
      .mockImplementation((item) =>
        item.plataforma === "openai"
          ? Promise.reject(new ErroFatalCredencial(401))
          : Promise.resolve(resposta("ok")),
      );
    const { linhas, promessa } = rodar({ consultar }, ["openai", "gemini"] as never);
    const r = await promessa;
    expect(r.abortadas).toEqual(["openai"]);
    expect(linhas.filter((l) => l.plataforma === "openai")).toHaveLength(1);
    expect(linhas.find((l) => l.plataforma === "openai")?.erro).toBe(
      "credencial_invalida (HTTP 401)",
    );
    expect(linhas.filter((l) => l.plataforma === "gemini")).toHaveLength(3);
  });

  it("plataforma sem chave gera uma linha sem_credencial, sem consultar", async () => {
    const consultar = vi.fn<DepsExecutor["consultar"]>();
    const { linhas, promessa } = rodar({ consultar, semChave: ["perplexity"] }, [] as never);
    await promessa;
    expect(consultar).not.toHaveBeenCalled();
    expect(linhas).toHaveLength(1);
    expect(linhas[0]).toMatchObject({
      status: "sem_credencial",
      plataforma: "perplexity",
      pergunta: null,
      resposta: null,
      erro: "sem PERPLEXITY_API_KEY no ambiente",
    });
  });

  it("resposta vazia é registrada como erro, fora do denominador", async () => {
    const { linhas, promessa } = rodar({ consultar: () => Promise.resolve(resposta("  ")) });
    await promessa;
    expect(linhas[0]).toMatchObject({ status: "erro", erro: "resposta_vazia" });
  });

  it("o teto em US$ interrompe a rodada, mesmo com concorrência 2", async () => {
    const c = custoPorConsulta(PLATAFORMAS.openai);
    const consultar = vi.fn<DepsExecutor["consultar"]>().mockResolvedValue(resposta("ok"));
    const { promessa } = rodar({ consultar, concorrencia: 2, tetoUsd: c * 1.5 });
    const r = await promessa;
    expect(r.paradaPor).toBe("teto_usd");
    expect(consultar).toHaveBeenCalledTimes(1);
    expect(r.gastoEstimadoUsd).toBeLessThanOrEqual(c * 1.5);
  });
});
