import { describe, expect, it } from "vitest";

import { janelaAnterior, janelaDosUltimosDias } from "../dominio/growth-funil";

import { adaptadorAds } from "./adaptadores/ads";
import { adaptadorCrc } from "./adaptadores/crc";
import {
  criarAdaptadorExterno,
  type DadosExternos,
  type DefinicaoExterna,
} from "./adaptadores/externo";
import { adaptadorGa4 } from "./adaptadores/ga4";
import { adaptadorGbp } from "./adaptadores/gbp";
import { adaptadorGsc } from "./adaptadores/gsc";
import {
  ErroDeFonte,
  executarAdaptador,
  RETENTATIVAS_MAXIMAS,
  type Adaptador,
  type ContextoDeLeitura,
} from "./contrato";
import { avaliarFrescor, FRESCOR_MAXIMO_EM_DIAS } from "./frescor";

const AGORA = new Date("2026-12-04T18:00:00.000Z");
const janela = janelaDosUltimosDias(30, AGORA);

function contexto(env: Record<string, string> = {}): ContextoDeLeitura {
  return {
    organizationId: "org-1",
    clinicIds: ["c1"],
    escopoCompleto: true,
    podeVerFinanceiro: true,
    periodo: { de: janela.de, ate: janela.ate, fuso: "America/Sao_Paulo" },
    janela,
    janelaAnterior: janelaAnterior(janela),
    agora: AGORA,
    ambiente: (nome) => env[nome],
  };
}

const semEspera = { esperar: () => Promise.resolve(), timeoutMs: 50 };

const DEFINICAO: DefinicaoExterna = {
  fonte: "gsc",
  versaoMetrica: "t-v1",
  responsavel: "Teste",
  proximoPasso: "Configurar.",
  variaveis: ["SEGREDO_UM", "SEGREDO_DOIS"],
};

const dadosOk: DadosExternos = { metricas: [{ id: "cliques", rotulo: "Cliques", valor: 10 }] };

/** Um adaptador de teste cuja leitura é a função dada. */
function fake(
  ler: Adaptador<DadosExternos>["ler"],
  extra: Partial<Adaptador<DadosExternos>> = {},
): Adaptador<DadosExternos> {
  return {
    fonte: "gsc",
    versaoMetrica: "t-v1",
    responsavel: "Teste",
    proximoPasso: "Tente depois.",
    frescorMaximoEmDias: 5,
    ler,
    ...extra,
  };
}

describe("fontes externas sem credencial", () => {
  it.each([
    ["gsc", adaptadorGsc()],
    ["ga4", adaptadorGa4()],
    ["gbp", adaptadorGbp()],
    ["ads", adaptadorAds()],
  ])("%s devolve sem_credenciais, com próximo passo e responsável", async (_nome, adaptador) => {
    const r = await executarAdaptador(adaptador, contexto(), semEspera);
    expect(r.estado).toBe("sem_credenciais");
    expect(r.dados).toBeNull();
    expect(r.proximoPasso).toMatch(/\S/u);
    expect(r.responsavel).toMatch(/\S/u);
    expect(r.periodo.fuso).toBe("America/Sao_Paulo");
    expect(r.coletadoEm).toBe(AGORA.toISOString());
  });

  it("o aviso nomeia as variáveis que faltam, e nunca o valor das que existem", async () => {
    const r = await executarAdaptador(
      criarAdaptadorExterno(DEFINICAO),
      contexto({ SEGREDO_UM: "valor-super-secreto" }),
      semEspera,
    );
    expect(r.estado).toBe("sem_credenciais");
    expect(r.aviso).toContain("SEGREDO_DOIS");
    expect(JSON.stringify(r)).not.toContain("valor-super-secreto");
  });

  it("com credenciais mas sem conector, é sem_dados (e não um zero inventado)", async () => {
    const r = await executarAdaptador(
      criarAdaptadorExterno(DEFINICAO),
      contexto({ SEGREDO_UM: "a", SEGREDO_DOIS: "b" }),
      semEspera,
    );
    expect(r.estado).toBe("sem_dados");
    expect(r.aviso).toMatch(/conector/u);
    expect(JSON.stringify(r)).not.toMatch(/"(a|b)"/u);
  });

  it("variável só de espaços conta como ausente", async () => {
    const r = await executarAdaptador(
      criarAdaptadorExterno(DEFINICAO),
      contexto({ SEGREDO_UM: "  ", SEGREDO_DOIS: "" }),
      semEspera,
    );
    expect(r.estado).toBe("sem_credenciais");
  });
});

describe("o contrato de execução", () => {
  it("conectado: devolve o dado, sem aviso nem próximo passo", async () => {
    const r = await executarAdaptador(
      fake(() => Promise.resolve({ tipo: "ok", dados: dadosOk, dadosAte: "2026-12-02T00:00:00Z" })),
      contexto(),
      semEspera,
    );
    expect(r.estado).toBe("conectado");
    expect(r.dados).toEqual(dadosOk);
    expect(r.proximoPasso).toBeNull();
  });

  it("timeout vira erro, nunca lança, e não trava", async () => {
    let tentativas = 0;
    const r = await executarAdaptador(
      fake(() => {
        tentativas += 1;
        return new Promise(() => undefined);
      }),
      contexto(),
      { ...semEspera, timeoutMs: 10 },
    );
    expect(r.estado).toBe("erro");
    expect(r.aviso).toMatch(/Sem resposta/u);
    expect(tentativas).toBe(RETENTATIVAS_MAXIMAS + 1);
  });

  it("erro 500 repete no máximo 2 vezes (3 tentativas) e vira erro", async () => {
    let tentativas = 0;
    const r = await executarAdaptador(
      fake(() => {
        tentativas += 1;
        return Promise.reject(new ErroDeFonte("HTTP 500"));
      }),
      contexto(),
      { ...semEspera, retentativas: 99 },
    );
    expect(tentativas).toBe(3);
    expect(r.estado).toBe("erro");
    expect(r.aviso).toBe("HTTP 500");
  });

  it("falha passageira: a segunda tentativa resolve", async () => {
    let tentativas = 0;
    const r = await executarAdaptador(
      fake(() => {
        tentativas += 1;
        return tentativas === 1
          ? Promise.reject(new ErroDeFonte("HTTP 503"))
          : Promise.resolve({ tipo: "ok", dados: dadosOk });
      }),
      contexto(),
      semEspera,
    );
    expect(r.estado).toBe("conectado");
    expect(tentativas).toBe(2);
  });

  it("falha não retentável não repete", async () => {
    let tentativas = 0;
    const r = await executarAdaptador(
      fake(() => {
        tentativas += 1;
        return Promise.reject(new ErroDeFonte("HTTP 403", false));
      }),
      contexto(),
      semEspera,
    );
    expect(tentativas).toBe(1);
    expect(r.estado).toBe("erro");
  });

  it("JSON inválido: a guarda recusa, vira erro e não repete", async () => {
    let tentativas = 0;
    const r = await executarAdaptador(
      criarAdaptadorExterno({
        ...DEFINICAO,
        variaveis: [],
        leitor: () => {
          tentativas += 1;
          return Promise.resolve({
            tipo: "ok",
            dados: { metricas: [{ id: 1, rotulo: null, valor: "x" }] } as unknown as DadosExternos,
          });
        },
      }),
      contexto(),
      semEspera,
    );
    expect(r.estado).toBe("erro");
    expect(r.aviso).toMatch(/formato inesperado/u);
    expect(tentativas).toBe(1);
    expect(r.dados).toBeNull();
  });

  it("o texto de erro de terceiros não vaza para o resultado", async () => {
    const r = await executarAdaptador(
      fake(() => Promise.reject(new Error("Authorization: Bearer abc123 falhou"))),
      contexto(),
      semEspera,
    );
    expect(r.estado).toBe("erro");
    expect(JSON.stringify(r)).not.toContain("abc123");
  });

  it("zero de verdade é conectado com zero; ausência é sem_dados", async () => {
    const zero = await executarAdaptador(
      fake(() =>
        Promise.resolve({
          tipo: "ok",
          dados: { metricas: [{ id: "cliques", rotulo: "Cliques", valor: 0 }] },
        }),
      ),
      contexto(),
      semEspera,
    );
    expect(zero.estado).toBe("conectado");
    expect(zero.dados?.metricas[0]?.valor).toBe(0);

    const ausente = await executarAdaptador(
      fake(() => Promise.resolve({ tipo: "sem_dados", aviso: "Nada ainda." })),
      contexto(),
      semEspera,
    );
    expect(ausente.estado).toBe("sem_dados");
    expect(ausente.dados).toBeNull();
    expect(ausente.aviso).toBe("Nada ainda.");
  });

  it("leitura parcial: devolve o dado e diz o que faltou", async () => {
    const r = await executarAdaptador(
      fake(() => Promise.resolve({ tipo: "ok", dados: dadosOk, parcial: "Só 1 de 3 páginas." })),
      contexto(),
      semEspera,
    );
    expect(r.estado).toBe("parcial");
    expect(r.dados).toEqual(dadosOk);
    expect(r.aviso).toBe("Só 1 de 3 páginas.");
  });

  it("desatualizado: dado mais velho que o prazo da fonte", async () => {
    const r = await executarAdaptador(
      fake(() =>
        Promise.resolve({ tipo: "ok", dados: dadosOk, dadosAte: "2026-11-01T00:00:00.000Z" }),
      ),
      contexto(),
      semEspera,
    );
    expect(r.estado).toBe("desatualizado");
    expect(r.dados).toEqual(dadosOk);
    expect(r.aviso).toMatch(/dias/u);
  });

  it("é idempotente: ler duas vezes dá o mesmo resultado", async () => {
    const a = fake(() =>
      Promise.resolve({ tipo: "ok", dados: dadosOk, dadosAte: "2026-12-03T00:00:00Z" }),
    );
    const um = await executarAdaptador(a, contexto(), semEspera);
    const dois = await executarAdaptador(a, contexto(), semEspera);
    expect(dois).toEqual(um);
  });

  it("leitor que lança de forma síncrona também não derruba", async () => {
    const r = await executarAdaptador(
      fake(() => {
        throw new TypeError("boom");
      }),
      contexto(),
      semEspera,
    );
    expect(r.estado).toBe("erro");
  });
});

describe("frescor por fonte", () => {
  it("CRC é leitura ao vivo; GSC e GA4 toleram 5 dias; AEO 35", () => {
    expect(FRESCOR_MAXIMO_EM_DIAS.crc).toBeNull();
    expect(FRESCOR_MAXIMO_EM_DIAS.gsc).toBe(5);
    expect(FRESCOR_MAXIMO_EM_DIAS.ga4).toBe(5);
    expect(FRESCOR_MAXIMO_EM_DIAS.aeo).toBe(35);
  });

  it("o limite é inclusivo: 35 dias ainda vale, 36 não", () => {
    const hoje = AGORA.getTime();
    const dia = 86_400_000;
    expect(avaliarFrescor(35, new Date(hoje - 35 * dia).toISOString(), AGORA).desatualizado).toBe(
      false,
    );
    expect(avaliarFrescor(35, new Date(hoje - 36 * dia).toISOString(), AGORA).desatualizado).toBe(
      true,
    );
  });

  it("sem prazo ou sem data, não há como dizer que está velho", () => {
    expect(avaliarFrescor(null, "2020-01-01T00:00:00Z", AGORA).desatualizado).toBe(false);
    expect(avaliarFrescor(5, null, AGORA).desatualizado).toBe(false);
    expect(avaliarFrescor(5, "lixo", AGORA).desatualizado).toBe(false);
  });
});

describe("adaptador do CRC", () => {
  const base = {
    janela,
    janelaAnterior: janelaAnterior(janela),
    escopoCompleto: true,
    contatos: 12,
    contatosAnterior: 10,
    contatosComPaciente: 6,
    agendamentos: 8,
    consultasRealizadas: 5,
    faltas: 1,
    porCampanha: [],
    eventosDeFunil: [],
    porClinica: null,
    contatosSemClinica: null,
    mesFechado: null,
  };

  it("lê pelo leitor injetado e devolve conectado", async () => {
    const r = await executarAdaptador(
      adaptadorCrc(() => Promise.resolve(base)),
      contexto(),
      semEspera,
    );
    expect(r.estado).toBe("conectado");
    expect(r.dados?.contatos).toBe(12);
  });

  it("escopo parcial é parcial, e diz o que ficou de fora", async () => {
    const r = await executarAdaptador(
      adaptadorCrc(() => Promise.resolve({ ...base, escopoCompleto: false })),
      contexto(),
      semEspera,
    );
    expect(r.estado).toBe("parcial");
    expect(r.aviso).toMatch(/campanhas/u);
  });

  it("nada no período é sem_dados, com a explicação", async () => {
    const r = await executarAdaptador(
      adaptadorCrc(() =>
        Promise.resolve({ ...base, contatos: 0, agendamentos: 0, consultasRealizadas: 0 }),
      ),
      contexto(),
      semEspera,
    );
    expect(r.estado).toBe("sem_dados");
    expect(r.aviso).toMatch(/sync/u);
  });

  it("o banco falhando vira erro do CRC, sem lançar", async () => {
    const r = await executarAdaptador(
      adaptadorCrc(() => Promise.reject(new Error("HEAD /crc_leads 500"))),
      contexto(),
      semEspera,
    );
    expect(r.estado).toBe("erro");
    expect(JSON.stringify(r)).not.toContain("crc_leads");
  });

  it("repassa o escopo e a permissão financeira ao leitor", async () => {
    let visto: { podeVerFinanceiro: boolean; escopoCompleto: boolean } | null = null;
    await executarAdaptador(
      adaptadorCrc((escopo) => {
        visto = {
          podeVerFinanceiro: escopo.podeVerFinanceiro,
          escopoCompleto: escopo.escopoCompleto,
        };
        return Promise.resolve(base);
      }),
      { ...contexto(), podeVerFinanceiro: false, escopoCompleto: false },
      semEspera,
    );
    expect(visto).toEqual({ podeVerFinanceiro: false, escopoCompleto: false });
  });
});
