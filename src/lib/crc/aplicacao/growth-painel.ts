/**
 * Growth: o orquestrador do painel.
 *
 * ============================================================================
 *  O QUE ESTE ARQUIVO FAZ: roda os oito adaptadores EM PARALELO, isola a falha
 *  de cada um (`Promise.allSettled` + `executarAdaptador`, que nunca lança) e
 *  monta o `PainelGrowth` — o ÚNICO objeto que sai do servidor.
 *
 *  PRIVACIDADE POR CONSTRUÇÃO. O painel é montado campo a campo, e nada do que
 *  o adaptador do CRC leu é copiado por espalhamento (`...dados`): só contagens
 *  e somas, passando pela supressão de células com menos de 5 casos. Não há
 *  nome, telefone, e-mail, patient_id, mensagem, procedimento, gclid, fbclid,
 *  utm_term nem landing_page em nenhum lugar do tipo. O teste
 *  `growth-privacidade.test.ts` varre o JSON em busca disso.
 *
 *  PERMISSÃO. Quem chega aqui já tem `ver_analytics_gerencial`. Custo, gasto,
 *  ROAS e receita só entram com `podeVerFinanceiro` — marketing vê funil e
 *  aquisição, não dinheiro. O bloco financeiro nem é LIDO sem a permissão.
 *
 *  CACHE. Um mapa em memória com TTL curto (60 s) por organização + escopo +
 *  período. Sem persistência: reiniciar o servidor o esvazia. Existe para que
 *  três pessoas abrindo a tela não façam três rodadas de consultas.
 *
 *  Sem relógio global: `agora` entra por parâmetro.
 * ============================================================================
 */
import {
  compararJanelas,
  DEFINICOES_PROVISORIAS,
  ETAPAS_DO_FUNIL,
  FUSO_DO_PAINEL,
  janelaAnterior,
  janelaDosUltimosDias,
  JANELA_DE_ATRIBUICAO_DIAS,
  medidaDisponivel,
  medidaIndisponivel,
  naJanela,
  ORIGEM_DESCONHECIDA,
  rotuloDaCampanha,
  type Cobertura,
  type Janela,
  type Medida,
  type PeriodoEmDias,
  type SituacaoDaEtapa,
} from "../dominio/growth-funil";
import {
  custoPorAcao,
  custoPorLead,
  custoPorPacienteNovo,
  exibirMedida,
  formatarBrl,
  retornoSobreGasto,
  type EntradaDeCusto,
} from "../dominio/growth-custos";
import {
  suprimirCelulas,
  suprimirContagem,
  LIMITE_DE_SUPRESSAO,
  type CelulaSaida,
} from "../dominio/growth-supressao";
import {
  executarAdaptador,
  type Adaptador,
  type AdaptadorResultado,
  type ContextoDeLeitura,
  type EstadoDaFonte,
  type IdDaFonte,
  type OpcoesDeExecucao,
} from "../growth/contrato";
import { adaptadorAds } from "../growth/adaptadores/ads";
import { adaptadorAeo, type DadosAeo } from "../growth/adaptadores/aeo";
import { adaptadorConcorrencia, type DadosConcorrencia } from "../growth/adaptadores/concorrencia";
import { adaptadorCrc } from "../growth/adaptadores/crc";
import type { DadosExternos } from "../growth/adaptadores/externo";
import { adaptadorGa4 } from "../growth/adaptadores/ga4";
import { adaptadorGbp } from "../growth/adaptadores/gbp";
import { adaptadorGsc } from "../growth/adaptadores/gsc";
import { adaptadorPerformance, type DadosPerformance } from "../growth/adaptadores/performance";

import type { DadosCrc } from "./growth-funil";

/* -------------------------------------------------------------------------- */
/* O que sai do servidor                                                      */
/* -------------------------------------------------------------------------- */

export type KpiGrowth = {
  id: string;
  rotulo: string;
  /** Texto pronto: o número formatado, "menos de 5" ou "Indisponível". */
  exibicao: string;
  disponivel: boolean;
  /** Por que não há número. Sempre preenchido quando `disponivel` é falso. */
  motivo: string | null;
  nota: string | null;
};

export type FonteGrowth = {
  fonte: IdDaFonte;
  rotulo: string;
  escopo: string;
  estado: EstadoDaFonte;
  aviso: string | null;
  proximoPasso: string | null;
  responsavel: string | null;
  coletadoEm: string;
  versaoMetrica: string;
};

export type EtapaGrowth = {
  id: string;
  rotulo: string;
  fonte: "ga4" | "site" | "crc";
  situacao: SituacaoDaEtapa;
  definicao: string;
  exibicao: string;
  disponivel: boolean;
  motivo: string | null;
};

export type CelulaGrowth = Pick<
  CelulaSaida,
  "chave" | "valor" | "suprimida" | "motivo" | "exibicao"
>;

export type LinhaDeCusto = {
  campanha: string;
  gasto: string;
  contatos: string;
  custoPorContato: string;
  motivoDoCusto: string | null;
};

export type BlocoDeCusto = {
  /** `AAAA-MM-01`: o mês FECHADO sobre o qual tudo foi calculado. */
  mes: string;
  gasto: KpiGrowth;
  custoPorContato: KpiGrowth;
  custoPorAcaoNomeada: KpiGrowth;
  custoPorPacienteNovo: KpiGrowth;
  retornoSobreGasto: KpiGrowth;
  receitaConfirmadaDoMes: KpiGrowth;
  receitaPotencialDoMes: KpiGrowth;
  porCampanha: LinhaDeCusto[];
};

export type PainelGrowth = {
  geradoEm: string;
  fuso: typeof FUSO_DO_PAINEL;
  periodo: { dias: PeriodoEmDias; de: string; ate: string; primeiroDia: string; ultimoDia: string };
  /** O que a tela precisa para o filtro de unidade. */
  clinica: { selecionada: string | null; opcoes: { id: string; rotulo: string }[] };
  escopoCompleto: boolean;
  podeVerFinanceiro: boolean;
  janelaDeAtribuicaoDias: number;
  rotuloDaMedida: string;
  definicoesProvisorias: { termo: string; texto: string }[];
  visaoGeral: { kpis: KpiGrowth[] };
  aquisicao: {
    porCampanha: CelulaGrowth[] | null;
    totalDeContatos: number | null;
    totalSuprimido: boolean;
    porClinica: CelulaGrowth[] | null;
    origemDesconhecida: string;
    motivoIndisponivel: string | null;
  };
  funil: { etapas: EtapaGrowth[]; eventosDeOportunidade: KpiGrowth[]; escondidas: string[] };
  custos: BlocoDeCusto | null;
  seo: { fonte: FonteGrowth; metricas: { id: string; rotulo: string; valor: number }[] };
  seoLocal: { fonte: FonteGrowth; metricas: { id: string; rotulo: string; valor: number }[] };
  aeo: { fonte: FonteGrowth; dados: DadosAeo | null };
  concorrencia: { fonte: FonteGrowth; dados: DadosConcorrencia | null };
  performance: { fonte: FonteGrowth; dados: DadosPerformance | null };
  operacao: { fontes: FonteGrowth[] };
};

/* -------------------------------------------------------------------------- */
/* Entrada                                                                    */
/* -------------------------------------------------------------------------- */

export type EntradaDoPainel = {
  organizationId: string;
  /** Clínicas do usuário (admin: todas). */
  clinicIds: readonly string[];
  /** Quantas clínicas a organização tem: decide se o acesso é completo. */
  totalDeClinicas: number;
  /** Rótulos das clínicas alcançadas, para o filtro. */
  clinicas: readonly { id: string; rotulo: string }[];
  /** A unidade escolhida na tela, ou `null` para todas as alcançadas. */
  clinicaId: string | null;
  podeVerFinanceiro: boolean;
  periodo: PeriodoEmDias;
  agora: Date;
  ambiente?: (nome: string) => string | undefined;
};

export type AdaptadoresDoPainel = {
  crc: Adaptador<DadosCrc>;
  gsc: Adaptador<DadosExternos>;
  ga4: Adaptador<DadosExternos>;
  gbp: Adaptador<DadosExternos>;
  ads: Adaptador<DadosExternos>;
  aeo: Adaptador<DadosAeo>;
  concorrencia: Adaptador<DadosConcorrencia>;
  performance: Adaptador<DadosPerformance>;
};

export function adaptadoresPadrao(): AdaptadoresDoPainel {
  return {
    crc: adaptadorCrc(),
    gsc: adaptadorGsc(),
    ga4: adaptadorGa4(),
    gbp: adaptadorGbp(),
    ads: adaptadorAds(),
    aeo: adaptadorAeo(),
    concorrencia: adaptadorConcorrencia(),
    performance: adaptadorPerformance(),
  };
}

const ROTULO_DAS_FONTES: Record<IdDaFonte, { rotulo: string; escopo: string }> = {
  crc: {
    rotulo: "CRC (banco da clínica)",
    escopo: "Leitura ao vivo: contagens e somas, sem dado de paciente.",
  },
  gsc: { rotulo: "Google Search Console", escopo: "Cliques, impressões e posição no Google." },
  ga4: { rotulo: "Google Analytics 4", escopo: "Sessões e eventos do site (generate_lead)." },
  gbp: { rotulo: "Perfil da Empresa no Google", escopo: "Ligações, rotas e cliques do perfil." },
  ads: { rotulo: "Google Ads", escopo: "Gasto e conversões da conta de anúncios." },
  aeo: { rotulo: "AEO (IA responde)", escopo: "Retrato do build do monitor de respostas de IA." },
  concorrencia: { rotulo: "Concorrência", escopo: "Retrato do build dos sites de concorrentes." },
  performance: {
    rotulo: "Performance do site",
    escopo: "Laboratório (PageSpeed), não dado de campo.",
  },
};

/* -------------------------------------------------------------------------- */
/* Cache                                                                      */
/* -------------------------------------------------------------------------- */

export const TTL_DO_CACHE_MS = 60_000;
const TETO_DO_CACHE = 40;
const cache = new Map<string, { em: number; painel: PainelGrowth }>();

export function esvaziarCacheDoPainel(): void {
  cache.clear();
}

const chaveDoCache = (e: EntradaDoPainel): string =>
  [
    e.organizationId,
    [...e.clinicIds].sort().join(","),
    e.clinicaId ?? "todas",
    String(e.periodo),
    e.podeVerFinanceiro ? "fin" : "semfin",
  ].join("|");

/* -------------------------------------------------------------------------- */
/* Montagem                                                                   */
/* -------------------------------------------------------------------------- */

const ambienteDoProcesso = (nome: string): string | undefined => {
  const raiz = globalThis as { process?: { env?: Record<string, string | undefined> } };
  return raiz.process?.env?.[nome];
};

function comoFonte<T>(r: AdaptadorResultado<T>): FonteGrowth {
  const rot = ROTULO_DAS_FONTES[r.fonte];
  return {
    fonte: r.fonte,
    rotulo: rot.rotulo,
    escopo: rot.escopo,
    estado: r.estado,
    aviso: r.aviso,
    proximoPasso: r.proximoPasso,
    responsavel: r.responsavel,
    coletadoEm: r.coletadoEm,
    versaoMetrica: r.versaoMetrica,
  };
}

/** Quando o `Promise.allSettled` recusa (não deveria), a fonte vira `erro`, e o painel segue. */
function resultadoDeFalha<T>(
  adaptador: Adaptador<T>,
  contexto: ContextoDeLeitura,
): AdaptadorResultado<T> {
  return {
    fonte: adaptador.fonte,
    estado: "erro",
    dados: null,
    coletadoEm: contexto.agora.toISOString(),
    periodo: contexto.periodo,
    versaoMetrica: adaptador.versaoMetrica,
    aviso: "A leitura desta fonte falhou.",
    proximoPasso: adaptador.proximoPasso,
    responsavel: adaptador.responsavel,
  };
}

const kpiDeContagem = (
  id: string,
  rotulo: string,
  valor: number,
  nota: string | null,
): KpiGrowth => {
  const s = suprimirContagem(valor);
  return {
    id,
    rotulo,
    exibicao: s.exibicao,
    disponivel: s.valor !== null,
    motivo:
      s.valor === null
        ? `Menos de ${String(LIMITE_DE_SUPRESSAO)} casos: o número é ocultado por privacidade.`
        : null,
    nota,
  };
};

const kpiIndisponivel = (id: string, rotulo: string, motivo: string): KpiGrowth => ({
  id,
  rotulo,
  exibicao: "Indisponível",
  disponivel: false,
  motivo,
  nota: null,
});

function kpiDeMedida(
  id: string,
  rotulo: string,
  medida: Medida,
  tipo: "brl" | "razao" | "contagem",
  nota: string | null = null,
): KpiGrowth {
  return {
    id,
    rotulo,
    exibicao: exibirMedida(medida, tipo),
    disponivel: medida.estado === "disponivel",
    motivo: medida.motivo,
    nota,
  };
}

const celula = (c: CelulaSaida): CelulaGrowth => ({
  chave: c.chave,
  valor: c.valor,
  suprimida: c.suprimida,
  motivo: c.motivo,
  exibicao: c.exibicao,
});

/** Junta campanhas que caem no mesmo rótulo (ex.: "geral" e vazio). */
function agruparPorRotulo(itens: readonly { campanha: string; contatos: number }[]) {
  const mapa = new Map<string, number>();
  for (const i of itens) {
    const r = rotuloDaCampanha(i.campanha);
    mapa.set(r, (mapa.get(r) ?? 0) + i.contatos);
  }
  return [...mapa]
    .map(([chave, valor]) => ({ chave, valor }))
    .sort((a, b) => b.valor - a.valor || a.chave.localeCompare(b.chave, "pt-BR"));
}

function blocoDeCusto(crc: DadosCrc, bloco: NonNullable<DadosCrc["mesFechado"]>): BlocoDeCusto {
  const cobertura: Cobertura = {
    escopo: "Gasto lançado à mão (crc_ad_spend) e contatos registrados no CRC no mês fechado.",
    limite:
      "Gasto vem de lançamento manual mensal; contatos de WhatsApp direto só entram se a recepção registrar.",
  };
  const janela = naJanela(bloco.janela);
  const entrada: EntradaDeCusto = { gasto: bloco.gasto, janela, cobertura };

  // Contato pequeno demais: o custo revelaria a contagem (gasto ÷ CPL).
  // A supressão por campanha vale também para o total: gasto ÷ CPL devolveria o
  // número de contatos, e subtraindo as campanhas visíveis sairia a oculta.
  const celulasDeContatos = [
    ...new Map(bloco.porCampanha.map((c) => [rotuloDaCampanha(c.campanha), 0] as const)).keys(),
  ].map((chave) => ({
    chave,
    valor: bloco.porCampanha
      .filter((c) => rotuloDaCampanha(c.campanha) === chave)
      .reduce((t, c) => t + c.contatos, 0),
  }));
  const supressaoDeContatos = suprimirCelulas(celulasDeContatos);
  const cpl =
    supressaoDeContatos.total === null && bloco.contatos > 0
      ? medidaIndisponivel(
          `Poucos contatos no mês (menos de ${String(LIMITE_DE_SUPRESSAO)} em alguma campanha ou no total): o custo é ocultado por privacidade.`,
          janela,
          cobertura,
          "BRL",
        )
      : custoPorLead(entrada, bloco.contatos);

  const gastoMedida =
    bloco.gasto === null
      ? medidaIndisponivel(bloco.gastoMotivo ?? "Gasto indisponível.", janela, cobertura, "BRL")
      : medidaDisponivel(bloco.gasto, janela, cobertura, "BRL");

  const cpa = custoPorAcao(entrada, {
    nome: "Avaliação agendada vinda de anúncio",
    quantidade: null,
  });
  const cpp = custoPorPacienteNovo(entrada, null);
  // Receita de TODAS as origens não é receita de anúncio: sem atribuição, o ROAS não existe.
  const roas = retornoSobreGasto(entrada, null);
  const roasSemAtribuicao: Medida =
    roas.estado === "indisponivel" && bloco.gasto !== null && bloco.gasto > 0
      ? medidaIndisponivel(
          "Sem atribuição de receita a anúncios nesta fase: a receita confirmada do mês é de todas as origens, e dividi-la pelo gasto seria enganoso.",
          janela,
          cobertura,
        )
      : roas;

  const receitaConf =
    bloco.receitaConfirmada === null
      ? medidaIndisponivel("Receita do mês indisponível.", janela, cobertura, "BRL")
      : medidaDisponivel(bloco.receitaConfirmada, janela, cobertura, "BRL");
  const receitaPot =
    bloco.receitaPotencial === null
      ? medidaIndisponivel("Valor potencial do mês indisponível.", janela, cobertura, "BRL")
      : medidaDisponivel(bloco.receitaPotencial, janela, cobertura, "BRL");

  const gastoPorNome = new Map(bloco.gastoPorCampanha.map((g) => [g.campanha, g.valor]));
  const contatosPorNome = new Map(bloco.porCampanha.map((c) => [c.campanha, c.contatos]));
  const nomes = [...new Set([...gastoPorNome.keys(), ...contatosPorNome.keys()])];

  const porCampanha: LinhaDeCusto[] = nomes
    .map((nome) => {
      const gasto = gastoPorNome.get(nome) ?? null;
      const contatos = contatosPorNome.get(nome) ?? 0;
      const cel = supressaoDeContatos.celulas.find((c) => c.chave === rotuloDaCampanha(nome));
      const sup =
        cel === undefined
          ? suprimirContagem(contatos)
          : { valor: cel.valor, exibicao: cel.exibicao };
      let custo = "Indisponível";
      let motivo: string | null = null;
      if (sup.valor === null) {
        motivo = "Poucos contatos nesta campanha: custo ocultado por privacidade.";
      } else {
        const m = custoPorLead({ gasto, janela, cobertura }, sup.valor);
        custo = exibirMedida(m, "brl");
        motivo = m.motivo;
      }
      return {
        campanha: rotuloDaCampanha(nome),
        gasto: gasto === null ? "Sem gasto lançado" : formatarBrl(gasto),
        contatos: sup.exibicao,
        custoPorContato: custo,
        motivoDoCusto: motivo,
        _ordem: gasto ?? 0,
      };
    })
    .sort((a, b) => b._ordem - a._ordem || a.campanha.localeCompare(b.campanha, "pt-BR"))
    .map(({ _ordem: _o, ...resto }) => resto);

  return {
    mes: bloco.mes,
    gasto: kpiDeMedida(
      "gasto",
      "Gasto lançado no mês",
      gastoMedida,
      "brl",
      "Lançamento manual, por mês.",
    ),
    custoPorContato: kpiDeMedida(
      "cpl",
      "Custo por contato (CPL)",
      cpl,
      "brl",
      "Gasto ÷ contatos no CRC.",
    ),
    custoPorAcaoNomeada: kpiDeMedida(
      "cpa",
      "Custo por avaliação agendada vinda de anúncio (CPA)",
      cpa,
      "brl",
      "Só existe para uma ação nomeada.",
    ),
    custoPorPacienteNovo: kpiDeMedida(
      "custo_paciente_novo",
      "Custo por paciente novo",
      cpp,
      "brl",
      "Definição provisória: aguarda aprovação.",
    ),
    retornoSobreGasto: kpiDeMedida(
      "roas",
      "Retorno sobre o gasto (ROAS)",
      roasSemAtribuicao,
      "razao",
    ),
    receitaConfirmadaDoMes: kpiDeMedida(
      "receita_confirmada",
      "Receita confirmada do mês (todas as origens)",
      receitaConf,
      "brl",
      "Não é receita de anúncio.",
    ),
    receitaPotencialDoMes: kpiDeMedida(
      "receita_potencial",
      "Valor potencial do mês (nunca somado à receita confirmada)",
      receitaPot,
      "brl",
    ),
    porCampanha,
  };
}

function montarEtapas(
  crc: DadosCrc | null,
  ga4Disponivel: boolean,
): { etapas: EtapaGrowth[]; escondidas: string[] } {
  const escondidas: string[] = [];
  const etapas: EtapaGrowth[] = [];

  for (const e of ETAPAS_DO_FUNIL) {
    if (e.situacao === "sem_emissor") {
      escondidas.push(e.definicao);
      continue;
    }
    if (e.id === "receita") continue; // vive no bloco de custos, sob `ver_financeiro`.

    let exibicao = "Indisponível";
    let disponivel = false;
    let motivo: string | null = null;

    if (e.fonte === "crc") {
      if (crc === null) {
        motivo = "O CRC não respondeu ou não há dados no período.";
      } else {
        const valor =
          e.id === "contato_recebido"
            ? crc.contatos
            : e.id === "paciente_vinculado"
              ? crc.contatosComPaciente
              : e.id === "agendamento"
                ? crc.agendamentos
                : crc.consultasRealizadas;
        const s = suprimirContagem(valor);
        exibicao = s.exibicao;
        disponivel = s.valor !== null;
        motivo = disponivel
          ? null
          : `Menos de ${String(LIMITE_DE_SUPRESSAO)} casos: ocultado por privacidade.`;
      }
    } else {
      motivo = ga4Disponivel
        ? "O conector do GA4 ainda não foi implementado."
        : "GA4 sem credenciais de servidor: o CRC não enxerga sessões nem cliques.";
    }

    etapas.push({
      id: e.id,
      rotulo: e.rotulo,
      fonte: e.fonte,
      situacao: e.situacao,
      definicao: e.definicao,
      exibicao,
      disponivel,
      motivo,
    });
  }
  return { etapas, escondidas };
}

/**
 * Monta o painel. NUNCA lança por causa de uma fonte: o que falhar vira
 * `erro` naquela fonte e o resto continua.
 */
export async function montarPainelGrowth(
  entrada: EntradaDoPainel,
  adaptadores: AdaptadoresDoPainel = adaptadoresPadrao(),
  opcoes: OpcoesDeExecucao = {},
): Promise<PainelGrowth> {
  const chave = chaveDoCache(entrada);
  const guardado = cache.get(chave);
  if (guardado !== undefined && entrada.agora.getTime() - guardado.em < TTL_DO_CACHE_MS) {
    return guardado.painel;
  }

  // A unidade escolhida só vale se o usuário a alcança.
  const clinicaEscolhida =
    entrada.clinicaId !== null && entrada.clinicIds.includes(entrada.clinicaId)
      ? entrada.clinicaId
      : null;
  const clinicIds = clinicaEscolhida === null ? entrada.clinicIds : [clinicaEscolhida];
  const escopoCompleto =
    clinicaEscolhida === null && entrada.clinicIds.length >= entrada.totalDeClinicas;

  const janela: Janela = janelaDosUltimosDias(entrada.periodo, entrada.agora);
  const anterior = janelaAnterior(janela);

  const contexto: ContextoDeLeitura = {
    organizationId: entrada.organizationId,
    clinicIds,
    escopoCompleto,
    podeVerFinanceiro: entrada.podeVerFinanceiro,
    periodo: { de: janela.de, ate: janela.ate, fuso: FUSO_DO_PAINEL },
    janela,
    janelaAnterior: anterior,
    agora: entrada.agora,
    ambiente: entrada.ambiente ?? ambienteDoProcesso,
  };

  const executar = <T>(a: Adaptador<T>) => executarAdaptador(a, contexto, opcoes);

  const [crc, gsc, ga4, gbp, ads, aeo, concorrencia, performance] = await Promise.allSettled([
    executar(adaptadores.crc),
    executar(adaptadores.gsc),
    executar(adaptadores.ga4),
    executar(adaptadores.gbp),
    executar(adaptadores.ads),
    executar(adaptadores.aeo),
    executar(adaptadores.concorrencia),
    executar(adaptadores.performance),
  ]);

  const ou = <T>(
    r: PromiseSettledResult<AdaptadorResultado<T>>,
    a: Adaptador<T>,
  ): AdaptadorResultado<T> => (r.status === "fulfilled" ? r.value : resultadoDeFalha(a, contexto));

  const rCrc = ou(crc, adaptadores.crc);
  const rGsc = ou(gsc, adaptadores.gsc);
  const rGa4 = ou(ga4, adaptadores.ga4);
  const rGbp = ou(gbp, adaptadores.gbp);
  const rAds = ou(ads, adaptadores.ads);
  const rAeo = ou(aeo, adaptadores.aeo);
  const rConc = ou(concorrencia, adaptadores.concorrencia);
  const rPerf = ou(performance, adaptadores.performance);

  const d = rCrc.dados;

  /* ---------------------------- visão geral ---------------------------- */
  const kpis: KpiGrowth[] = [];
  if (d === null) {
    kpis.push(
      kpiIndisponivel(
        "contatos",
        "Contatos recebidos no CRC",
        rCrc.aviso ?? "O CRC não respondeu.",
      ),
    );
  } else {
    kpis.push(
      kpiDeContagem(
        "contatos",
        "Contatos recebidos no CRC",
        d.contatos,
        `Eventos no período (${String(janela.dias)} dias), não coorte.`,
      ),
    );

    // Variação: só entre janelas da MESMA duração, e só se nenhuma das duas
    // pontas estiver oculta (a variação revelaria a ponta escondida).
    const m = (n: number): Medida =>
      medidaDisponivel(n, naJanela(janela), { escopo: "contatos no CRC", limite: null });
    const comp =
      suprimirContagem(d.contatos).valor === null ||
      suprimirContagem(d.contatosAnterior).valor === null
        ? ({ estado: "indisponivel", motivo: "Um dos períodos tem menos de 5 casos." } as const)
        : compararJanelas(m(d.contatos), m(d.contatosAnterior), janela.dias, anterior.dias);
    kpis.push(
      comp.estado === "disponivel"
        ? {
            id: "variacao_contatos",
            rotulo: `Variação de contatos vs. ${String(anterior.dias)} dias anteriores`,
            exibicao: `${comp.variacaoPct > 0 ? "+" : ""}${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(comp.variacaoPct)}%`,
            disponivel: true,
            motivo: null,
            nota: "Mesma duração nos dois períodos.",
          }
        : kpiIndisponivel(
            "variacao_contatos",
            "Variação de contatos vs. período anterior",
            comp.motivo,
          ),
    );

    kpis.push(
      kpiDeContagem(
        "agendamentos",
        "Agendamentos no período (definição provisória)",
        d.agendamentos,
        "Consultas com início no período, todas as origens; exclui canceladas.",
      ),
      kpiDeContagem(
        "realizadas",
        "Consultas realizadas (definição provisória)",
        d.consultasRealizadas,
        "Status COMPLETED, todas as origens.",
      ),
      kpiDeContagem("faltas", "Faltas no período", d.faltas, "Status MISSED."),
    );
  }

  /* ----------------------------- aquisição ----------------------------- */
  let porCampanha: CelulaGrowth[] | null = null;
  let totalDeContatos: number | null = null;
  let totalSuprimido = false;
  let porClinica: CelulaGrowth[] | null = null;
  let motivoIndisponivel: string | null = null;

  if (d === null) {
    motivoIndisponivel = rCrc.aviso ?? "O CRC não respondeu.";
  } else if (d.porCampanha === null) {
    motivoIndisponivel =
      "A quebra por campanha existe só para a organização inteira. Com uma unidade escolhida ou acesso restrito, ela não é mostrada para não revelar números de outras unidades.";
  } else {
    const r = suprimirCelulas(agruparPorRotulo(d.porCampanha));
    porCampanha = r.celulas.map(celula);
    totalDeContatos = r.total;
    totalSuprimido = r.totalSuprimido;
  }

  if (d !== null && d.porClinica !== null) {
    const cel = d.porClinica.map((c) => ({ chave: c.rotulo, valor: c.contatos }));
    if (d.contatosSemClinica !== null) {
      cel.push({ chave: "Sem unidade definida", valor: d.contatosSemClinica });
    }
    porClinica = suprimirCelulas(cel).celulas.map(celula);
  }

  /* ------------------------------- funil ------------------------------- */
  const { etapas, escondidas } = montarEtapas(d, rGa4.estado === "conectado");
  const eventosDeOportunidade: KpiGrowth[] =
    d === null || d.eventosDeFunil === null
      ? []
      : d.eventosDeFunil.map((e) =>
          kpiDeContagem(
            e.etapa,
            e.etapa === "oportunidade_criada"
              ? "Oportunidades criadas"
              : e.etapa === "consulta_recuperada"
                ? "Consultas recuperadas"
                : "Oportunidades ganhas",
            e.quantidade,
            "Eventos de oportunidade no CRC, contados em eventos (não em pessoas).",
          ),
        );

  /* ------------------------------- custos ------------------------------ */
  const custos =
    entrada.podeVerFinanceiro && d !== null && d.mesFechado !== null
      ? blocoDeCusto(d, d.mesFechado)
      : null;

  const metricas = (r: AdaptadorResultado<DadosExternos>) =>
    r.dados === null
      ? []
      : r.dados.metricas.map((m) => ({ id: m.id, rotulo: m.rotulo, valor: m.valor }));

  const painel: PainelGrowth = {
    geradoEm: entrada.agora.toISOString(),
    fuso: FUSO_DO_PAINEL,
    periodo: {
      dias: entrada.periodo,
      de: janela.de,
      ate: janela.ate,
      primeiroDia: janela.primeiroDia,
      ultimoDia: janela.ultimoDia,
    },
    clinica: {
      selecionada: clinicaEscolhida,
      opcoes: entrada.clinicas.map((c) => ({ id: c.id, rotulo: c.rotulo })),
    },
    escopoCompleto,
    podeVerFinanceiro: entrada.podeVerFinanceiro,
    janelaDeAtribuicaoDias: JANELA_DE_ATRIBUICAO_DIAS,
    rotuloDaMedida: "Eventos no período (não é coorte)",
    definicoesProvisorias: DEFINICOES_PROVISORIAS.map((x) => ({ termo: x.termo, texto: x.texto })),
    visaoGeral: { kpis },
    aquisicao: {
      porCampanha,
      totalDeContatos,
      totalSuprimido,
      porClinica,
      origemDesconhecida: ORIGEM_DESCONHECIDA,
      motivoIndisponivel,
    },
    funil: { etapas, eventosDeOportunidade, escondidas },
    custos,
    seo: { fonte: comoFonte(rGsc), metricas: metricas(rGsc) },
    seoLocal: { fonte: comoFonte(rGbp), metricas: metricas(rGbp) },
    aeo: { fonte: comoFonte(rAeo), dados: rAeo.dados },
    concorrencia: { fonte: comoFonte(rConc), dados: rConc.dados },
    performance: { fonte: comoFonte(rPerf), dados: rPerf.dados },
    operacao: {
      fontes: [
        comoFonte(rCrc),
        comoFonte(rGsc),
        comoFonte(rGa4),
        comoFonte(rGbp),
        comoFonte(rAds),
        comoFonte(rAeo),
        comoFonte(rConc),
        comoFonte(rPerf),
      ],
    },
  };

  if (cache.size >= TETO_DO_CACHE) {
    const maisAntiga = [...cache.entries()].sort((a, b) => a[1].em - b[1].em)[0];
    if (maisAntiga !== undefined) cache.delete(maisAntiga[0]);
  }
  cache.set(chave, { em: entrada.agora.getTime(), painel });

  return painel;
}
