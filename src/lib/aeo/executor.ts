/**
 * Executa um plano do monitor AEO. A rede entra por injeção (`consultar`),
 * então o teste cobre aborto por credencial, teto e registro sem sair da
 * máquina. Sem imports com "@/": o script carrega este arquivo pelo Node.
 *
 * Garantias:
 * - UMA linha por consulta tentada, inclusive as que falham (status "erro"),
 *   e uma linha "sem_credencial" por plataforma sem chave: assim o
 *   denominador das métricas é auditável.
 * - 401/403 encerra a plataforma inteira na hora (nada de repetir).
 * - O teto em US$ é por TENTATIVA HTTP, não por consulta: a 1ª tentativa é
 *   reservada antes da chamada e cada nova tentativa (429 com espera) reserva
 *   de novo via `onTentativa`; estourar o teto aborta e encerra a rodada.
 * - 401/403: as consultas que sobrarem daquela plataforma são contadas como
 *   "puladas" (nada de linha inventada: o denominador continua auditável).
 */
import { analisarResposta, normalizarUrl } from "./analisar.ts";
import type { ConcorrenteAnalise, HomonimoAnalise, OpcoesAnalise } from "./analisar.ts";
import { custoPorConsulta } from "./plano.ts";
import type { ItemPlano } from "./plano.ts";
import { PLATAFORMAS, VERSAO_PROMPT, localizacaoDeclarada } from "./plataformas.ts";
import type { IdPlataforma, PlataformaConfig, RespostaBruta } from "./plataformas.ts";
import { ESQUEMA_VERSAO, chaveDoPar } from "./registro.ts";
import type { LinhaConsulta } from "./registro.ts";
import {
  ErroFatalCredencial,
  ErroHttp,
  ErroRede,
  ErroTetoUsd,
  ErroTimeout,
} from "../monitor/http.ts";

export type DepsExecutor = {
  /**
   * `onTentativa(n)` deve ser repassado a `buscarComRetry`: o executor reserva
   * o custo das tentativas 2+ (a 1ª já foi reservada) e lança ErroTetoUsd.
   */
  consultar: (
    item: ItemPlano,
    onTentativa: (numero: number) => void,
  ) => Promise<RespostaBruta & { promptEnviado: string }>;
  gravar: (linha: LinhaConsulta) => void;
  runId: string;
  agora?: () => Date;
  concorrencia: number;
  tetoUsd: number | null;
  concorrentes: readonly ConcorrenteAnalise[];
  homonimos?: readonly HomonimoAnalise[];
  /** Plataformas pedidas que não têm chave: viram uma linha sem_credencial. */
  semChave: readonly IdPlataforma[];
  /** Mensagem de progresso (sem dados sensíveis). */
  aviso?: (m: string) => void;
  /** Modelos efetivos; padrão PLATAFORMAS. */
  configs?: Readonly<Record<IdPlataforma, PlataformaConfig>>;
  /** Conjunto de perguntas da rodada (gravado em cada linha). */
  conjunto?: { nome: string; versaoConjunto: string; recorte?: string };
  opcoesAnalise?: OpcoesAnalise;
  /** Retomada: pares `plataforma|pergunta` já gravados no runId (chaveDoPar). Não se repete (nem se cobra). */
  jaFeitos?: ReadonlySet<string>;
  /** Retomada: gasto estimado já feito no runId; conta para o teto. */
  gastoAnteriorUsd?: number;
  /** Cancelamento limpo: ao abortar, termina a consulta em curso e para. */
  signal?: AbortSignal;
  /**
   * Limitador proativo (intervalo mínimo por plataforma). Só atua se `dormir`
   * for informado (o script passa o real; o teste, um relógio falso).
   */
  dormir?: (ms: number) => Promise<void>;
  agoraMs?: () => number;
  /** Requisições já feitas HOJE por plataforma (para o teto diário). */
  consultasHoje?: Partial<Record<IdPlataforma, number>>;
};

export type ResultadoExecucao = {
  consultasFeitas: number;
  gastoEstimadoUsd: number;
  paradaPor: "teto_usd" | "cancelado" | null;
  abortadas: IdPlataforma[];
  /** Consultas não feitas por plataforma abortada (401/403), por plataforma. */
  puladas: Partial<Record<IdPlataforma, number>>;
  /** Citações gravadas com dominio null (não resolvido), na rodada. */
  citacoesSemDominio: number;
  /** Gasto estimado somando o que a retomada já havia gasto. */
  gastoAcumuladoUsd: number;
  /** Retomada: pares ignorados por já estarem gravados. */
  jaFeitasNaRetomada: number;
  /** Plataformas que bateram o teto diário (o resto delas virou `puladas`). */
  limiteDiario: IdPlataforma[];
};

function linhaBase(
  d: DepsExecutor,
  id: IdPlataforma,
  cfgs: Readonly<Record<IdPlataforma, PlataformaConfig>> = PLATAFORMAS,
): Pick<
  LinhaConsulta,
  | "esquema"
  | "runId"
  | "data"
  | "plataforma"
  | "modeloPedido"
  | "ferramentaBusca"
  | "idioma"
  | "canal"
> {
  const p = cfgs[id];
  return {
    esquema: ESQUEMA_VERSAO,
    runId: d.runId,
    data: (d.agora?.() ?? new Date()).toISOString(),
    plataforma: id,
    modeloPedido: p.modelo,
    ferramentaBusca: p.ferramentaBusca,
    idioma: "pt-BR",
    canal: "api",
  };
}

const VAZIA = {
  marcaMencionada: false,
  marcaPorContato: false,
  recomendada: false,
  siteCitado: false,
  urlsDaJp: [] as string[],
  perfisOficiais: [] as string[],
  concorrentesMencionados: [] as string[],
  urlsConcorrentes: [] as { nome: string; url: string }[],
  homonimoDetectado: false,
  buscaAcionada: null,
  consultasDeBusca: [] as string[],
  marcaNomes: [] as string[],
  evidenciaMencao: null,
  classeEvidencia: null,
  classesSecundarias: [] as string[],
  mencaoPorAlias: false,
  urlsDiretorio: [] as string[],
};

export async function executarPlano(
  itens: readonly ItemPlano[],
  d: DepsExecutor,
): Promise<ResultadoExecucao> {
  const cfgs = d.configs ?? PLATAFORMAS;
  const comum = {
    conjunto: d.conjunto?.nome ?? null,
    versaoConjunto: d.conjunto?.versaoConjunto ?? null,
    recorte: d.conjunto?.recorte ?? null,
    versaoPrompt: VERSAO_PROMPT,
  };
  for (const id of d.semChave) {
    d.gravar({
      ...linhaBase(d, id, cfgs),
      ...comum,
      grupo: null,
      regiao: null,
      modeloRetornado: null,
      localizacaoDeclarada: null,
      pergunta: null,
      tipo: null,
      estagio: null,
      promptEnviado: null,
      status: "sem_credencial",
      erro: `sem ${cfgs[id].chaveEnv} no ambiente`,
      resposta: null,
      citacoes: [],
      ...VAZIA,
    });
  }

  const abortadas = new Set<IdPlataforma>();
  let proximo = 0;
  const gastoAnterior = d.gastoAnteriorUsd ?? 0;
  let gasto = gastoAnterior;
  let feitas = 0;
  let jaFeitas = 0;
  const hoje: Partial<Record<IdPlataforma, number>> = { ...d.consultasHoje };
  const limiteDiario = new Set<IdPlataforma>();
  const proximoLivre: Partial<Record<IdPlataforma, number>> = {};
  let parada: ResultadoExecucao["paradaPor"] = null;
  const puladas: Partial<Record<IdPlataforma, number>> = {};
  let citacoesSemDominio = 0;
  const arred = (x: number) => Math.round(x * 1e6) / 1e6;

  /** Intervalo mínimo entre chamadas da mesma plataforma (vale com concorrência 2). */
  async function aguardarIntervalo(id: IdPlataforma): Promise<void> {
    const minimo = cfgs[id].limites.intervaloMinimoMs;
    if (d.dormir === undefined || minimo <= 0) return;
    const agora = (d.agoraMs ?? Date.now)();
    const vez = Math.max(agora, proximoLivre[id] ?? 0);
    proximoLivre[id] = vez + minimo;
    if (vez > agora) await d.dormir(vez - agora);
  }

  async function trabalhador(): Promise<void> {
    for (;;) {
      if (d.signal?.aborted === true && parada === null) parada = "cancelado";
      if (parada !== null) return;
      const item = itens[proximo++];
      if (item === undefined) return;
      if (d.jaFeitos?.has(chaveDoPar(item.plataforma, item.pergunta.pergunta)) === true) {
        jaFeitas++;
        continue;
      }
      if (abortadas.has(item.plataforma) || limiteDiario.has(item.plataforma)) {
        puladas[item.plataforma] = (puladas[item.plataforma] ?? 0) + 1;
        continue;
      }
      const p = cfgs[item.plataforma];
      const maxDia = p.limites.maximoPorDia;
      if (maxDia !== null && (hoje[item.plataforma] ?? 0) >= maxDia) {
        limiteDiario.add(item.plataforma);
        d.aviso?.(`${item.plataforma}: teto diário de ${String(maxDia)} requisições atingido`);
        puladas[item.plataforma] = (puladas[item.plataforma] ?? 0) + 1;
        continue;
      }
      const custo = custoPorConsulta(p);
      // Reserva o custo ANTES da chamada: com concorrência 2, conferir depois
      // deixaria duas chamadas furarem o teto juntas.
      const reservar = () => {
        if (d.tetoUsd !== null && arred(gasto + custo) > d.tetoUsd) {
          parada = "teto_usd";
          throw new ErroTetoUsd();
        }
        gasto = arred(gasto + custo);
      };
      if (d.tetoUsd !== null && arred(gasto + custo) > d.tetoUsd) {
        parada = "teto_usd";
        return;
      }
      gasto = arred(gasto + custo);
      const q = item.pergunta;
      const base = {
        ...linhaBase(d, item.plataforma, cfgs),
        ...comum,
        grupo: q.grupo ?? null,
        regiao: q.regiao ?? null,
        localizacaoDeclarada: localizacaoDeclarada(p, q.localizada, q.regiao ?? null),
        pergunta: q.pergunta,
        tipo: q.tipo,
        estagio: q.estagio,
      };
      hoje[item.plataforma] = (hoje[item.plataforma] ?? 0) + 1;
      try {
        await aguardarIntervalo(item.plataforma);
        const r = await d.consultar(item, (n) => {
          if (n > 1) reservar();
        });
        feitas++;
        const vazia = r.texto.trim() === "";
        const a = analisarResposta(
          r.texto,
          r.citacoes,
          d.concorrentes,
          d.homonimos,
          d.opcoesAnalise,
        );
        d.gravar({
          ...base,
          modeloRetornado: r.modeloRetornado ?? null,
          promptEnviado: r.promptEnviado,
          status: vazia ? "erro" : "ok",
          erro: vazia ? "resposta_vazia" : null,
          resposta: r.texto,
          citacoes: r.citacoes.map((c) => {
            // undefined = deduzir do URL; null = não resolvido (fica null).
            const dominio = c.dominio === undefined ? dominioDoUrl(c.url) : c.dominio;
            if (dominio === null) citacoesSemDominio++;
            return { ...c, dominio, urlNormalizada: normalizarUrl(c.url) };
          }),
          buscaAcionada: r.buscaAcionada,
          consultasDeBusca: r.consultasDeBusca,
          marcaNomes: a.marcaNomes,
          evidenciaMencao: a.evidenciaMencao,
          classeEvidencia: a.classeEvidencia,
          classesSecundarias: a.classesSecundarias,
          mencaoPorAlias: a.mencaoPorAlias,
          urlsDiretorio: a.urlsDiretorio,
          marcaMencionada: a.marcaMencionada,
          marcaPorContato: a.marcaPorContato,
          recomendada: a.recomendada,
          siteCitado: a.siteCitado,
          urlsDaJp: a.urlsDaJp,
          perfisOficiais: a.perfisOficiais,
          concorrentesMencionados: a.concorrentesMencionados,
          urlsConcorrentes: a.urlsConcorrentes,
          homonimoDetectado: a.homonimoDetectado,
        });
      } catch (e) {
        feitas++;
        const fatal = e instanceof ErroFatalCredencial;
        if (fatal) {
          abortadas.add(item.plataforma);
          d.aviso?.(`${item.plataforma}: credencial recusada; plataforma encerrada nesta rodada`);
        }
        d.gravar({
          ...base,
          modeloRetornado: null,
          promptEnviado: null,
          status: "erro",
          // Só as nossas classes têm mensagem garantidamente sem segredo; qualquer
          // outro erro (inclusive um Error genérico) vira texto fixo.
          erro:
            e instanceof ErroHttp ||
            e instanceof ErroFatalCredencial ||
            e instanceof ErroTetoUsd ||
            e instanceof ErroTimeout ||
            e instanceof ErroRede
              ? e.message
              : "erro_desconhecido",
          resposta: null,
          citacoes: [],
          ...VAZIA,
        });
      }
    }
  }

  await Promise.all(Array.from({ length: Math.max(1, d.concorrencia) }, () => trabalhador()));
  return {
    consultasFeitas: feitas,
    gastoEstimadoUsd: arred(gasto - gastoAnterior),
    paradaPor: parada,
    abortadas: [...abortadas],
    puladas,
    citacoesSemDominio,
    gastoAcumuladoUsd: gasto,
    jaFeitasNaRetomada: jaFeitas,
    limiteDiario: [...limiteDiario],
  };
}

function dominioDoUrl(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./u, "");
  } catch {
    return null;
  }
}
