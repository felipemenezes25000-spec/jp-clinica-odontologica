/**
 * Growth: a leitura do CRC para o painel — contagens e somas, mais nada.
 *
 * ============================================================================
 *  FASE 1, SEM MIGRAÇÃO. Só o que já existe no banco:
 *
 *    contagens exatas     `contar` (HEAD + Content-Range): sem teto, sem trazer
 *                         linha nenhuma. É por isso que NENHUM número daqui vem
 *                         de `selecionar(...).length`: um limite tratado como
 *                         total foi o defeito histórico dos supabase/41 a 44.
 *    RPCs agregadas       `crc_leads_por_campanha` (43), `crc_funil_do_periodo`
 *                         (41) e `crc_receita_por_mes` (41), que agrupam no
 *                         Postgres e no fuso America/Sao_Paulo.
 *    gasto manual         `crc_ad_spend`, contado antes de ser lido.
 *
 *  O QUE ISTO MEDE SÃO "EVENTOS NO PERÍODO", E NÃO COORTE. Os contatos criados
 *  na janela e as consultas que começam na janela são números independentes:
 *  não dizem "dos contatos, quantos agendaram". Isso exigiria a função SQL de
 *  coorte (fase 2, `supabase/48`, NÃO criada nesta entrega).
 *
 *  ESCOPO DE CLÍNICA. As RPCs só recebem a organização. Quem não alcança TODAS
 *  as clínicas (ou escolheu uma) só recebe o que dá para filtrar por
 *  `clinic_id` com contagem exata; campanha, funil de eventos, gasto e receita
 *  ficam de fora e a tela diz por quê. Mostrar o total da organização para
 *  quem só enxerga uma unidade vazaria o número das outras.
 *
 *  NADA QUE IDENTIFIQUE ALGUÉM É LIDO: nem nome, telefone, e-mail, patient_id,
 *  mensagem, gclid ou fbclid. Só contagens e somas.
 * ============================================================================
 */
import { type Janela, mesFechadoAnterior } from "../dominio/growth-funil";
import { contar, rpc, selecionar, type Filtro, type Linha } from "../servidor/banco";

import { normalizarCampanha } from "./investimento";

export type EscopoDoPainel = {
  organizationId: string;
  clinicIds: readonly string[];
  /** Alcança todas as clínicas e não escolheu uma: pode usar as RPCs da organização. */
  escopoCompleto: boolean;
  podeVerFinanceiro: boolean;
};

export type ContatosPorCampanha = { campanha: string; contatos: number; responderam: number };
export type GastoPorCampanha = { campanha: string; valor: number };

export type BlocoDoMesFechado = {
  /** `AAAA-MM-01`. */
  mes: string;
  janela: Janela;
  /** `null` = ninguém lançou (ou não deu para ler tudo): o custo fica indisponível. */
  gasto: number | null;
  gastoMotivo: string | null;
  gastoPorCampanha: GastoPorCampanha[];
  contatos: number;
  porCampanha: ContatosPorCampanha[];
  receitaConfirmada: number | null;
  /** Mostrada à parte, nunca somada à confirmada. */
  receitaPotencial: number | null;
};

export type DadosCrc = {
  janela: Janela;
  janelaAnterior: Janela;
  escopoCompleto: boolean;
  contatos: number;
  contatosAnterior: number;
  contatosComPaciente: number;
  agendamentos: number;
  consultasRealizadas: number;
  faltas: number;
  /** `null` quando o escopo não é completo (RPC é da organização inteira). */
  porCampanha: ContatosPorCampanha[] | null;
  /** Só as etapas com emissor; as demais ficam de fora. */
  eventosDeFunil: { etapa: string; quantidade: number }[] | null;
  porClinica: { clinicaId: string; rotulo: string; contatos: number }[] | null;
  contatosSemClinica: number | null;
  /** `null` sem `ver_financeiro` ou sem escopo completo. */
  mesFechado: BlocoDoMesFechado | null;
};

/** As etapas de `crc_funnel_events` que ALGUM código emite. As demais ficam escondidas. */
export const ETAPAS_COM_EMISSOR = [
  "oportunidade_criada",
  "consulta_recuperada",
  "oportunidade_ganha",
] as const;

const inteiro = (v: unknown): number => {
  const n = Number.parseInt(String(v ?? "0"), 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

const decimal = (v: unknown): number => {
  const n = Number.parseFloat(String(v ?? "0"));
  return Number.isFinite(n) ? n : 0;
};

/** O filtro de clínica: nenhum quando o escopo é completo, `null` quando não há clínica alguma. */
function filtroDeClinica(escopo: EscopoDoPainel): Filtro[] | null {
  if (escopo.escopoCompleto) return [];
  if (escopo.clinicIds.length === 0) return null;
  return [{ coluna: "clinic_id", op: "in", valor: [...escopo.clinicIds] }];
}

async function contarNoEscopo(
  tabela: "crc_leads" | "crc_appointments",
  escopo: EscopoDoPainel,
  filtros: readonly Filtro[],
): Promise<number> {
  const clinica = filtroDeClinica(escopo);
  if (clinica === null) return 0;
  return contar(tabela, [
    { coluna: "organization_id", op: "eq", valor: escopo.organizationId },
    ...clinica,
    ...filtros,
  ]);
}

const noPeriodo = (coluna: string, j: Pick<Janela, "de" | "ate">): Filtro[] => [
  { coluna, op: "gte", valor: j.de },
  { coluna, op: "lt", valor: j.ate },
];

async function lerMesFechado(escopo: EscopoDoPainel, agora: Date): Promise<BlocoDoMesFechado> {
  const janela = mesFechadoAnterior(agora);

  // GASTO: contado antes de lido. Se passar do teto, o custo some em vez de
  // sair menor que a realidade.
  const lancamentos = await contar("crc_ad_spend", [
    { coluna: "organization_id", op: "eq", valor: escopo.organizationId },
    { coluna: "mes", op: "eq", valor: janela.mes },
  ]);

  let gasto: number | null = null;
  let gastoMotivo: string | null = null;
  const gastoPorCampanha: GastoPorCampanha[] = [];

  if (lancamentos === 0) {
    gastoMotivo = "Nenhum gasto lançado para o mês. Lance em Gestão > Investimento.";
  } else if (lancamentos > 500) {
    gastoMotivo = "Há lançamentos demais para ler com segurança; o custo foi omitido.";
  } else {
    const linhas = await selecionar("crc_ad_spend", {
      colunas: "campanha,valor",
      filtros: [
        { coluna: "organization_id", op: "eq", valor: escopo.organizationId },
        { coluna: "mes", op: "eq", valor: janela.mes },
      ],
      limite: lancamentos,
    });
    if (linhas.length !== lancamentos) {
      gastoMotivo = "A leitura do gasto veio incompleta; o custo foi omitido.";
    } else {
      const soma = new Map<string, number>();
      for (const l of linhas) {
        const nome = normalizarCampanha(String(l["campanha"] ?? ""));
        soma.set(nome, (soma.get(nome) ?? 0) + decimal(l["valor"]));
      }
      gastoPorCampanha.push(...[...soma].map(([campanha, valor]) => ({ campanha, valor })));
      gasto = gastoPorCampanha.reduce((t, c) => t + c.valor, 0);
    }
  }

  const campanhas = await rpc("crc_leads_por_campanha", {
    p_organization_id: escopo.organizationId,
    p_de: janela.de,
    p_ate: janela.ate,
  });
  const porCampanha = campanhas.map((l: Linha) => ({
    campanha: String(l["campanha"] ?? "geral"),
    contatos: inteiro(l["quantidade"]),
    responderam: inteiro(l["responderam"]),
  }));

  // Receita: a RPC devolve a grade dos últimos meses; o fechado é o penúltimo.
  const meses = await rpc("crc_receita_por_mes", {
    p_organization_id: escopo.organizationId,
    p_meses: 2,
    p_agora: agora.toISOString(),
  });
  const doMes = meses.find((m: Linha) => String(m["mes"] ?? "").slice(0, 10) === janela.mes);

  return {
    mes: janela.mes,
    janela,
    gasto,
    gastoMotivo,
    gastoPorCampanha,
    contatos: porCampanha.reduce((t, c) => t + c.contatos, 0),
    porCampanha,
    receitaConfirmada: doMes === undefined ? null : decimal(doMes["confirmada"]),
    receitaPotencial: doMes === undefined ? null : decimal(doMes["potencial"]),
  };
}

export async function lerDadosDoCrc(
  escopo: EscopoDoPainel,
  janela: Janela,
  anterior: Janela,
  agora: Date,
): Promise<DadosCrc> {
  const [contatos, contatosAnterior, contatosComPaciente, agendamentos, realizadas, faltas] =
    await Promise.all([
      contarNoEscopo("crc_leads", escopo, noPeriodo("criado_em", janela)),
      contarNoEscopo("crc_leads", escopo, noPeriodo("criado_em", anterior)),
      contarNoEscopo("crc_leads", escopo, [
        ...noPeriodo("criado_em", janela),
        { coluna: "patient_id", op: "not.is", valor: null },
      ]),
      contarNoEscopo("crc_appointments", escopo, [
        ...noPeriodo("inicio_em", janela),
        { coluna: "status", op: "neq", valor: "CANCELLED" },
      ]),
      contarNoEscopo("crc_appointments", escopo, [
        ...noPeriodo("inicio_em", janela),
        { coluna: "status", op: "eq", valor: "COMPLETED" },
      ]),
      contarNoEscopo("crc_appointments", escopo, [
        ...noPeriodo("inicio_em", janela),
        { coluna: "status", op: "eq", valor: "MISSED" },
      ]),
    ]);

  let porCampanha: ContatosPorCampanha[] | null = null;
  let eventosDeFunil: DadosCrc["eventosDeFunil"] = null;
  let mesFechado: BlocoDoMesFechado | null = null;

  if (escopo.escopoCompleto) {
    const [campanhas, eventos] = await Promise.all([
      rpc("crc_leads_por_campanha", {
        p_organization_id: escopo.organizationId,
        p_de: janela.de,
        p_ate: janela.ate,
      }),
      rpc("crc_funil_do_periodo", {
        p_organization_id: escopo.organizationId,
        p_de: janela.de,
        p_ate: janela.ate,
      }),
    ]);
    porCampanha = campanhas.map((l: Linha) => ({
      campanha: String(l["campanha"] ?? "geral"),
      contatos: inteiro(l["quantidade"]),
      responderam: inteiro(l["responderam"]),
    }));
    const porEtapa = new Map(
      eventos.map((e: Linha) => [String(e["etapa"] ?? ""), inteiro(e["quantidade"])]),
    );
    eventosDeFunil = ETAPAS_COM_EMISSOR.map((etapa) => ({
      etapa,
      quantidade: porEtapa.get(etapa) ?? 0,
    }));

    if (escopo.podeVerFinanceiro) mesFechado = await lerMesFechado(escopo, agora);
  }

  // Por clínica: contagem exata, uma ida por unidade (são poucas).
  let porClinica: DadosCrc["porClinica"] = null;
  let contatosSemClinica: number | null = null;

  if (escopo.clinicIds.length > 1 || (escopo.escopoCompleto && escopo.clinicIds.length > 0)) {
    const nomes = await selecionar("crc_clinics", {
      colunas: "id,nome",
      filtros: [
        { coluna: "organization_id", op: "eq", valor: escopo.organizationId },
        { coluna: "id", op: "in", valor: [...escopo.clinicIds] },
      ],
      limite: escopo.clinicIds.length,
    });
    porClinica = await Promise.all(
      nomes.map(async (c: Linha) => ({
        clinicaId: String(c["id"] ?? ""),
        rotulo: String(c["nome"] ?? "Unidade"),
        contatos: await contar("crc_leads", [
          { coluna: "organization_id", op: "eq", valor: escopo.organizationId },
          { coluna: "clinic_id", op: "eq", valor: String(c["id"] ?? "") },
          ...noPeriodo("criado_em", janela),
        ]),
      })),
    );
    if (escopo.escopoCompleto) {
      contatosSemClinica = await contar("crc_leads", [
        { coluna: "organization_id", op: "eq", valor: escopo.organizationId },
        { coluna: "clinic_id", op: "is", valor: null },
        ...noPeriodo("criado_em", janela),
      ]);
    }
  }

  return {
    janela,
    janelaAnterior: anterior,
    escopoCompleto: escopo.escopoCompleto,
    contatos,
    contatosAnterior,
    contatosComPaciente,
    agendamentos,
    consultasRealizadas: realizadas,
    faltas,
    porCampanha,
    eventosDeFunil,
    porClinica,
    contatosSemClinica,
    mesFechado,
  };
}

/** As clínicas que o usuário alcança, para o filtro da tela. Só id e nome da unidade. */
export async function clinicasDoEscopo(
  organizationId: string,
  clinicIds: readonly string[],
): Promise<{ id: string; rotulo: string }[]> {
  if (clinicIds.length === 0) return [];
  const linhas = await selecionar("crc_clinics", {
    colunas: "id,nome",
    filtros: [
      { coluna: "organization_id", op: "eq", valor: organizationId },
      { coluna: "id", op: "in", valor: [...clinicIds] },
    ],
    ordenar: [{ coluna: "nome", ascendente: true }],
    limite: clinicIds.length,
  });
  return linhas.map((c: Linha) => ({
    id: String(c["id"] ?? ""),
    rotulo: String(c["nome"] ?? "Unidade"),
  }));
}

/** Total de clínicas da organização: decide se o usuário tem escopo completo. */
export async function contarClinicasDaOrganizacao(organizationId: string): Promise<number> {
  return contar("crc_clinics", [{ coluna: "organization_id", op: "eq", valor: organizationId }]);
}
