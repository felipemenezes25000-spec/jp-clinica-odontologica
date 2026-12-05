/**
 * O contrato do funil de Growth — o que cada etapa MEDE, de onde vem e como
 * conta.
 *
 * ============================================================================
 *  ESTE ARQUIVO É A DEFINIÇÃO, NÃO A CONSULTA. Quem lê o banco é
 *  `aplicacao/growth-funil.ts`; aqui moram as regras puras, para que a tela, o
 *  teste e a documentação (`docs/auditoria/GROWTH-PAINEL.md`) falem da mesma
 *  coisa.
 *
 *  REGRAS QUE NÃO SE NEGOCIAM:
 *
 *   1. CLIQUE E FORMULÁRIO NUNCA SOMAM COMO PESSOAS. Clique em WhatsApp é um
 *      evento do navegador; formulário aceito é outro; lead no CRC é uma linha.
 *      A mesma pessoa pode ser os três. Cada etapa é lida SOZINHA, e a tela
 *      nunca as soma.
 *   2. LEAD É CONTADO POR `chave_dedupe` (uma linha por pessoa-dia, regra de
 *      `registrarLead`); PACIENTE, por `patient_id` — que nunca sai do servidor.
 *   3. ORIGEM DESCONHECIDA É UM BALDE EXPLÍCITO, e não some da conta. Quem
 *      chegou sem campanha entra em "Direto / sem campanha".
 *   4. NADA É "COORTE" ENQUANTO NÃO FOR. A fase 1 conta EVENTOS NO PERÍODO: os
 *      leads criados na janela e os agendamentos que começam na janela são
 *      números independentes, e não "dos leads, quantos agendaram".
 *   5. DEFINIÇÕES PROVISÓRIAS. "Agendamento" e "paciente novo" aguardam a
 *      aprovação do Felipe para não divergir da tela de Gestão. A tela diz.
 *
 *  Puro: sem relógio global, sem banco. O instante chega por parâmetro.
 * ============================================================================
 */
import { JANELA_DIAS } from "./atribuicao";
import { diaLocal, FUSO_PADRAO, inicioDoDiaLocal, proximaViradaDeDia } from "./dia-local";

export const FUSO_DO_PAINEL = FUSO_PADRAO;

/** A janela de atribuição do CRC (90 dias). Reexportada para o painel não duplicar o número. */
export const JANELA_DE_ATRIBUICAO_DIAS = JANELA_DIAS;

/** O balde de quem chegou sem campanha identificável. */
export const ORIGEM_DESCONHECIDA = "Direto / sem campanha";

export const MOEDA = "BRL" as const;

/* -------------------------------------------------------------------------- */
/* Período                                                                    */
/* -------------------------------------------------------------------------- */

export const PERIODOS_VALIDOS = [7, 30, 90] as const;
export type PeriodoEmDias = (typeof PERIODOS_VALIDOS)[number];
export const PERIODO_PADRAO: PeriodoEmDias = 30;

/**
 * Valida o período que veio de fora (URL, corpo de requisição).
 *
 * Qualquer coisa fora dos três valores devolve `null` — quem chama decide se
 * cai no padrão ou recusa. `?periodo=9000` viraria uma consulta de anos.
 */
export function validarPeriodo(bruto: unknown): PeriodoEmDias | null {
  const n = typeof bruto === "string" ? Number(bruto) : bruto;
  return PERIODOS_VALIDOS.find((p) => p === n) ?? null;
}

/** Janela de tempo fechada à esquerda, aberta à direita, no fuso da clínica. */
export type Janela = {
  /** ISO UTC do início (meia-noite local do primeiro dia). */
  de: string;
  /** ISO UTC do fim, EXCLUSIVO (a virada do último dia). */
  ate: string;
  dias: number;
  fuso: typeof FUSO_DO_PAINEL;
  /** `AAAA-MM-DD`, dia local. */
  primeiroDia: string;
  ultimoDia: string;
};

function somarDias(diaISO: string, dias: number): string {
  const t = Date.parse(`${diaISO}T12:00:00.000Z`) + dias * 86_400_000;
  return new Date(t).toISOString().slice(0, 10);
}

/** Os últimos `dias` dias locais, INCLUINDO hoje (que está em andamento). */
export function janelaDosUltimosDias(dias: PeriodoEmDias, agora: Date): Janela {
  const ultimoDia = diaLocal(agora, FUSO_DO_PAINEL);
  const primeiroDia = somarDias(ultimoDia, -(dias - 1));
  return {
    de: inicioDoDiaLocal(primeiroDia, FUSO_DO_PAINEL).toISOString(),
    ate: proximaViradaDeDia(agora, FUSO_DO_PAINEL).toISOString(),
    dias,
    fuso: FUSO_DO_PAINEL,
    primeiroDia,
    ultimoDia,
  };
}

/** A janela imediatamente anterior, com o MESMO número de dias. */
export function janelaAnterior(janela: Janela): Janela {
  const ultimoDia = somarDias(janela.primeiroDia, -1);
  const primeiroDia = somarDias(ultimoDia, -(janela.dias - 1));
  return {
    de: inicioDoDiaLocal(primeiroDia, FUSO_DO_PAINEL).toISOString(),
    ate: janela.de,
    dias: janela.dias,
    fuso: FUSO_DO_PAINEL,
    primeiroDia,
    ultimoDia,
  };
}

/**
 * O mês civil FECHADO anterior ao instante.
 *
 * O gasto entra por mês (`crc_ad_spend.mes`). Dividir o gasto de um mês inteiro
 * pelos leads de 7 dias, ou de um mês pela metade, produz um CPL falso — e
 * plausível. Por isso custo e ROAS são calculados SÓ sobre mês fechado.
 */
export function mesFechadoAnterior(agora: Date): Janela & { mes: string } {
  const hoje = diaLocal(agora, FUSO_DO_PAINEL);
  const primeiroDoMesCorrente = `${hoje.slice(0, 7)}-01`;
  const ultimoDia = somarDias(primeiroDoMesCorrente, -1);
  const primeiroDia = `${ultimoDia.slice(0, 7)}-01`;
  const dias = Math.round(
    (Date.parse(`${primeiroDoMesCorrente}T12:00:00.000Z`) -
      Date.parse(`${primeiroDia}T12:00:00.000Z`)) /
      86_400_000,
  );
  return {
    de: inicioDoDiaLocal(primeiroDia, FUSO_DO_PAINEL).toISOString(),
    ate: inicioDoDiaLocal(primeiroDoMesCorrente, FUSO_DO_PAINEL).toISOString(),
    dias,
    fuso: FUSO_DO_PAINEL,
    primeiroDia,
    ultimoDia,
    mes: primeiroDia,
  };
}

/* -------------------------------------------------------------------------- */
/* Medida                                                                     */
/* -------------------------------------------------------------------------- */

export type Cobertura = {
  /** O que o número enxerga. Ex.: "leads registrados no CRC". */
  escopo: string;
  /** O que ele NÃO enxerga. Ex.: "WhatsApp direto sem registro na recepção". */
  limite: string | null;
};

export type JanelaDaMedida = { de: string; ate: string; dias: number };

export type Medida =
  | {
      estado: "disponivel";
      valor: number;
      moeda: typeof MOEDA | null;
      motivo: null;
      janela: JanelaDaMedida;
      cobertura: Cobertura;
    }
  | {
      estado: "indisponivel";
      valor: null;
      moeda: typeof MOEDA | null;
      /** Por que não há número: sempre preenchido, nunca "N/D" solto. */
      motivo: string;
      janela: JanelaDaMedida;
      cobertura: Cobertura;
    };

export const naJanela = (j: Janela): JanelaDaMedida => ({ de: j.de, ate: j.ate, dias: j.dias });

export function medidaDisponivel(
  valor: number,
  janela: Janela | JanelaDaMedida,
  cobertura: Cobertura,
  moeda: typeof MOEDA | null = null,
): Medida {
  return {
    estado: "disponivel",
    valor,
    moeda,
    motivo: null,
    janela: { de: janela.de, ate: janela.ate, dias: janela.dias },
    cobertura,
  };
}

export function medidaIndisponivel(
  motivo: string,
  janela: Janela | JanelaDaMedida,
  cobertura: Cobertura,
  moeda: typeof MOEDA | null = null,
): Medida {
  return {
    estado: "indisponivel",
    valor: null,
    moeda,
    motivo,
    janela: { de: janela.de, ate: janela.ate, dias: janela.dias },
    cobertura,
  };
}

/* -------------------------------------------------------------------------- */
/* Comparação entre períodos                                                  */
/* -------------------------------------------------------------------------- */

export type Comparacao =
  | { estado: "disponivel"; variacaoPct: number; anterior: number }
  | { estado: "indisponivel"; motivo: string };

/**
 * Compara duas janelas — SÓ se tiverem a mesma duração.
 *
 * Comparar 30 dias com 7 dias, ou um mês com um mês parcial, "mostra" uma
 * queda ou um salto que é só diferença de tamanho. Duração diferente é
 * recusada com o motivo dito; base anterior zero também (variação sobre zero
 * não existe).
 */
export function compararJanelas(
  atual: Medida,
  anterior: Medida,
  duracaoAtualDias: number,
  duracaoAnteriorDias: number,
): Comparacao {
  if (duracaoAtualDias !== duracaoAnteriorDias) {
    return {
      estado: "indisponivel",
      motivo: `Os períodos têm durações diferentes (${String(duracaoAtualDias)} e ${String(duracaoAnteriorDias)} dias); comparar seria enganoso.`,
    };
  }
  if (atual.estado !== "disponivel" || anterior.estado !== "disponivel") {
    return { estado: "indisponivel", motivo: "Falta o número de um dos períodos." };
  }
  if (anterior.valor <= 0) {
    return {
      estado: "indisponivel",
      motivo: "O período anterior não teve casos; variação sobre zero não existe.",
    };
  }
  return {
    estado: "disponivel",
    anterior: anterior.valor,
    variacaoPct: Math.round(((atual.valor - anterior.valor) / anterior.valor) * 1000) / 10,
  };
}

/* -------------------------------------------------------------------------- */
/* Etapas do funil                                                            */
/* -------------------------------------------------------------------------- */

export type FonteDaEtapa = "ga4" | "site" | "crc";

/**
 * `medida`        a etapa tem emissor e é medida.
 * `provisoria`    medida, mas a DEFINIÇÃO aguarda aprovação do Felipe.
 * `sem_emissor`   nada no sistema grava esta etapa: ela fica escondida na tela.
 * `sem_fonte`     depende de uma fonte externa ainda não conectada (GA4).
 */
export type SituacaoDaEtapa = "medida" | "provisoria" | "sem_emissor" | "sem_fonte";

export type EtapaDoContrato = {
  id: string;
  rotulo: string;
  fonte: FonteDaEtapa;
  situacao: SituacaoDaEtapa;
  /** Como a etapa é contada, em uma frase para a tela e para o documento. */
  definicao: string;
  /** A chave que impede dupla contagem. */
  chaveDeDeduplicacao: string;
};

export const ETAPAS_DO_FUNIL: readonly EtapaDoContrato[] = [
  {
    id: "sessao",
    rotulo: "Sessões no site",
    fonte: "ga4",
    situacao: "sem_fonte",
    definicao:
      "Sessões do GA4 (page_view). O CRC não enxerga sessões; depende da conexão com o GA4.",
    chaveDeDeduplicacao: "sessão do GA4",
  },
  {
    id: "interesse",
    rotulo: "Interesse de contato",
    fonte: "ga4",
    situacao: "sem_fonte",
    definicao:
      "Evento generate_lead com lead_stage=intencao (clique em WhatsApp com pedido de avaliação). É um clique, não uma pessoa.",
    chaveDeDeduplicacao: "evento do navegador; nunca somado a pessoas",
  },
  {
    id: "formulario_enviado",
    rotulo: "Formulário enviado",
    fonte: "ga4",
    situacao: "sem_fonte",
    definicao:
      "Evento generate_lead com lead_stage=formulario_enviado, disparado no navegador antes da resposta do servidor: pode incluir envio recusado.",
    chaveDeDeduplicacao: "evento do navegador; nunca somado a pessoas",
  },
  {
    id: "contato_recebido",
    rotulo: "Contatos recebidos no CRC",
    fonte: "crc",
    situacao: "medida",
    definicao:
      "Linhas de crc_leads criadas no período (formulário do site e Meta Lead Ads). Um contato por pessoa e dia (chave_dedupe). WhatsApp direto só entra se a recepção registrar.",
    chaveDeDeduplicacao: "crc_leads.chave_dedupe",
  },
  {
    id: "paciente_vinculado",
    rotulo: "Contatos com ficha de paciente",
    fonte: "crc",
    situacao: "medida",
    definicao:
      "Dos contatos recebidos no período, quantos já têm paciente ligado (patient_id). Contado por contato, sem expor quem é.",
    chaveDeDeduplicacao: "crc_leads.id com patient_id preenchido",
  },
  {
    id: "agendamento",
    rotulo: "Agendamentos no período",
    fonte: "crc",
    situacao: "provisoria",
    definicao:
      "PROVISÓRIA. Consultas com início no período e status diferente de CANCELLED (crc_appointments, vindas do Dental Office), de TODAS as origens. Não é 'dos leads, quantos agendaram'.",
    chaveDeDeduplicacao: "crc_appointments.id",
  },
  {
    id: "comparecimento",
    rotulo: "Consultas realizadas",
    fonte: "crc",
    situacao: "provisoria",
    definicao:
      "PROVISÓRIA. Consultas do período com status COMPLETED, de TODAS as origens. Depende do sync com o Dental Office.",
    chaveDeDeduplicacao: "crc_appointments.id",
  },
  {
    id: "consulta_agendada_evento",
    rotulo: "Eventos de funil: primeiro contato, respondeu, agendada",
    fonte: "crc",
    situacao: "sem_emissor",
    definicao:
      "As etapas primeiro_contato, paciente_respondeu e consulta_agendada de crc_funnel_events não têm emissor no sistema; ficam escondidas em vez de mostrar zero.",
    chaveDeDeduplicacao: "—",
  },
  {
    id: "receita",
    rotulo: "Receita confirmada",
    fonte: "crc",
    situacao: "medida",
    definicao:
      "Soma de crc_revenue_events de natureza CONFIRMADA no mês. Valor potencial é outro número e nunca é somado a este.",
    chaveDeDeduplicacao: "crc_revenue_events.id",
  },
];

/** As duas definições que o Felipe ainda precisa aprovar. */
export const DEFINICOES_PROVISORIAS: readonly { termo: string; texto: string }[] = [
  {
    termo: "Agendamento",
    texto:
      "Proposta: primeira consulta do paciente ligado ao contato, com início depois da chegada do contato e status diferente de CANCELLED. Hoje o painel conta consultas do período de todas as origens.",
  },
  {
    termo: "Paciente novo",
    texto:
      "Proposta: paciente ligado a um contato do período que teve consulta COMPLETED. Sem a função de coorte (fase 2), o painel não calcula custo por paciente novo.",
  },
];

/** Etapas que a tela mostra: as sem emissor ficam escondidas. */
export const etapasVisiveis = (): readonly EtapaDoContrato[] =>
  ETAPAS_DO_FUNIL.filter((e) => e.situacao !== "sem_emissor");

/* -------------------------------------------------------------------------- */
/* Origem                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * O rótulo da campanha para a tela. `geral` (o balde do SQL de campanha) vira o
 * balde explícito de origem desconhecida.
 */
export function rotuloDaCampanha(campanha: string): string {
  const limpa = campanha.trim();
  return limpa.length === 0 || limpa === "geral" ? ORIGEM_DESCONHECIDA : limpa;
}
