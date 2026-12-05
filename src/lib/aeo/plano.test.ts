import { describe, expect, it } from "vitest";

import { perguntaLocalizada, tipoDaPergunta } from "./classificar";
import type { PerguntaAeo } from "./cobertura";
import {
  CONCORRENCIA_MAXIMA,
  ErroDeUso,
  LIMITE_RIGIDO,
  custoPorConsulta,
  descreverSimulacao,
  parsearArgs,
  planejar,
} from "./plano";
import { PLATAFORMAS } from "./plataformas";

const perguntas: PerguntaAeo[] = Array.from({ length: 101 }, (_, i) => ({
  estagio: "descoberta",
  tipo: "descoberta",
  pergunta: `Pergunta ${String(i)}?`,
  localizada: false,
  cobertura: "LACUNA",
  paginaAlvo: null,
  observacao: "",
}));

const CHAVES = {
  OPENAI_API_KEY: "sk-teste",
  PERPLEXITY_API_KEY: "pplx-teste",
  GEMINI_API_KEY: "g-teste",
};

describe("argumentos", () => {
  it("sem --executar é simulação, mesmo com chaves no ambiente", () => {
    const a = parsearArgs([], CHAVES);
    expect(a.executar).toBe(false);
    expect(a.chavesPresentes).toEqual(["openai", "perplexity", "gemini"]);
  });

  it("expõe só quais chaves existem, nunca o valor", () => {
    const a = parsearArgs([], CHAVES);
    expect(JSON.stringify(a)).not.toContain("sk-teste");
    expect(parsearArgs([], {}).chavesPresentes).toEqual([]);
    expect(parsearArgs([], { OPENAI_API_KEY: "" }).chavesPresentes).toEqual([]);
  });

  it("--executar exige --limite e --teto-usd", () => {
    expect(() => parsearArgs(["--executar"], CHAVES)).toThrow(ErroDeUso);
    expect(() => parsearArgs(["--executar", "--limite", "5"], CHAVES)).toThrow(/teto-usd/u);
    expect(() => parsearArgs(["--executar", "--teto-usd", "1"], CHAVES)).toThrow(/limite/u);
    const ok = parsearArgs(["--executar", "--limite", "5", "--teto-usd", "1.5"], CHAVES);
    expect(ok).toMatchObject({ executar: true, limite: 5, tetoUsd: 1.5 });
  });

  it("limite acima do teto rígido exige --forcar", () => {
    const base = ["--executar", "--teto-usd", "9"];
    expect(() => parsearArgs([...base, "--limite", String(LIMITE_RIGIDO + 1)], CHAVES)).toThrow(
      /forcar/u,
    );
    expect(
      parsearArgs([...base, "--limite", String(LIMITE_RIGIDO + 1), "--forcar"], CHAVES).limite,
    ).toBe(LIMITE_RIGIDO + 1);
  });

  it("valida tipo, plataforma, concorrência, flag desconhecida e valor ausente", () => {
    expect(() => parsearArgs(["--tipo", "x"], {})).toThrow(/tipo/u);
    expect(() => parsearArgs(["--plataforma", "bing"], {})).toThrow(/plataforma/u);
    expect(() => parsearArgs(["--concorrencia", String(CONCORRENCIA_MAXIMA + 1)], {})).toThrow(
      /concorrencia/u,
    );
    expect(() => parsearArgs(["--zzz"], {})).toThrow(/desconhecida/u);
    expect(() => parsearArgs(["--limite"], {})).toThrow(/valor/u);
    expect(() => parsearArgs(["--limite", "-3"], {})).toThrow(/positivo/u);
    expect(() => parsearArgs(["--limite", "2.5"], {})).toThrow(/inteiro/u);
  });

  it("aceita --flag=valor e lista de plataformas", () => {
    const a = parsearArgs(["--plataforma=openai,gemini", "--tipo=marca", "--estagio=decisão"], {});
    expect(a.plataformas).toEqual(["openai", "gemini"]);
    expect(a.tipo).toBe("marca");
    expect(a.estagio).toBe("decisão");
  });
});

describe("plano e custo", () => {
  it("o teto de consultas corta a lista: 3 plataformas x 101 -> N", () => {
    const p = planejar(perguntas, ["openai", "perplexity", "gemini"], {
      limite: 10,
      tetoUsd: null,
    });
    expect(p.itens).toHaveLength(10);
    expect(p.totalSemCorte).toBe(303);
    expect(p.cortadoPor).toBe("limite");
  });

  it("ordem pergunta a pergunta: o corte mantém as plataformas comparáveis", () => {
    const p = planejar(perguntas, ["openai", "gemini"], { limite: 4, tetoUsd: null });
    expect(p.itens.map((i) => `${i.plataforma}:${i.pergunta.pergunta}`)).toEqual([
      "openai:Pergunta 0?",
      "gemini:Pergunta 0?",
      "openai:Pergunta 1?",
      "gemini:Pergunta 1?",
    ]);
  });

  it("o custo estimado é soma determinística", () => {
    const c = custoPorConsulta(PLATAFORMAS.openai);
    const p = planejar(perguntas, ["openai"], { limite: 7, tetoUsd: null });
    expect(p.custoEstimadoUsd).toBeCloseTo(7 * c, 6);
    expect(planejar(perguntas, ["openai"], { limite: 7, tetoUsd: null }).custoEstimadoUsd).toBe(
      p.custoEstimadoUsd,
    );
  });

  it("o teto em US$ corta antes de estourar", () => {
    const c = custoPorConsulta(PLATAFORMAS.openai);
    const p = planejar(perguntas, ["openai"], { limite: null, tetoUsd: c * 3.5 });
    expect(p.itens).toHaveLength(3);
    expect(p.cortadoPor).toBe("teto_usd");
    expect(p.custoEstimadoUsd).toBeLessThanOrEqual(c * 3.5);
  });

  it("a simulação lista plataformas sem chave como sem_credencial e não gasta nada", () => {
    const args = parsearArgs([], { OPENAI_API_KEY: "sk-teste" });
    const { linhas, planejado } = descreverSimulacao(args, perguntas);
    const texto = linhas.join("\n");
    expect(texto).toContain("SIMULAÇÃO");
    expect(texto).toContain("AUSENTE");
    expect(texto).toContain("sem_credencial");
    expect(texto).not.toContain("sk-teste");
    expect(planejado.itens.every((i) => i.plataforma === "openai")).toBe(true);
    expect(planejado.itens).toHaveLength(20);
  });

  it("todo preço traz a data da conferência e a fonte (estimativa, não fatura)", () => {
    for (const p of Object.values(PLATAFORMAS)) {
      expect(p.preco.conferidoEm).toMatch(/^\d{4}-\d{2}-\d{2}$/u);
      expect(p.preco.fonteUrl).toMatch(/^https:\/\//u);
    }
  });
});

describe("classificação", () => {
  it("marca x descoberta", () => {
    expect(tipoDaPergunta("JP Clínica Odontológica telefone")).toBe("marca");
    expect(tipoDaPergunta("Qual o horário da JP Clínica?")).toBe("marca");
    expect(tipoDaPergunta("Dra. Juliana Pelisser Barbosa dentista")).toBe("marca");
    expect(tipoDaPergunta("Dentista na Freguesia do Ó")).toBe("descoberta");
    expect(tipoDaPergunta("Gengiva sangrando é normal?")).toBe("descoberta");
  });

  it("localizada só quando o texto nomeia um lugar", () => {
    expect(perguntaLocalizada("Dentista na Freguesia do Ó")).toBe(true);
    expect(perguntaLocalizada("Dentista perto da Av. Edgar Facó")).toBe(true);
    expect(perguntaLocalizada("Gengiva sangrando é normal?")).toBe(false);
  });
});
