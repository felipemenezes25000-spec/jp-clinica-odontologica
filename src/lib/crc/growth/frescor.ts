/**
 * Frescor: quando um dado, mesmo lido com sucesso, já é velho demais.
 *
 * ============================================================================
 *  A REGRA É POR FONTE, porque cada uma envelhece de um jeito:
 *
 *    CRC             leitura ao vivo: não há prazo.
 *    GSC / GA4       os dados chegam com ~2 dias de atraso; passar de 5 dias
 *                    sem dado novo quer dizer que a coleta parou.
 *    GBP / Ads       idem (a API também atrasa); mesmo teto de 5 dias.
 *    AEO             o monitor roda de tempos em tempos; acima de 35 dias o
 *                    retrato não descreve mais o que as plataformas dizem.
 *    Concorrência    mesmo prazo do AEO.
 *    Performance     retrato de laboratório; 35 dias.
 *
 *  Puro: o instante vem por parâmetro.
 * ============================================================================
 */
import type { IdDaFonte } from "./contrato";

export const FRESCOR_MAXIMO_EM_DIAS: Record<IdDaFonte, number | null> = {
  crc: null,
  gsc: 5,
  ga4: 5,
  gbp: 5,
  ads: 5,
  aeo: 35,
  concorrencia: 35,
  performance: 35,
};

const DIA_EM_MS = 86_400_000;

export type AvaliacaoDeFrescor = {
  desatualizado: boolean;
  /** Idade em dias inteiros, quando há data. */
  idadeEmDias: number | null;
  aviso: string | null;
};

export function avaliarFrescor(
  maximoEmDias: number | null,
  dadosAte: string | null,
  agora: Date,
): AvaliacaoDeFrescor {
  if (maximoEmDias === null || dadosAte === null) {
    return { desatualizado: false, idadeEmDias: null, aviso: null };
  }

  const t = Date.parse(dadosAte);
  if (!Number.isFinite(t)) return { desatualizado: false, idadeEmDias: null, aviso: null };

  const idade = Math.max(0, Math.floor((agora.getTime() - t) / DIA_EM_MS));
  if (idade <= maximoEmDias) return { desatualizado: false, idadeEmDias: idade, aviso: null };

  return {
    desatualizado: true,
    idadeEmDias: idade,
    aviso: `O dado mais recente tem ${String(idade)} dias; o prazo desta fonte é de ${String(maximoEmDias)}.`,
  };
}
