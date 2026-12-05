import { describe, expect, it, vi } from "vitest";

import {
  ErroModelo,
  MODELOS_DESLIGADOS,
  PLATAFORMAS,
  VERSAO_PROMPT,
  configEfetiva,
  modeloDesligado,
  lerResposta,
  localizacaoDeclarada,
  montarPrompt,
  montarRequisicao,
  perguntarPlataforma,
} from "./plataformas";

describe("requisições", () => {
  it("OpenAI: user_location estruturada só quando localizada; país BR sempre", () => {
    const loc = JSON.parse(String(montarRequisicao(PLATAFORMAS.openai, "k", "p", true).init.body));
    expect(loc.tools[0].type).toBe("web_search");
    expect(loc.tools[0].user_location).toMatchObject({
      type: "approximate",
      country: "BR",
      city: "São Paulo",
    });
    const sem = JSON.parse(String(montarRequisicao(PLATAFORMAS.openai, "k", "p", false).init.body));
    expect(sem.tools[0].user_location).toEqual({ type: "approximate", country: "BR" });
  });

  it("Perplexity: web_search_options.user_location", () => {
    const b = JSON.parse(
      String(montarRequisicao(PLATAFORMAS.perplexity, "k", "p", true).init.body),
    );
    expect(b.web_search_options.user_location).toMatchObject({ country: "BR", city: "São Paulo" });
  });

  it("Gemini: sem parâmetro de local; vai no prompt e o registro diz 'prompt'", () => {
    expect(montarPrompt(PLATAFORMAS.gemini, "Dentista?", true)).toContain("Freguesia do Ó");
    expect(montarPrompt(PLATAFORMAS.gemini, "Dentista?", false)).not.toContain("Freguesia");
    expect(montarPrompt(PLATAFORMAS.openai, "Dentista?", true)).not.toContain("Freguesia");
    expect(localizacaoDeclarada(PLATAFORMAS.gemini, true)).toMatchObject({
      metodo: "prompt",
      bairro: "Freguesia do Ó",
    });
    expect(localizacaoDeclarada(PLATAFORMAS.gemini, false)).toBeNull();
  });

  it("a chave só vai em cabeçalho, nunca no corpo nem na URL", () => {
    for (const p of Object.values(PLATAFORMAS)) {
      const r = montarRequisicao(p, "SEGREDO", "p", true);
      expect(r.url).not.toContain("SEGREDO");
      expect(String(r.init.body)).not.toContain("SEGREDO");
      expect(JSON.stringify(r.init.headers)).toContain("SEGREDO");
    }
  });
});

describe("leitura de respostas", () => {
  it("OpenAI: texto, modelo retornado e url_citation", () => {
    const r = lerResposta(PLATAFORMAS.openai, {
      model: "gpt-4.1-mini-2025",
      output: [
        { type: "web_search_call" },
        {
          type: "message",
          content: [
            {
              text: "Resposta",
              annotations: [{ type: "url_citation", url: "https://a.test/x", title: "A" }],
            },
          ],
        },
      ],
    });
    expect(r).toEqual({
      texto: "Resposta",
      citacoes: [{ url: "https://a.test/x", titulo: "A" }],
      modeloRetornado: "gpt-4.1-mini-2025",
      buscaAcionada: true,
      consultasDeBusca: [],
    });
  });

  it("Perplexity: prefere search_results; cai para citations", () => {
    const novo = lerResposta(PLATAFORMAS.perplexity, {
      model: "sonar",
      choices: [{ message: { content: "txt" } }],
      search_results: [{ title: "T", url: "https://b.test/" }],
      citations: ["https://velho.test/"],
    });
    expect(novo.citacoes).toEqual([{ url: "https://b.test/", titulo: "T" }]);
    const legado = lerResposta(PLATAFORMAS.perplexity, {
      choices: [{ message: { content: "txt" } }],
      citations: ["https://velho.test/"],
    });
    expect(legado.citacoes).toEqual([{ url: "https://velho.test/" }]);
    expect(legado.modeloRetornado).toBeNull();
  });

  it("Gemini: usa o título como domínio da fonte quando parece domínio", () => {
    const r = lerResposta(PLATAFORMAS.gemini, {
      modelVersion: "gemini-2.5-flash",
      candidates: [
        {
          content: { parts: [{ text: "Olá" }] },
          groundingMetadata: {
            groundingChunks: [
              {
                web: {
                  uri: "https://vertexaisearch.cloud.google.com/r/1",
                  title: "JPClinicaOdontologica.com.br",
                },
              },
              {
                web: {
                  uri: "https://vertexaisearch.cloud.google.com/r/2",
                  title: "Uma notícia qualquer",
                },
              },
            ],
          },
        },
      ],
    });
    expect(r.citacoes[0]?.dominio).toBe("jpclinicaodontologica.com.br");
    // título sem cara de domínio + URL de redirecionamento: não resolvido
    expect(r.citacoes[1]?.dominio).toBeNull();
    expect(r.modeloRetornado).toBe("gemini-2.5-flash");
    expect(r.buscaAcionada).toBe(false); // sem webSearchQueries
  });

  it("JSON inesperado vira resposta vazia, sem lançar", () => {
    for (const p of Object.values(PLATAFORMAS)) {
      expect(lerResposta(p, null).texto).toBe("");
      expect(lerResposta(p, { x: 1 }).citacoes).toEqual([]);
    }
  });
});

describe("perguntarPlataforma", () => {
  it("usa o fetch injetado e devolve o prompt enviado", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: "oi" } }] }), {
        status: 200,
      }),
    );
    const r = await perguntarPlataforma(PLATAFORMAS.perplexity, "k", "Dentista?", false, {
      fetchImpl,
    });
    expect(r.texto).toBe("oi");
    expect(r.promptEnviado).toContain("Dentista?");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});

describe("contratos dos provedores (conferidos em 04/12/2026)", () => {
  it("Perplexity usa /v1/sonar; OpenAI usa /v1/responses", () => {
    expect(montarRequisicao(PLATAFORMAS.perplexity, "k", "p", false).url).toBe(
      "https://api.perplexity.ai/v1/sonar",
    );
    expect(montarRequisicao(PLATAFORMAS.openai, "k", "p", false).url).toBe(
      "https://api.openai.com/v1/responses",
    );
  });

  it("OpenAI: busca acionada = existe web_search_call; guarda a consulta de busca", () => {
    const com = lerResposta(PLATAFORMAS.openai, {
      output: [
        { type: "web_search_call", action: { type: "search", query: "dentista freguesia do ó" } },
        { type: "message", content: [{ text: "x", annotations: [] }] },
      ],
    });
    expect(com.buscaAcionada).toBe(true);
    expect(com.consultasDeBusca).toEqual(["dentista freguesia do ó"]);
    const sem = lerResposta(PLATAFORMAS.openai, {
      output: [{ type: "message", content: [{ text: "de memória", annotations: [] }] }],
    });
    expect(sem.buscaAcionada).toBe(false);
  });

  it("Gemini: busca acionada = webSearchQueries; sem eles, não", () => {
    const base = (gm: object) => ({
      candidates: [{ content: { parts: [{ text: "oi" }] }, groundingMetadata: gm }],
    });
    const com = lerResposta(
      PLATAFORMAS.gemini,
      base({ webSearchQueries: ["dentista sp"], groundingChunks: [] }),
    );
    expect(com.buscaAcionada).toBe(true);
    expect(com.consultasDeBusca).toEqual(["dentista sp"]);
    expect(lerResposta(PLATAFORMAS.gemini, base({})).buscaAcionada).toBe(false);
  });

  it("Perplexity: busca acionada = há search_results ou citations", () => {
    const com = lerResposta(PLATAFORMAS.perplexity, {
      choices: [{ message: { content: "t" } }],
      search_results: [{ url: "https://a.test/" }],
    });
    expect(com.buscaAcionada).toBe(true);
    expect(
      lerResposta(PLATAFORMAS.perplexity, { choices: [{ message: { content: "t" } }] })
        .buscaAcionada,
    ).toBe(false);
  });
});

describe("modelos e preços", () => {
  it("todo preço tem conferidoEm ISO e link oficial; o modelo padrão não está desligado", () => {
    for (const p of Object.values(PLATAFORMAS)) {
      expect(p.preco.conferidoEm).toMatch(/^\d{4}-\d{2}-\d{2}$/u);
      expect(Number.isNaN(Date.parse(p.preco.conferidoEm))).toBe(false);
      expect(p.preco.fonteUrl).toMatch(/^https:\/\//u);
      expect(modeloDesligado(p.modelo, new Date("2026-12-04T00:00:00Z"))).toBeNull();
    }
  });

  it("bloqueia modelo da lista de desligados (a partir da data)", () => {
    expect(modeloDesligado("gemini-2.5-flash", new Date("2026-12-04T00:00:00Z"))).toBe(
      "2026-12-01",
    );
    expect(modeloDesligado("gpt-4.1-mini", new Date("2026-12-04T00:00:00Z"))).toBeNull();
    expect(modeloDesligado("gpt-4.1-mini", new Date("2027-01-15T00:00:00Z"))).toBe("2027-01-14");
    expect(() =>
      configEfetiva("gemini", { AEO_MODELO_GEMINI: "gemini-2.5-flash" }, new Date("2026-12-04")),
    ).toThrow(ErroModelo);
    expect(Object.keys(MODELOS_DESLIGADOS)).toContain("o4-mini");
  });

  it("o modelo vem do ambiente sem commit; nome inválido é recusado; a chave não entra", () => {
    const c = configEfetiva("openai", { AEO_MODELO_OPENAI: "gpt-6.2-astra" });
    expect(c.modelo).toBe("gpt-6.2-astra");
    expect(configEfetiva("openai", {}).modelo).toBe(PLATAFORMAS.openai.modelo);
    expect(() => configEfetiva("openai", { AEO_MODELO_OPENAI: "x; rm -rf" })).toThrow(ErroModelo);
    expect(PLATAFORMAS.openai.modeloEnv).not.toContain("KEY");
  });

  it("a região declarada troca o bairro do prompt (Gemini) e o registro; versão do prompt é estável", () => {
    expect(montarPrompt(PLATAFORMAS.gemini, "Dentista?", true, "Vila Bruna")).toContain(
      "Vila Bruna",
    );
    expect(localizacaoDeclarada(PLATAFORMAS.gemini, true, "Vila Bruna")?.bairro).toBe("Vila Bruna");
    expect(VERSAO_PROMPT).toMatch(/^p-[0-9a-f]{8}$/u);
  });
});
