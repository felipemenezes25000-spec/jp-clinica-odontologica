/**
 * Decisão de acesso do painel de Growth, como função pura.
 *
 * Fica fora de `api.ts` para ser testada por papel sem sessão nem banco: quem
 * pode abrir o painel, qual período vale, qual unidade é alcançável e se o
 * bloco financeiro pode sair. `carregarGrowth` apenas chama esta função.
 */
import { PERIODO_PADRAO, validarPeriodo, type PeriodoEmDias } from "./growth-funil";
import { pode, type Permissao } from "./rbac";
import type { Papel } from "./tipos";

/** A permissão mais restrita que já existe para análise gerencial. */
export const PERMISSAO_GROWTH: Permissao = "ver_analytics_gerencial";

export type DecisaoGrowth =
  | {
      ok: true;
      periodo: PeriodoEmDias;
      clinica: string | null;
      podeVerFinanceiro: boolean;
    }
  | { ok: false; code: "SEM_PERMISSAO" | "PERIODO_INVALIDO"; message: string };

export function decidirAcessoGrowth(
  papel: Papel,
  pedido: { periodo: unknown; clinica: string | null },
  alcanca: (clinicId: string) => boolean,
): DecisaoGrowth {
  if (!pode(papel, PERMISSAO_GROWTH)) {
    return { ok: false, code: "SEM_PERMISSAO", message: "Você não tem acesso a este painel." };
  }

  const periodo = pedido.periodo === null ? PERIODO_PADRAO : validarPeriodo(pedido.periodo);
  if (periodo === null) {
    return { ok: false, code: "PERIODO_INVALIDO", message: "Escolha 7, 30 ou 90 dias." };
  }

  if (pedido.clinica !== null && !alcanca(pedido.clinica)) {
    return { ok: false, code: "SEM_PERMISSAO", message: "Você não tem acesso a esta unidade." };
  }

  return {
    ok: true,
    periodo,
    clinica: pedido.clinica,
    podeVerFinanceiro: pode(papel, "ver_financeiro"),
  };
}
