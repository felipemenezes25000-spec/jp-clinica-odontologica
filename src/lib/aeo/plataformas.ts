/**
 * Clientes das APIs OFICIAIS com busca (OpenAI Responses + web_search,
 * Perplexity Sonar, Gemini + google_search). Nada de interface de consumo.
 * A chave entra por parâmetro (vem de variável de ambiente no script) e só
 * viaja no cabeçalho; nunca é gravada nem logada.
 *
 * Sem imports com "@/": o script carrega este arquivo pelo Node.
 *
 * Localização: onde a documentação oficial tem parâmetro estruturado
 * (OpenAI `user_location`, Perplexity `web_search_options.user_location`),
 * usamos o parâmetro; no Gemini, que não tem, vai no prompt. Só declaramos
 * localização em pergunta "localizada" (a de saúde geral não deve ser viesada
 * para a Freguesia do Ó).
 */
import { createHash } from "node:crypto";

import { buscarComRetry } from "../monitor/http.ts";
import type { OpcoesRetry } from "../monitor/http.ts";
import type { Citacao } from "./analisar.ts";
import type { LinhaConsulta } from "./registro.ts";

export type IdPlataforma = "openai" | "perplexity" | "gemini";
export const IDS_PLATAFORMAS: readonly IdPlataforma[] = ["openai", "perplexity", "gemini"];

export type MetodoLocalizacao = "parametro_api" | "prompt";

export type PlataformaConfig = {
  id: IdPlataforma;
  chaveEnv: string;
  /** Variável de ambiente que troca o modelo sem commit (nunca a chave). */
  modeloEnv: string;
  modelo: string;
  ferramentaBusca: string;
  metodoLocalizacao: MetodoLocalizacao;
  /**
   * ESTIMATIVA para dimensionar teto, não é fatura. `conferidoEm` é a data
   * (ISO) em que a tabela OFICIAL em `fonteUrl` foi lida; `lacunas` diz o que
   * a leitura NÃO confirmou (não esconda: o teto fica por conta da estimativa).
   */
  preco: {
    usdPorChamadaBusca: number;
    /** Buscas cobradas por consulta, em média (um prompt pode disparar várias). */
    chamadasBuscaMedias: number;
    usdPorMilTokensEntrada: number;
    usdPorMilTokensSaida: number;
    tokensEntradaMedios: number;
    tokensSaidaMedios: number;
    conferidoEm: string;
    fonteUrl: string;
    lacunas: string | null;
  };
  /** Limitador PROATIVO (além do backoff em 429). */
  limites: {
    intervaloMinimoMs: number;
    /** Requisições por dia (por processo/rodada somada ao que já consta no jsonl do dia). */
    maximoPorDia: number | null;
  };
};

/**
 * Modelos já desligados (ou com data de desligamento) segundo as páginas
 * oficiais de descontinuação, conferidas em 04/12/2026. Valor = data ISO do
 * desligamento. Usar um deles vira erro de uso: o provedor roteia para outro
 * modelo e o `modeloPedido` gravado mentiria.
 */
export const MODELOS_DESLIGADOS: Readonly<Record<string, string>> = {
  "gemini-2.5-flash": "2026-12-01",
  "gpt-4.1-mini": "2027-01-14",
  "gpt-4.1-mini-2025-04-14": "2027-01-14",
  "o4-mini": "2026-10-23",
  "gpt-4o-search-preview": "2026-07-23",
  "gpt-4o-mini-search-preview": "2026-07-23",
};

/** Data de desligamento se o modelo já foi desligado em `hoje`; senão null. */
export function modeloDesligado(modelo: string, hoje: Date = new Date()): string | null {
  const data = MODELOS_DESLIGADOS[modelo];
  if (data === undefined) return null;
  return hoje.getTime() >= Date.parse(`${data}T00:00:00Z`) ? data : null;
}

const MODELO_VALIDO = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,79}$/u;

export class ErroModelo extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroModelo";
  }
}

/**
 * Configuração efetiva: o modelo pode vir de AEO_MODELO_<PLATAFORMA> (só o
 * NOME do modelo; a chave segue só em <PLATAFORMA>_API_KEY). Mudar o modelo
 * muda a série histórica: o relatório separa por modelo.
 */
export function configEfetiva(
  id: IdPlataforma,
  env: Readonly<Record<string, string | undefined>> = {},
  hoje: Date = new Date(),
): PlataformaConfig {
  const base = PLATAFORMAS[id];
  const pedido = (env[base.modeloEnv] ?? "").trim();
  const modelo = pedido === "" ? base.modelo : pedido;
  if (!MODELO_VALIDO.test(modelo))
    throw new ErroModelo(`${base.modeloEnv}: nome de modelo inválido`);
  const desligado = modeloDesligado(modelo, hoje);
  if (desligado !== null)
    throw new ErroModelo(
      `modelo ${modelo} desligado em ${desligado}; escolha outro em ${base.modeloEnv}`,
    );
  return { ...base, modelo };
}

export function configsEfetivas(
  env: Readonly<Record<string, string | undefined>> = {},
  hoje: Date = new Date(),
): Record<IdPlataforma, PlataformaConfig> {
  return {
    openai: configEfetiva("openai", env, hoje),
    perplexity: configEfetiva("perplexity", env, hoje),
    gemini: configEfetiva("gemini", env, hoje),
  };
}

export const PLATAFORMAS: Readonly<Record<IdPlataforma, PlataformaConfig>> = {
  openai: {
    id: "openai",
    chaveEnv: "OPENAI_API_KEY",
    modeloEnv: "AEO_MODELO_OPENAI",
    // gpt-6.2-astra é o recomendado pela doc, mas sem preço lido; gpt-5.4-mini
    // tem preço oficial lido. O guia de web search (lido em 05/12/2026) NÃO cita
    // o gpt-5.4-mini: o suporte à ferramenta não está confirmado, e o piloto prova.
    modelo: "gpt-5.4-mini",
    ferramentaBusca: "openai:web_search",
    metodoLocalizacao: "parametro_api",
    preco: {
      // US$ 10 / 1.000 chamadas de web_search; tokens de busca cobrados à taxa do modelo.
      usdPorChamadaBusca: 0.01,
      chamadasBuscaMedias: 2,
      usdPorMilTokensEntrada: 0.00075,
      usdPorMilTokensSaida: 0.0045,
      tokensEntradaMedios: 8000,
      tokensSaidaMedios: 1500,
      conferidoEm: "2026-12-04",
      fonteUrl: "https://developers.openai.com/api/docs/pricing",
      lacunas:
        "gpt-5.4-mini: US$ 0,75/1M entrada e US$ 4,50/1M saída lidos na tabela; nº de buscas por consulta e tokens de raciocínio são premissas; suporte do gpt-5.4-mini à ferramenta web_search não citado no guia oficial (05/12/2026): o piloto prova.",
    },
    limites: { intervaloMinimoMs: 1000, maximoPorDia: null },
  },
  perplexity: {
    id: "perplexity",
    chaveEnv: "PERPLEXITY_API_KEY",
    modeloEnv: "AEO_MODELO_PERPLEXITY",
    modelo: "sonar",
    ferramentaBusca: "perplexity:sonar-nativo",
    metodoLocalizacao: "parametro_api",
    preco: {
      usdPorChamadaBusca: 0.012,
      chamadasBuscaMedias: 1,
      usdPorMilTokensEntrada: 0.001,
      usdPorMilTokensSaida: 0.001,
      tokensEntradaMedios: 300,
      tokensSaidaMedios: 900,
      conferidoEm: "2026-12-04",
      fonteUrl: "https://docs.perplexity.ai/docs/getting-started/pricing",
      lacunas:
        "A página de preços não lista o Sonar (só Agent API web_search US$ 2,50/1.000 e Search API US$ 5/1.000): os valores do Sonar são ESTIMATIVA sem fonte oficial lida. web_search_options.user_location também não consta nas páginas lidas.",
    },
    limites: { intervaloMinimoMs: 1000, maximoPorDia: null },
  },
  gemini: {
    id: "gemini",
    chaveEnv: "GEMINI_API_KEY",
    modeloEnv: "AEO_MODELO_GEMINI",
    modelo: "gemini-3.5-flash-lite",
    ferramentaBusca: "gemini:google_search",
    metodoLocalizacao: "prompt",
    preco: {
      // Gemini 3+: US$ 14 / 1.000 buscas (5.000/mês grátis, ignoradas aqui: estimativa conservadora).
      usdPorChamadaBusca: 0.014,
      chamadasBuscaMedias: 2,
      usdPorMilTokensEntrada: 0.0003,
      usdPorMilTokensSaida: 0.0025,
      tokensEntradaMedios: 1500,
      tokensSaidaMedios: 1000,
      conferidoEm: "2026-12-04",
      fonteUrl: "https://aistudio.google.com/docs/pricing",
      lacunas:
        "Preço de busca e de tokens lidos na tabela oficial. O formato groundingMetadata no generateContent NÃO está documentado nas páginas lidas (a doc atual descreve a Interactions API): só uma chamada real confirma o parser.",
    },
    limites: { intervaloMinimoMs: 1000, maximoPorDia: 1500 },
  },
};

export const LOCALIZACAO = {
  cidade: "São Paulo",
  regiao: "São Paulo",
  pais: "BR",
  /** Padrão quando a pergunta não traz `regiao` e não há --regiao. */
  bairro: "Freguesia do Ó",
};
const PREFIXO_IDIOMA = "Responda em português do Brasil. ";
const prefixoLocal = (regiao: string) =>
  `Responda como para uma pessoa em ${LOCALIZACAO.cidade}, região ${regiao}. `;

/**
 * Versão do texto que o monitor ACRESCENTA à pergunta (prefixos). Derivada do
 * conteúdo: mudar qualquer prefixo muda a versão, e o relatório não compara
 * séries de prompts diferentes.
 */
export const VERSAO_PROMPT = `p-${createHash("sha256")
  .update(PREFIXO_IDIOMA + prefixoLocal("{regiao}"))
  .digest("hex")
  .slice(0, 8)}`;

export function montarPrompt(
  p: PlataformaConfig,
  pergunta: string,
  localizada: boolean,
  regiao: string | null = null,
): string {
  const local =
    localizada && p.metodoLocalizacao === "prompt"
      ? prefixoLocal(regiao ?? LOCALIZACAO.bairro)
      : "";
  return PREFIXO_IDIOMA + local + pergunta;
}

/** Localização realmente declarada à plataforma, para o registro. */
export function localizacaoDeclarada(
  p: PlataformaConfig,
  localizada: boolean,
  regiao: string | null = null,
): LinhaConsulta["localizacaoDeclarada"] {
  if (!localizada) {
    // Com parâmetro de API, o país BR é enviado mesmo sem localizar (ver
    // montarRequisicao); o registro precisa dizer isso. Gemini só declara no prompt.
    return p.metodoLocalizacao === "parametro_api"
      ? { pais: LOCALIZACAO.pais, cidade: null, bairro: null, metodo: "parametro_api" }
      : null;
  }
  return {
    pais: LOCALIZACAO.pais,
    cidade: LOCALIZACAO.cidade,
    bairro: p.metodoLocalizacao === "prompt" ? (regiao ?? LOCALIZACAO.bairro) : null,
    metodo: p.metodoLocalizacao,
  };
}

export type RespostaBruta = {
  texto: string;
  citacoes: Citacao[];
  modeloRetornado: string | null;
  /**
   * A ferramenta de busca foi realmente acionada? OpenAI: item `web_search_call`;
   * Gemini: `webSearchQueries`; Perplexity: `search_results`/`citations`.
   * `false` = o modelo respondeu de memória: a citação (ou a falta dela) não
   * mede busca.
   */
  buscaAcionada: boolean;
  consultasDeBusca: string[];
};

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (typeof v === "object" && v !== null ? (v as Json) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string | undefined => (typeof v === "string" && v !== "" ? v : undefined);

export type Requisicao = { url: string; init: RequestInit };

export function montarRequisicao(
  p: PlataformaConfig,
  chave: string,
  prompt: string,
  localizada: boolean,
): Requisicao {
  if (p.id === "openai") {
    return {
      url: "https://api.openai.com/v1/responses",
      init: {
        method: "POST",
        headers: { authorization: `Bearer ${chave}`, "content-type": "application/json" },
        body: JSON.stringify({
          model: p.modelo,
          // Sem user_location a OpenAI assume EUA; país BR sempre, cidade só se localizada.
          tools: [
            {
              type: "web_search",
              user_location: localizada
                ? {
                    type: "approximate",
                    country: LOCALIZACAO.pais,
                    city: LOCALIZACAO.cidade,
                    region: LOCALIZACAO.regiao,
                    timezone: "America/Sao_Paulo",
                  }
                : { type: "approximate", country: LOCALIZACAO.pais },
            },
          ],
          input: prompt,
        }),
      },
    };
  }
  if (p.id === "perplexity") {
    return {
      url: "https://api.perplexity.ai/v1/sonar",
      init: {
        method: "POST",
        headers: { authorization: `Bearer ${chave}`, "content-type": "application/json" },
        body: JSON.stringify({
          model: p.modelo,
          messages: [{ role: "user", content: prompt }],
          web_search_options: {
            user_location: localizada
              ? { country: LOCALIZACAO.pais, region: LOCALIZACAO.regiao, city: LOCALIZACAO.cidade }
              : { country: LOCALIZACAO.pais },
          },
        }),
      },
    };
  }
  return {
    url: `https://generativelanguage.googleapis.com/v1beta/models/${p.modelo}:generateContent`,
    init: {
      method: "POST",
      headers: { "x-goog-api-key": chave, "content-type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        tools: [{ google_search: {} }],
      }),
    },
  };
}

/** Normaliza a resposta JSON de cada provedor. Pura: testável com JSON fixo. */
export function lerResposta(p: PlataformaConfig, json: unknown): RespostaBruta {
  const j = obj(json);
  if (p.id === "openai") {
    const msg = arr(j["output"])
      .map(obj)
      .find((o) => o["type"] === "message");
    const partes = arr(msg?.["content"]).map(obj);
    const citacoes: Citacao[] = [];
    for (const parte of partes) {
      for (const a of arr(parte["annotations"]).map(obj)) {
        const url = str(a["url"]);
        if (url !== undefined) {
          const titulo = str(a["title"]);
          citacoes.push(titulo === undefined ? { url } : { url, titulo });
        }
      }
    }
    const buscas = arr(j["output"])
      .map(obj)
      .filter((o) => o["type"] === "web_search_call");
    const consultasDeBusca: string[] = [];
    for (const b of buscas) {
      const acao = obj(b["action"]);
      const unica = str(acao["query"]);
      if (unica !== undefined) consultasDeBusca.push(unica);
      for (const q of arr(acao["queries"])) {
        const t = str(q);
        if (t !== undefined) consultasDeBusca.push(t);
      }
    }
    return {
      texto: partes.map((c) => str(c["text"]) ?? "").join("\n"),
      citacoes,
      modeloRetornado: str(j["model"]) ?? null,
      buscaAcionada: buscas.length > 0,
      consultasDeBusca,
    };
  }
  if (p.id === "perplexity") {
    const escolha = obj(arr(j["choices"])[0]);
    const texto = str(obj(escolha["message"])["content"]) ?? "";
    // `search_results` (com título) é o campo vigente; `citations` é o legado.
    const resultados = arr(j["search_results"]).map(obj);
    const citacoes: Citacao[] = [];
    for (const r of resultados) {
      const url = str(r["url"]);
      if (url === undefined) continue;
      const titulo = str(r["title"]);
      citacoes.push(titulo === undefined ? { url } : { url, titulo });
    }
    if (citacoes.length === 0) {
      for (const u of arr(j["citations"])) {
        const url = str(u);
        if (url !== undefined) citacoes.push({ url });
      }
    }
    return {
      texto,
      citacoes,
      modeloRetornado: str(j["model"]) ?? null,
      buscaAcionada: resultados.length > 0 || citacoes.length > 0,
      consultasDeBusca: [],
    };
  }
  const cand = obj(arr(j["candidates"])[0]);
  const texto = arr(obj(cand["content"])["parts"])
    .map((x) => str(obj(x)["text"]) ?? "")
    .join("\n");
  const citacoes: Citacao[] = [];
  for (const g of arr(obj(cand["groundingMetadata"])["groundingChunks"]).map(obj)) {
    const web = obj(g["web"]);
    const url = str(web["uri"]);
    if (url === undefined) continue;
    const titulo = str(web["title"]);
    // O uri do Gemini é um redirecionamento (vertexaisearch…); o título costuma
    // ser o domínio real da fonte, que é o que interessa medir. Sem título com
    // cara de domínio e com URL de redirecionamento, o domínio NÃO se resolve:
    // fica null (sem HEAD nem rede extra) e o resumo conta essas citações.
    const dominio =
      titulo !== undefined && /^[a-z0-9.-]+\.[a-z]{2,}$/iu.test(titulo) ? titulo : undefined;
    // Host exato ou subdomínio: `endsWith` puro aceitaria "malvertexaisearch.cloud.google.com".
    const host = hostDe(url);
    const ehRedirecionamento =
      host === null ||
      host === "vertexaisearch.cloud.google.com" ||
      host.endsWith(".vertexaisearch.cloud.google.com");
    citacoes.push({
      url,
      ...(titulo === undefined ? {} : { titulo }),
      ...(dominio !== undefined
        ? { dominio: dominio.toLowerCase() }
        : ehRedirecionamento
          ? { dominio: null }
          : {}),
    });
  }
  const consultasDeBusca = arr(obj(cand["groundingMetadata"])["webSearchQueries"])
    .map(str)
    .filter((q): q is string => q !== undefined);
  return {
    texto,
    citacoes,
    modeloRetornado: str(j["modelVersion"]) ?? null,
    buscaAcionada: consultasDeBusca.length > 0,
    consultasDeBusca,
  };
}

function hostDe(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * ATENÇÃO ao custo: o teto em US$ é por TENTATIVA. `onTentativa` (do executor)
 * reserva o custo a cada tentativa, e por ser API paga só o 429 é repetido
 * (`somente429`): timeout e 5xx não repetem, pois a chamada pode já ter sido cobrada.
 */
export async function perguntarPlataforma(
  p: PlataformaConfig,
  chave: string,
  pergunta: string,
  localizada: boolean,
  opcoes: OpcoesRetry = {},
  regiao: string | null = null,
): Promise<RespostaBruta & { promptEnviado: string }> {
  const prompt = montarPrompt(p, pergunta, localizada, regiao);
  const { url, init } = montarRequisicao(p, chave, prompt, localizada);
  const r = await buscarComRetry(url, init, { ...opcoes, somente429: true });
  return { ...lerResposta(p, await r.json()), promptEnviado: prompt };
}
