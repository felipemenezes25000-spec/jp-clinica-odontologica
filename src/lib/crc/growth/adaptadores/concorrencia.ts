/**
 * Concorrência: o último retrato do monitor de concorrentes.
 *
 * ============================================================================
 *  MESMO PADRÃO DO AEO: arquivos `docs/monitoramento/concorrentes/AAAA-MM-DD.json`
 *  entram no pacote do servidor em build, e o painel mostra o retrato MAIS
 *  RECENTE, com a cobertura (lidos/total) e as lacunas. NÃO ESTIMA TRÁFEGO nem
 *  gasto de ninguém: quem não foi lido aparece como não lido.
 *
 *  Sem a pasta: `sem_dados`. Retrato com mais de 35 dias: `desatualizado`.
 *  O legado `docs/monitoramento/concorrentes.json` (um único arquivo, formato
 *  antigo) não é lido de propósito: não é um snapshot datado e imutável.
 * ============================================================================
 */
import type { Adaptador } from "../contrato";
import { FRESCOR_MAXIMO_EM_DIAS } from "../frescor";

import type { ArquivosDoBuild } from "./aeo";

export type DadosConcorrencia = {
  /** Data do retrato (ISO). */
  dataDoRetrato: string;
  lidos: number;
  total: number;
  /** Sem URL cadastrada: a identificação é humana. */
  pendentesDeIdentificacao: number;
  /** Quantos campos mudaram desde o retrato anterior. */
  mudancasDetectadas: number;
  /** Quantos responderam 200 / quantos não responderam (bloqueio, erro). */
  respondemos: number;
  naoResponderam: number;
};

const CARREGADORES = import.meta.glob<string>("/docs/monitoramento/concorrentes/*.json", {
  query: "?raw",
  import: "default",
});

export async function lerArquivosDoBuildConcorrencia(): Promise<ArquivosDoBuild> {
  const saida: ArquivosDoBuild = {};
  for (const [caminho, carregar] of Object.entries(CARREGADORES)) {
    saida[caminho] = await carregar();
  }
  return saida;
}

const ehNumero = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Lê o snapshot mais recente. Pura; `null` quando nada serve. */
export function resumirConcorrencia(arquivos: ArquivosDoBuild): DadosConcorrencia | null {
  let melhor: { data: string; bruto: Record<string, unknown> } | null = null;

  for (const conteudo of Object.values(arquivos)) {
    try {
      const o = JSON.parse(conteudo) as unknown;
      if (typeof o !== "object" || o === null) continue;
      const r = o as Record<string, unknown>;
      const data = r["data"];
      if (typeof data !== "string" || Number.isNaN(Date.parse(data))) continue;
      if (typeof r["retratos"] !== "object" || r["retratos"] === null) continue;
      if (melhor === null || Date.parse(data) > Date.parse(melhor.data)) {
        melhor = { data, bruto: r };
      }
    } catch {
      // Arquivo ilegível: ignorado, e a ausência de dado válido vira `sem_dados`.
    }
  }

  if (melhor === null) return null;

  const retratos = Object.values(melhor.bruto["retratos"] as Record<string, unknown>);
  const cobertura = melhor.bruto["cobertura"] as Record<string, unknown> | undefined;
  const respondemos = retratos.filter(
    (x) => typeof x === "object" && x !== null && (x as { status?: unknown }).status === 200,
  ).length;

  const lidos = ehNumero(cobertura?.["lidos"]) ? cobertura["lidos"] : respondemos;
  const total = ehNumero(cobertura?.["total"]) ? cobertura["total"] : retratos.length;
  const pend = melhor.bruto["pendentesDeIdentificacao"];
  const mud = melhor.bruto["mudancas"];

  return {
    dataDoRetrato: new Date(Date.parse(melhor.data)).toISOString(),
    lidos,
    total,
    pendentesDeIdentificacao: Array.isArray(pend) ? pend.length : 0,
    mudancasDetectadas: Array.isArray(mud) ? mud.length : 0,
    respondemos,
    naoResponderam: Math.max(0, retratos.length - respondemos),
  };
}

export function adaptadorConcorrencia(
  carregar: () => Promise<ArquivosDoBuild> = lerArquivosDoBuildConcorrencia,
): Adaptador<DadosConcorrencia> {
  return {
    fonte: "concorrencia",
    versaoMetrica: "concorrencia-v1",
    responsavel: "Felipe (rodar o monitor de concorrentes e versionar o retrato)",
    proximoPasso:
      "Rodar o monitor de concorrentes, versionar docs/monitoramento/concorrentes/ e fazer novo deploy. Identificar à mão os concorrentes sem URL.",
    frescorMaximoEmDias: FRESCOR_MAXIMO_EM_DIAS.concorrencia,
    async ler() {
      const dados = resumirConcorrencia(await carregar());
      if (dados === null) {
        return {
          tipo: "sem_dados",
          aviso: "Nenhum retrato datado de concorrentes foi versionado ainda.",
        };
      }
      return {
        tipo: "ok",
        dados,
        dadosAte: dados.dataDoRetrato,
        aviso:
          "Retrato do build. Mostra o que foi lido nos sites dos concorrentes; não estima tráfego nem gasto.",
        ...(dados.lidos < dados.total
          ? {
              parcial: `Só ${String(dados.lidos)} de ${String(dados.total)} concorrentes foram lidos.`,
            }
          : {}),
      };
    },
  };
}
