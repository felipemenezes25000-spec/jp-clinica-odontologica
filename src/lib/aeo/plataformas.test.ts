import { describe, expect, it, vi } from "vitest";

import {
  PLATAFORMAS,
  lerResposta,
  localizacaoDeclarada,
  montarPrompt,
  montarRequisicao,
  perguntarPlataforma,
} from "./plataformas";

describe("requisições", () => {
  it("OpenAI: user_location estruturada só quando localizada; país BR sempre", () => {
    const loc = JSON.parse(String(montarRequisicao(PLATAFORMAS.openai, "k", "p", true).init.body));
    expect(loc.tools[0].type).toBe("web_search_preview");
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
