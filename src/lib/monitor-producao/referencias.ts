/**
 * Referências que PERDEM A VALIDADE com o tempo (obra de metrô, por exemplo).
 *
 * Antes o vencimento era um teste com `new Date()`: o CI ficava vermelho de
 * surpresa no dia da data. Agora o vencimento é DADO e vira AVISO no monitor
 * diário (scripts/verificar-producao.mjs), sem derrubar o CI nem abrir issue.
 *
 * Sem imports com "@/": o Node carrega este arquivo direto (type stripping).
 * Só sintaxe apagável. A função é pura: a data de hoje entra por parâmetro.
 */

export type ReferenciaPerecivel = {
  id: string;
  /** Trecho que existe no texto publicado (COMO_CHEGAR em src/lib/jp.ts). */
  trecho: string;
  /** Onde o texto vive, para quem receber o aviso saber o que abrir. */
  onde: string;
  /** Data (AAAA-MM-DD) da última conferência humana. */
  conferidoEm: string;
  /** A partir desta data (AAAA-MM-DD) o aviso dispara. */
  revisarAte: string;
  /**
   * URL da fonte OFICIAL da informação. `null` enquanto ninguém registrou uma:
   * não se inventa fonte. Preencher junto com a conferência com a clínica.
   */
  fonteOficialUrl: string | null;
  /** O que conferir, em uma frase. */
  conferir: string;
  /** Evidência datada que sustentava o texto na última conferência (não é fonte oficial). */
  evidencia: string;
};

export const REFERENCIAS_PERECIVEIS: readonly ReferenciaPerecivel[] = [
  {
    id: "metro-penteado",
    trecho: "futura estação Penteado do metrô",
    onde: "COMO_CHEGAR em src/lib/jp.ts (home, FAQ, JSON-LD, llms.txt e /como-chegar)",
    conferidoEm: "2026-12-04",
    revisarAte: "2027-02-01",
    fonteOficialUrl: null,
    conferir:
      "Se a estação Itaberaba–Hospital Vila Penteado (Linha 6-Laranja) já abriu; se abriu, " +
      "'obras da futura estação' é informação falsa. Registrar a URL oficial do Metrô ou do " +
      "Governo de SP e a nova data de conferência. Não mudar o texto sem a clínica.",
    evidencia:
      "Conferido em 04/12/2026: 87,7% das obras em 02/11/2026, entrega prevista para o fim de 2026. " +
      "Matérias de 01/2026 e 04/2026 falam em operação da 1ª fase em out/2026. Nenhuma fonte oficial atual achada.",
  },
];

/** AAAA-MM-DD é comparável como texto. Datas fora desse formato contam como vencidas. */
const ehData = (s: string) => /^\d{4}-\d{2}-\d{2}$/u.test(s);

export function referenciasVencidas(
  hoje: string,
  referencias: readonly ReferenciaPerecivel[] = REFERENCIAS_PERECIVEIS,
): ReferenciaPerecivel[] {
  return referencias.filter((r) => !ehData(r.revisarAte) || !ehData(hoje) || hoje >= r.revisarAte);
}

export function avisosDeReferencias(
  hoje: string,
  referencias: readonly ReferenciaPerecivel[] = REFERENCIAS_PERECIVEIS,
): string[] {
  return referenciasVencidas(hoje, referencias).map(
    (r) =>
      `referência "${r.trecho}" venceu em ${r.revisarAte} (conferida em ${r.conferidoEm}): ${r.conferir} Onde: ${r.onde}.`,
  );
}
