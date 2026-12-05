/**
 * HTTP com timeout, retry e aborto por credencial, sem rede própria: o `fetch`
 * entra por parâmetro para o teste simular 429/503/401 sem sair da máquina.
 *
 * Sem imports com "@/": os scripts de monitoramento carregam este arquivo
 * direto pelo Node (type stripping).
 *
 * Regras (por que cada uma existe):
 * - 429/500/502/503/504 e erro de rede são TRANSITÓRIOS: tenta de novo com
 *   backoff exponencial e jitter, respeitando Retry-After.
 * - 401/403 de API paga são FATAIS para a plataforma: repetir só queima cota e
 *   pode travar a conta. Lança ErroFatalCredencial e o chamador para a
 *   plataforma inteira.
 * - Qualquer outro 4xx (400/404/422…) é definitivo, sem retry.
 * - API PAGA (POST que cobra por chamada): `somente429` repete apenas o 429
 *   (a cobrança não ocorreu) e NUNCA timeout/5xx/rede, porque a chamada pode
 *   ter sido processada e cobrada. `onTentativa` roda antes de CADA tentativa
 *   (a 1ª inclusive) para o chamador reservar o custo e abortar no teto.
 * - A mensagem do erro NUNCA leva cabeçalho, corpo, URL com query nem chave:
 *   erro vai para o jsonl versionado.
 */
export const STATUS_TRANSITORIOS: readonly number[] = [429, 500, 502, 503, 504];

export class ErroHttp extends Error {
  status: number;
  constructor(status: number) {
    super(`HTTP ${String(status)}`);
    this.name = "ErroHttp";
    this.status = status;
  }
}

export class ErroFatalCredencial extends Error {
  status: number;
  constructor(status: number) {
    super(`credencial_invalida (HTTP ${String(status)})`);
    this.name = "ErroFatalCredencial";
    this.status = status;
  }
}

export class ErroTimeout extends Error {
  constructor(ms: number) {
    super(`timeout após ${String(ms)} ms`);
    this.name = "ErroTimeout";
  }
}

export class ErroRede extends Error {
  constructor(codigo: string) {
    super(`falha de rede (${codigo})`);
    this.name = "ErroRede";
  }
}

/** Lançado pelo chamador em `onTentativa` quando a próxima tentativa estouraria o teto. */
export class ErroTetoUsd extends Error {
  constructor() {
    super("teto_usd_atingido");
    this.name = "ErroTetoUsd";
  }
}

export type OpcoesRetry = {
  /** Total de tentativas (1 = sem retry). */
  tentativas?: number;
  baseMs?: number;
  maxMs?: number;
  timeoutMs?: number;
  /** Injetáveis para o teste. */
  fetchImpl?: typeof fetch;
  dormir?: (ms: number) => Promise<void>;
  /** Devolve [0,1); usado no jitter. */
  aleatorio?: () => number;
  /** Status que contam como fatal de credencial. */
  statusFatais?: readonly number[];
  /** Status 4xx que o chamador quer receber como Response (ex.: 403 do robots). */
  aceitarStatus?: readonly number[];
  /**
   * Chamado ANTES de cada tentativa (n = 1, 2, 3…). Se lançar, a requisição
   * não é feita e o erro sobe como está (use ErroTetoUsd para estourar o teto).
   */
  onTentativa?: (numero: number) => void;
  /** API paga: só o 429 é repetido; timeout, 5xx e erro de rede encerram. */
  somente429?: boolean;
};

const dormirReal = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Retry-After em segundos ou data HTTP; null se ausente/ilegível. */
export function lerRetryAfter(valor: string | null, agora: number = Date.now()): number | null {
  if (valor === null || valor.trim() === "") return null;
  const seg = Number(valor);
  if (Number.isFinite(seg)) return Math.max(0, seg * 1000);
  const quando = Date.parse(valor);
  return Number.isNaN(quando) ? null : Math.max(0, quando - agora);
}

export function esperaDoBackoff(
  tentativa: number,
  baseMs: number,
  maxMs: number,
  aleatorio: () => number,
): number {
  const exp = Math.min(maxMs, baseMs * 2 ** (tentativa - 1));
  return Math.min(maxMs, Math.round(exp * (1 + 0.25 * aleatorio())));
}

async function umaTentativa(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  fetchImpl: typeof fetch,
): Promise<Response> {
  // AbortController + setTimeout (e não AbortSignal.timeout) para o fake timer
  // do teste conseguir disparar o timeout.
  const ctl = new AbortController();
  let estourou = false;
  const t = setTimeout(() => {
    estourou = true;
    ctl.abort();
  }, timeoutMs);
  try {
    return await fetchImpl(url, { ...init, signal: ctl.signal });
  } catch (e) {
    if (estourou) throw new ErroTimeout(timeoutMs);
    const cod = (e as { cause?: { code?: unknown } } | null)?.cause?.code;
    throw new ErroRede(typeof cod === "string" ? cod : "desconhecida");
  } finally {
    clearTimeout(t);
  }
}

/**
 * Faz a requisição e devolve uma Response 2xx (ou um status listado em
 * `aceitarStatus`). Lança ErroHttp/ErroFatalCredencial/ErroTimeout/ErroRede.
 */
export async function buscarComRetry(
  url: string,
  init: RequestInit = {},
  opcoes: OpcoesRetry = {},
): Promise<Response> {
  const tentativas = opcoes.tentativas ?? 3;
  const baseMs = opcoes.baseMs ?? 2000;
  const maxMs = opcoes.maxMs ?? 30_000;
  const timeoutMs = opcoes.timeoutMs ?? 60_000;
  const fetchImpl = opcoes.fetchImpl ?? fetch;
  const dormir = opcoes.dormir ?? dormirReal;
  const aleatorio = opcoes.aleatorio ?? Math.random;
  const fatais = opcoes.statusFatais ?? [401, 403];
  const aceitos = opcoes.aceitarStatus ?? [];

  let ultimo: Error = new ErroRede("desconhecida");
  for (let n = 1; n <= tentativas; n++) {
    opcoes.onTentativa?.(n);
    let espera: number | null = null;
    try {
      const r = await umaTentativa(url, init, timeoutMs, fetchImpl);
      if (r.ok || aceitos.includes(r.status)) return r;
      if (fatais.includes(r.status)) throw new ErroFatalCredencial(r.status);
      if (!STATUS_TRANSITORIOS.includes(r.status)) throw new ErroHttp(r.status);
      ultimo = new ErroHttp(r.status);
      // Lançar aqui cai no catch, que encerra quando `somente429` e o status não é 429.
      if (opcoes.somente429 === true && r.status !== 429) throw ultimo;
      espera = lerRetryAfter(r.headers.get("retry-after"));
    } catch (e) {
      if (e instanceof ErroFatalCredencial) throw e;
      if (e instanceof ErroHttp && !STATUS_TRANSITORIOS.includes(e.status)) throw e;
      if (e instanceof ErroHttp || e instanceof ErroTimeout || e instanceof ErroRede) ultimo = e;
      else throw e;
      // Cobrada ou possivelmente cobrada: só o 429 justifica nova tentativa.
      if (opcoes.somente429 === true && !(e instanceof ErroHttp && e.status === 429)) throw e;
    }
    if (n < tentativas) {
      const backoff = esperaDoBackoff(n, baseMs, maxMs, aleatorio);
      await dormir(espera === null ? backoff : Math.min(maxMs, espera));
    }
  }
  throw ultimo;
}

/** Teto de bytes do HTML de uma página de concorrente. */
export const MAX_BYTES_HTML = 2 * 1024 * 1024;

/**
 * Lê o corpo até `maxBytes` e para (cancela o stream): corpo gigante não
 * estoura a memória do monitor. `truncado` avisa que havia mais bytes.
 */
export async function lerTextoLimitado(
  r: Response,
  maxBytes: number,
): Promise<{ texto: string; truncado: boolean }> {
  if (r.body === null) return { texto: "", truncado: false };
  const leitor = r.body.getReader();
  const partes: Uint8Array[] = [];
  let total = 0;
  let truncado = false;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    if (total + value.byteLength > maxBytes) {
      partes.push(value.subarray(0, maxBytes - total));
      total = maxBytes;
      truncado = true;
      await leitor.cancel().catch(() => undefined);
      break;
    }
    partes.push(value);
    total += value.byteLength;
  }
  const buf = new Uint8Array(total);
  let pos = 0;
  for (const p of partes) {
    buf.set(p, pos);
    pos += p.byteLength;
  }
  return { texto: new TextDecoder("utf-8").decode(buf), truncado };
}
