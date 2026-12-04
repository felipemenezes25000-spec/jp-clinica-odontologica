/**
 * Registro por consulta do monitor AEO (esquema v2), runId e gravação
 * append-only. Sem imports com "@/": o script carrega este arquivo pelo Node.
 *
 * Histórico nunca é regravado: as linhas vão para um jsonl mensal por
 * `appendFileSync`, e cada rodada deixa um resumo imutável (flag "wx") em
 * resumo-<runId>.json. Duas rodadas no mesmo mês ficam distinguíveis pelo runId.
 */
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { TipoConsulta } from "./classificar.ts";

export const ESQUEMA_VERSAO = 2;

export type StatusConsulta = "ok" | "erro" | "sem_credencial";

export type LinhaConsulta = {
  esquema: typeof ESQUEMA_VERSAO;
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
  citacoes: { url: string; titulo?: string; dominio: string | null }[];
  marcaMencionada: boolean;
  marcaPorContato: boolean;
  recomendada: boolean;
  siteCitado: boolean;
  urlsDaJp: string[];
  perfisOficiais: string[];
  concorrentesMencionados: string[];
  urlsConcorrentes: { nome: string; url: string }[];
  homonimoDetectado: boolean;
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

/** Falha com EEXIST se o resumo desse runId já existe: nunca sobrescreve. */
export function gravarResumo(dir: string, runId: string, resumo: unknown): string {
  mkdirSync(dir, { recursive: true });
  const arquivo = join(dir, `resumo-${runId}.json`);
  writeFileSync(arquivo, `${JSON.stringify(resumo, null, 2)}\n`, { flag: "wx" });
  return arquivo;
}

export function lerLinhas(texto: string): LinhaConsulta[] {
  return texto
    .split(/\r?\n/u)
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as LinhaConsulta);
}
