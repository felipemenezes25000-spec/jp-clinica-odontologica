/**
 * As fórmulas de custo do painel de Growth: CPL, CPA, custo por paciente novo
 * e ROAS.
 *
 * ============================================================================
 *  UMA REGRA ACIMA DE TODAS: SEM DENOMINADOR, SEM FONTE OU SEM ATRIBUIÇÃO, O
 *  RESULTADO É "INDISPONÍVEL" COM O MOTIVO — NUNCA ZERO.
 *
 *  Custo por contato calculado sobre gasto zero seria R$ 0,00, a leitura mais
 *  perigosa possível: parece que o anúncio é de graça. Receita sobre gasto zero
 *  seria infinito. Contato zero dividiria por zero. Em todos esses casos a
 *  medida volta `indisponivel`, com a frase que a tela mostra.
 *
 *  O QUE CADA FÓRMULA É:
 *    CPL                  gasto / contatos recebidos no CRC
 *    CPA                  gasto / quantidade de UMA ação nomeada (ex.:
 *                         "avaliação agendada"). Sem nome da ação, não há CPA:
 *                         "ação" solta é o que deixa dois painéis discordarem.
 *    custo por paciente   gasto / pacientes novos (definição provisória)
 *    ROAS                 receita CONFIRMADA / gasto. Receita potencial nunca
 *                         entra: seria vender expectativa como retorno.
 *
 *  Gasto vem de lançamento manual mensal (`crc_ad_spend`), então estas contas
 *  só valem para um MÊS FECHADO (ver `mesFechadoAnterior`). Moeda: BRL.
 *
 *  Puro: sem relógio, sem banco.
 * ============================================================================
 */
import {
  medidaDisponivel,
  medidaIndisponivel,
  MOEDA,
  type Cobertura,
  type Janela,
  type JanelaDaMedida,
  type Medida,
} from "./growth-funil";

export type EntradaDeCusto = {
  /** Gasto lançado no período, em reais. `null` = ninguém lançou. */
  gasto: number | null;
  janela: Janela | JanelaDaMedida;
  cobertura: Cobertura;
};

const arredondar = (v: number): number => Math.round(v * 100) / 100;

/** Inteiro >= 0, ou `null` quando o dado não existe/é inválido. */
function contagem(v: number | null): number | null {
  if (v === null || !Number.isFinite(v) || v < 0) return null;
  return Math.trunc(v);
}

/** Valida o gasto: precisa existir, ser finito e maior que zero. */
function gastoUtil(
  gasto: number | null,
): { ok: true; valor: number } | { ok: false; motivo: string } {
  if (gasto === null || !Number.isFinite(gasto)) {
    return { ok: false, motivo: "Gasto do período não lançado." };
  }
  if (gasto < 0) return { ok: false, motivo: "Gasto inválido (negativo)." };
  if (gasto === 0) return { ok: false, motivo: "Gasto do período é zero ou não foi lançado." };
  return { ok: true, valor: gasto };
}

function dividirGasto(
  entrada: EntradaDeCusto,
  denominador: number | null,
  semDenominador: string,
): Medida {
  const g = gastoUtil(entrada.gasto);
  if (!g.ok) return medidaIndisponivel(g.motivo, entrada.janela, entrada.cobertura, MOEDA);

  const d = contagem(denominador);
  if (d === null)
    return medidaIndisponivel(semDenominador, entrada.janela, entrada.cobertura, MOEDA);
  if (d === 0) {
    return medidaIndisponivel(
      `${semDenominador} Nenhum caso no período; dividir por zero não tem resposta.`,
      entrada.janela,
      entrada.cobertura,
      MOEDA,
    );
  }
  return medidaDisponivel(arredondar(g.valor / d), entrada.janela, entrada.cobertura, MOEDA);
}

/** Custo por contato recebido no CRC. */
export function custoPorLead(entrada: EntradaDeCusto, leads: number | null): Medida {
  return dividirGasto(entrada, leads, "Sem contatos recebidos para dividir.");
}

/**
 * Custo por ação NOMEADA. `acao` precisa dizer qual é (ex.: "avaliação
 * agendada"); sem nome, a conta é recusada.
 */
export function custoPorAcao(
  entrada: EntradaDeCusto,
  acao: { nome: string; quantidade: number | null },
): Medida {
  if (acao.nome.trim().length === 0) {
    return medidaIndisponivel(
      "CPA exige uma ação nomeada; sem o nome, dois painéis contariam coisas diferentes.",
      entrada.janela,
      entrada.cobertura,
      MOEDA,
    );
  }
  return dividirGasto(entrada, acao.quantidade, `Sem contagem de "${acao.nome.trim()}".`);
}

/**
 * Custo por paciente novo. `pacientesNovos` é `null` enquanto a ligação
 * contato → paciente → consulta não existe (fase 2).
 */
export function custoPorPacienteNovo(
  entrada: EntradaDeCusto,
  pacientesNovos: number | null,
): Medida {
  return dividirGasto(
    entrada,
    pacientesNovos,
    "Pacientes novos atribuídos a anúncios não são medidos nesta fase (exige a função de coorte).",
  );
}

/** ROAS: receita CONFIRMADA dividida pelo gasto. É uma razão, sem moeda. */
export function retornoSobreGasto(
  entrada: EntradaDeCusto,
  receitaConfirmada: number | null,
): Medida {
  const g = gastoUtil(entrada.gasto);
  if (!g.ok) return medidaIndisponivel(g.motivo, entrada.janela, entrada.cobertura);

  if (receitaConfirmada === null || !Number.isFinite(receitaConfirmada) || receitaConfirmada < 0) {
    return medidaIndisponivel(
      "Receita confirmada indisponível para o período.",
      entrada.janela,
      entrada.cobertura,
    );
  }
  if (receitaConfirmada === 0) {
    return medidaIndisponivel(
      "Nenhuma receita confirmada no mês; o ROAS de 0,00 seria enganoso porque a receita pode ser registrada depois.",
      entrada.janela,
      entrada.cobertura,
    );
  }
  return medidaDisponivel(
    arredondar(receitaConfirmada / g.valor),
    entrada.janela,
    entrada.cobertura,
  );
}

/* -------------------------------------------------------------------------- */
/* Apresentação                                                               */
/* -------------------------------------------------------------------------- */

const FORMATADOR_BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** `1234.5` → `R$ 1.234,50` (o espaço é o inseparável do Intl). */
export function formatarBrl(valor: number): string {
  return FORMATADOR_BRL.format(valor);
}

/** `3.456` → `3,46×`. */
export function formatarRazao(valor: number): string {
  return `${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(valor)}×`;
}

/** O texto de uma medida para a tela: o número formatado, ou "Indisponível". */
export function exibirMedida(medida: Medida, tipo: "brl" | "razao" | "contagem"): string {
  if (medida.estado === "indisponivel") return "Indisponível";
  if (tipo === "brl") return formatarBrl(medida.valor);
  if (tipo === "razao") return formatarRazao(medida.valor);
  return new Intl.NumberFormat("pt-BR").format(medida.valor);
}
