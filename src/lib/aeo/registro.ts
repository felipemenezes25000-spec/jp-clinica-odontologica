/**
 * Registro por consulta do monitor AEO (esquema v2), runId e gravação
 * append-only. Sem imports com "@/": o script carrega este arquivo pelo Node.
 *
 * Histórico nunca é regravado: as linhas vão para um jsonl mensal por
 * `appendFileSync`, e cada rodada deixa um resumo imutável (flag "wx") em
 * resumo-<runId>.json. Duas rodadas no mesmo mês ficam distinguíveis pelo runId.
 */
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

import type { ClasseEvidencia } from "./analisar.ts";
import type { TipoConsulta } from "./classificar.ts";

/** v3 acrescenta versão do prompt/conjunto, status da busca, URL normalizada e evidência. Leitores aceitam 2 e 3. */
export const ESQUEMA_VERSAO = 3;
export const ESQUEMAS_ACEITOS: readonly number[] = [2, 3];

export type StatusConsulta = "ok" | "erro" | "sem_credencial";

export type LinhaConsulta = {
  esquema: 2 | 3;
  runId: string;
  data: string;
  plataforma: string;
  modeloPedido: string;
  modeloRetornado: string | null;
  ferramentaBusca: string;
  idioma: "pt-BR";
  /**
   * O que foi realmente enviado à plataforma. `pais` BR vai sempre que há
   * parâmetro de API (OpenAI/Perplexity), mesmo em pergunta não localizada.
   */
  localizacaoDeclarada: {
    pais: string;
    cidade: string | null;
    bairro: string | null;
    metodo: string;
  } | null;
  /** "api": NUNCA comparar com a interface de consumo de um usuário logado. */
  canal: "api";
  /** Texto exato do JSON de perguntas; null na linha de sem_credencial. */
  pergunta: string | null;
  tipo: TipoConsulta | null;
  estagio: string | null;
  promptEnviado: string | null;
  status: StatusConsulta;
  /** Causa curta, sem cabeçalho, corpo nem chave. */
  erro: string | null;
  resposta: string | null;
  citacoes: {
    url: string;
    titulo?: string;
    dominio: string | null;
    /** v3: minúsculas, sem www, sem fragmento/utm_*, sem barra final; null = URL inválida. */
    urlNormalizada?: string | null;
  }[];
  marcaMencionada: boolean;
  marcaPorContato: boolean;
  recomendada: boolean;
  siteCitado: boolean;
  urlsDaJp: string[];
  perfisOficiais: string[];
  concorrentesMencionados: string[];
  urlsConcorrentes: { nome: string; url: string }[];
  homonimoDetectado: boolean;
  // ---- v3 (ausentes nas linhas v2; leitores tratam como "não registrado") ----
  /** Nome do conjunto ("101" | "benchmark") e hash do conteúdo do arquivo. */
  conjunto?: string | null;
  versaoConjunto?: string | null;
  /** Hash das perguntas efetivas e dos concorrentes da rodada (recorteDaRodada). */
  recorte?: string | null;
  grupo?: string | null;
  regiao?: string | null;
  /** Hash dos prefixos que o monitor acrescenta à pergunta (VERSAO_PROMPT). */
  versaoPrompt?: string | null;
  /** A busca web foi realmente acionada? null = não se sabe (linha sem resposta). */
  buscaAcionada?: boolean | null;
  consultasDeBusca?: string[];
  /** Formas do nome da JP encontradas (aliases usados). */
  marcaNomes?: string[];
  /** Trecho (~200 caracteres) ao redor da primeira menção. */
  evidenciaMencao?: string | null;
  classeEvidencia?: ClasseEvidencia | null;
  classesSecundarias?: string[];
  mencaoPorAlias?: boolean;
  urlsDiretorio?: string[];
};

/** 20261204T153012Z-a1b2c3: ordenável, sem ":" e único o bastante por rodada. */
export function gerarRunId(
  agora: Date = new Date(),
  aleatorio: () => number = Math.random,
): string {
  const t = agora.toISOString().replace(/[-:]/gu, "").replace(/\.\d+/u, "");
  const hex = Array.from({ length: 6 }, () => Math.floor(aleatorio() * 16).toString(16)).join("");
  return `${t}-${hex}`;
}

export const arquivoDoMes = (dir: string, data: Date) =>
  join(dir, `${data.toISOString().slice(0, 7)}.jsonl`);

export function anexarLinha(arquivo: string, linha: LinhaConsulta): void {
  mkdirSync(join(arquivo, ".."), { recursive: true });
  appendFileSync(arquivo, `${JSON.stringify(linha)}\n`);
}

/**
 * Falha com EEXIST se o resumo já existe: nunca sobrescreve. Retomada grava
 * `resumo-<runId>-retomada-N.json` (N = 1, 2…): ver `nomeDoResumo`.
 */
export function gravarResumo(dir: string, runId: string, resumo: unknown, retomada = 0): string {
  mkdirSync(dir, { recursive: true });
  const arquivo = join(dir, nomeDoResumo(runId, retomada));
  writeFileSync(arquivo, `${JSON.stringify(resumo, null, 2)}\n`, { flag: "wx" });
  return arquivo;
}

export const nomeDoResumo = (runId: string, retomada: number): string =>
  retomada === 0 ? `resumo-${runId}.json` : `resumo-${runId}-retomada-${String(retomada)}.json`;

/** Próximo N livre de retomada para o runId (1 se ainda não houve). */
export function proximaRetomada(dir: string, runId: string): number {
  if (!existsSync(dir)) return 1;
  let n = 1;
  while (existsSync(join(dir, nomeDoResumo(runId, n)))) n++;
  return n;
}

export function lerLinhas(texto: string): LinhaConsulta[] {
  return texto
    .split(/\r?\n/u)
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as LinhaConsulta)
    .filter((l) => ESQUEMAS_ACEITOS.includes(l.esquema));
}

/** Todas as linhas dos .jsonl mensais da pasta (só leitura), em ordem de arquivo. */
export function lerLinhasDaPasta(dir: string): LinhaConsulta[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => /^\d{4}-\d{2}\.jsonl$/u.test(f))
    .sort()
    .flatMap((f) => lerLinhas(readFileSync(join(dir, f), "utf8")));
}

export const linhasDoRunId = (linhas: readonly LinhaConsulta[], runId: string): LinhaConsulta[] =>
  linhas.filter((l) => l.runId === runId);

/** Pares plataforma|pergunta já tentados no runId (ok ou erro; teto_usd_atingido não cobrou e refaz). */
export function paresFeitos(linhas: readonly LinhaConsulta[], runId: string): Set<string> {
  const feitos = new Set<string>();
  for (const l of linhasDoRunId(linhas, runId)) {
    if (l.pergunta === null) continue;
    if (l.status === "ok" || (l.status === "erro" && l.erro !== "teto_usd_atingido"))
      feitos.add(chaveDoPar(l.plataforma, l.pergunta));
  }
  return feitos;
}

export const chaveDoPar = (plataforma: string, pergunta: string): string =>
  `${plataforma}|${pergunta}`;

// ---------------------------------------------------------------------------
// Canal "manual": amostras observadas por uma PESSOA (Copilot/Bing, AI Overviews,
// interfaces de consumo). Esquema à parte do canal "api": NUNCA entra nas
// métricas de API (o resultado depende de conta, histórico e local).
// ---------------------------------------------------------------------------

export const ESQUEMA_MANUAL_VERSAO = 1;

export type AmostraManual = {
  esquema: typeof ESQUEMA_MANUAL_VERSAO;
  canal: "manual";
  /** Quem observou (pessoa; sem dados de paciente). */
  observador: string;
  /** AAAA-MM-DD. */
  data: string;
  /** Onde estava (cidade/bairro) e em que aparelho/rede, texto livre curto. */
  local: string;
  logado: boolean;
  plataforma: string;
  pergunta: string;
  resumo: string;
  urlsCitadas: string[];
  jpMencionada: boolean;
  siteOficialCitado: boolean;
};

export class ErroAmostra extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroAmostra";
  }
}

/** Valida uma amostra manual; lança ErroAmostra com a causa (campo a campo). */
export function validarAmostraManual(x: unknown): AmostraManual {
  const o = (typeof x === "object" && x !== null ? x : {}) as Record<string, unknown>;
  const texto = (k: string): string => {
    const v = o[k];
    if (typeof v !== "string" || v.trim() === "") throw new ErroAmostra(`campo ${k} ausente`);
    return v;
  };
  const bool = (k: string): boolean => {
    const v = o[k];
    if (typeof v !== "boolean") throw new ErroAmostra(`campo ${k} deve ser verdadeiro/falso`);
    return v;
  };
  if (o["canal"] !== "manual") throw new ErroAmostra('canal deve ser "manual"');
  if (o["esquema"] !== ESQUEMA_MANUAL_VERSAO) throw new ErroAmostra("esquema manual inválido");
  const data = texto("data");
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(data)) throw new ErroAmostra("data deve ser AAAA-MM-DD");
  const urls = o["urlsCitadas"];
  if (!Array.isArray(urls) || urls.some((u) => typeof u !== "string"))
    throw new ErroAmostra("urlsCitadas deve ser lista de textos");
  return {
    esquema: ESQUEMA_MANUAL_VERSAO,
    canal: "manual",
    observador: texto("observador"),
    data,
    local: texto("local"),
    logado: bool("logado"),
    plataforma: texto("plataforma"),
    pergunta: texto("pergunta"),
    resumo: texto("resumo"),
    urlsCitadas: urls as string[],
    jpMencionada: bool("jpMencionada"),
    siteOficialCitado: bool("siteOficialCitado"),
  };
}

/** Lê docs/monitoramento/aeo/manual/*.json (um arquivo = uma amostra ou lista). Só leitura. */
export function lerAmostrasManuais(dir: string): AmostraManual[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json") && !f.startsWith("modelo"))
    .sort()
    .flatMap((f) => {
      const j: unknown = JSON.parse(readFileSync(join(dir, f), "utf8"));
      return (Array.isArray(j) ? j : [j]).map(validarAmostraManual);
    });
}
