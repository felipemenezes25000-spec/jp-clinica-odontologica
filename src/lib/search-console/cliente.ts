/**
 * Cliente SOMENTE LEITURA da API oficial do Search Console, autenticado por
 * conta de serviço. Sem dependência nova (JWT RS256 com node:crypto) e sem
 * imports com "@/": o script carrega este arquivo direto pelo Node.
 *
 * Segurança: a chave privada vem só de variável de ambiente e NUNCA entra em
 * mensagem de erro, log nem arquivo. Os erros daqui são genéricos de propósito
 * (o ErroHttp/ErroFatalCredencial de ../monitor/http.ts já não leva corpo,
 * cabeçalho nem URL com query).
 *
 * Escopo: webmasters.readonly. A conta de serviço precisa ser usuária da
 * propriedade (permissão restrita já basta).
 */
import { createSign } from "node:crypto";

import { buscarComRetry, type OpcoesRetry } from "../monitor/http.ts";
import type { LinhaApi } from "./agregar.ts";

export const ESCOPO = "https://www.googleapis.com/auth/webmasters.readonly";
export const URL_TOKEN = "https://oauth2.googleapis.com/token";
const BASE_API = "https://www.googleapis.com/webmasters/v3";
const BASE_INSPECAO = "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect";

export type Credenciais = { clientEmail: string; privateKey: string };

export class ErroCredenciaisMalformadas extends Error {
  constructor() {
    super("credenciais_malformadas");
    this.name = "ErroCredenciaisMalformadas";
  }
}

/**
 * Lê GSC_CREDENCIAIS_JSON (o JSON baixado da conta de serviço) ou o par
 * GSC_CLIENT_EMAIL + GSC_PRIVATE_KEY. Devolve null se NADA foi configurado;
 * lança ErroCredenciaisMalformadas (sem ecoar o conteúdo) se algo foi
 * configurado mas não serve.
 */
export function lerCredenciais(env: Record<string, string | undefined>): Credenciais | null {
  const json = env["GSC_CREDENCIAIS_JSON"]?.trim();
  const email = env["GSC_CLIENT_EMAIL"]?.trim();
  const chave = env["GSC_PRIVATE_KEY"];
  if (!json && !email && !chave?.trim()) return null;

  let clientEmail: unknown;
  let privateKey: unknown;
  if (json) {
    try {
      const o = JSON.parse(json) as Record<string, unknown>;
      clientEmail = o["client_email"];
      privateKey = o["private_key"];
    } catch {
      throw new ErroCredenciaisMalformadas();
    }
  } else {
    clientEmail = email;
    // Secrets de CI costumam guardar a quebra de linha como "\n" literal.
    privateKey = typeof chave === "string" ? chave.replace(/\\n/gu, "\n") : undefined;
  }
  if (
    typeof clientEmail !== "string" ||
    !clientEmail.includes("@") ||
    typeof privateKey !== "string" ||
    !privateKey.includes("PRIVATE KEY")
  ) {
    throw new ErroCredenciaisMalformadas();
  }
  return { clientEmail, privateKey };
}

const b64url = (b: Buffer | string): string => Buffer.from(b).toString("base64url");

/** JWT RS256 para o fluxo "jwt-bearer" da conta de serviço. */
export function assinarJwt(cred: Credenciais, agoraSeg: number): string {
  const cabecalho = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const corpo = b64url(
    JSON.stringify({
      iss: cred.clientEmail,
      scope: ESCOPO,
      aud: URL_TOKEN,
      iat: agoraSeg,
      exp: agoraSeg + 3600,
    }),
  );
  const assinador = createSign("RSA-SHA256");
  assinador.update(`${cabecalho}.${corpo}`);
  try {
    return `${cabecalho}.${corpo}.${b64url(assinador.sign(cred.privateKey))}`;
  } catch {
    // A mensagem do OpenSSL pode citar o formato da chave: não repassar.
    throw new ErroCredenciaisMalformadas();
  }
}

export type OpcoesCliente = OpcoesRetry & { agora?: () => number };

export class ClienteSearchConsole {
  private token: string | null = null;
  private readonly cred: Credenciais;
  private readonly opcoes: OpcoesCliente;

  constructor(cred: Credenciais, opcoes: OpcoesCliente = {}) {
    this.cred = cred;
    this.opcoes = opcoes;
  }

  private retry(): OpcoesRetry {
    const { agora: _agora, ...resto } = this.opcoes;
    return { tentativas: 3, baseMs: 2000, maxMs: 30_000, timeoutMs: 60_000, ...resto };
  }

  async autenticar(): Promise<void> {
    const agora = Math.floor((this.opcoes.agora?.() ?? Date.now()) / 1000);
    const corpo = new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: assinarJwt(this.cred, agora),
    });
    const r = await buscarComRetry(
      URL_TOKEN,
      {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: corpo.toString(),
      },
      this.retry(),
    );
    const json = (await r.json()) as { access_token?: unknown };
    if (typeof json.access_token !== "string") throw new ErroCredenciaisMalformadas();
    this.token = json.access_token;
  }

  private cabecalhos(): Record<string, string> {
    if (this.token === null) throw new Error("não autenticado");
    return { authorization: `Bearer ${this.token}`, "content-type": "application/json" };
  }

  /** searchanalytics.query: uma página de até 25.000 linhas. */
  async consultar(
    propriedade: string,
    pedido: {
      startDate: string;
      endDate: string;
      dimensions: string[];
      dataState: "final" | "all";
      rowLimit?: number;
      startRow?: number;
    },
  ): Promise<LinhaApi[]> {
    const r = await buscarComRetry(
      `${BASE_API}/sites/${encodeURIComponent(propriedade)}/searchAnalytics/query`,
      {
        method: "POST",
        headers: this.cabecalhos(),
        body: JSON.stringify({ type: "web", rowLimit: 25_000, startRow: 0, ...pedido }),
      },
      this.retry(),
    );
    const json = (await r.json()) as { rows?: LinhaApi[] };
    return json.rows ?? [];
  }

  async listarSitemaps(propriedade: string): Promise<SitemapApi[]> {
    const r = await buscarComRetry(
      `${BASE_API}/sites/${encodeURIComponent(propriedade)}/sitemaps`,
      { method: "GET", headers: this.cabecalhos() },
      this.retry(),
    );
    const json = (await r.json()) as { sitemap?: SitemapApi[] };
    return json.sitemap ?? [];
  }

  async inspecionar(propriedade: string, url: string): Promise<InspecaoApi> {
    const r = await buscarComRetry(
      BASE_INSPECAO,
      {
        method: "POST",
        headers: this.cabecalhos(),
        body: JSON.stringify({ inspectionUrl: url, siteUrl: propriedade, languageCode: "pt-BR" }),
      },
      this.retry(),
    );
    const json = (await r.json()) as { inspectionResult?: InspecaoApi };
    return json.inspectionResult ?? {};
  }
}

export type SitemapApi = {
  path?: string;
  lastSubmitted?: string;
  lastDownloaded?: string;
  isPending?: boolean;
  isSitemapsIndex?: boolean;
  errors?: string | number;
  warnings?: string | number;
  contents?: { type?: string; submitted?: string | number; indexed?: string | number }[];
};

export type InspecaoApi = {
  indexStatusResult?: {
    verdict?: string;
    coverageState?: string;
    googleCanonical?: string;
    userCanonical?: string;
    lastCrawlTime?: string;
    robotsTxtState?: string;
    indexingState?: string;
  };
};
