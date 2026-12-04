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
  modelo: string;
  ferramentaBusca: string;
  metodoLocalizacao: MetodoLocalizacao;
  /**
   * ESTIMATIVA para dimensionar teto, não é fatura. Conferir na tabela de
   * preços do provedor antes de confiar; `conferidoEm: null` = nunca conferido.
   */
  preco: {
    usdPorChamadaBusca: number;
    usdPorMilTokensEntrada: number;
    usdPorMilTokensSaida: number;
    tokensEntradaMedios: number;
    tokensSaidaMedios: number;
    conferidoEm: string | null;
  };
};

export const PLATAFORMAS: Readonly<Record<IdPlataforma, PlataformaConfig>> = {
  openai: {
    id: "openai",
    chaveEnv: "OPENAI_API_KEY",
    modelo: "gpt-4.1-mini",
    ferramentaBusca: "openai:web_search_preview",
    metodoLocalizacao: "parametro_api",
    preco: {
      usdPorChamadaBusca: 0.025,
      usdPorMilTokensEntrada: 0.0004,
      usdPorMilTokensSaida: 0.0016,
      tokensEntradaMedios: 6000,
      tokensSaidaMedios: 900,
      conferidoEm: null,
    },
  },
  perplexity: {
    id: "perplexity",
    chaveEnv: "PERPLEXITY_API_KEY",
    modelo: "sonar",
    ferramentaBusca: "perplexity:sonar-nativo",
    metodoLocalizacao: "parametro_api",
    preco: {
      usdPorChamadaBusca: 0.012,
      usdPorMilTokensEntrada: 0.001,
      usdPorMilTokensSaida: 0.001,
      tokensEntradaMedios: 300,
      tokensSaidaMedios: 900,
      conferidoEm: null,
    },
  },
  gemini: {
    id: "gemini",
    chaveEnv: "GEMINI_API_KEY",
    modelo: "gemini-2.5-flash",
    ferramentaBusca: "gemini:google_search",
    metodoLocalizacao: "prompt",
    preco: {
      usdPorChamadaBusca: 0.035,
      usdPorMilTokensEntrada: 0.0003,
      usdPorMilTokensSaida: 0.0025,
      tokensEntradaMedios: 1500,
      tokensSaidaMedios: 1000,
      conferidoEm: null,
    },
  },
};

export const LOCALIZACAO = {
  cidade: "São Paulo",
  regiao: "São Paulo",
  pais: "BR",
  bairro: "Freguesia do Ó",
};
const PREFIXO_IDIOMA = "Responda em português do Brasil. ";
const PREFIXO_LOCAL = `Responda como para uma pessoa em ${LOCALIZACAO.cidade}, bairro ${LOCALIZACAO.bairro}. `;

export function montarPrompt(p: PlataformaConfig, pergunta: string, localizada: boolean): string {
  const local = localizada && p.metodoLocalizacao === "prompt" ? PREFIXO_LOCAL : "";
  return PREFIXO_IDIOMA + local + pergunta;
}

/** Localização realmente declarada à plataforma, para o registro. */
export function localizacaoDeclarada(
  p: PlataformaConfig,
  localizada: boolean,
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
    bairro: p.metodoLocalizacao === "prompt" ? LOCALIZACAO.bairro : null,
    metodo: p.metodoLocalizacao,
  };
}

export type RespostaBruta = {
  texto: string;
  citacoes: Citacao[];
  modeloRetornado: string | null;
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
              type: "web_search_preview",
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
      url: "https://api.perplexity.ai/chat/completions",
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
    return {
      texto: partes.map((c) => str(c["text"]) ?? "").join("\n"),
      citacoes,
      modeloRetornado: str(j["model"]) ?? null,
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
    return { texto, citacoes, modeloRetornado: str(j["model"]) ?? null };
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
  return { texto, citacoes, modeloRetornado: str(j["modelVersion"]) ?? null };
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
): Promise<RespostaBruta & { promptEnviado: string }> {
  const prompt = montarPrompt(p, pergunta, localizada);
  const { url, init } = montarRequisicao(p, chave, prompt, localizada);
  const r = await buscarComRetry(url, init, { ...opcoes, somente429: true });
  return { ...lerResposta(p, await r.json()), promptEnviado: prompt };
}
