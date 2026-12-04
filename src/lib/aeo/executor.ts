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
import { analisarResposta } from "./analisar.ts";
import type { ConcorrenteAnalise, HomonimoAnalise } from "./analisar.ts";
import { custoPorConsulta } from "./plano.ts";
import type { ItemPlano } from "./plano.ts";
import { PLATAFORMAS, localizacaoDeclarada } from "./plataformas.ts";
import type { IdPlataforma, RespostaBruta } from "./plataformas.ts";
import { ESQUEMA_VERSAO } from "./registro.ts";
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
};

export type ResultadoExecucao = {
  consultasFeitas: number;
  gastoEstimadoUsd: number;
  paradaPor: "teto_usd" | null;
  abortadas: IdPlataforma[];
  /** Consultas não feitas por plataforma abortada (401/403), por plataforma. */
  puladas: Partial<Record<IdPlataforma, number>>;
  /** Citações gravadas com dominio null (não resolvido), na rodada. */
  citacoesSemDominio: number;
};

function linhaBase(
  d: DepsExecutor,
  id: IdPlataforma,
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
  const p = PLATAFORMAS[id];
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
};

export async function executarPlano(
  itens: readonly ItemPlano[],
  d: DepsExecutor,
): Promise<ResultadoExecucao> {
  for (const id of d.semChave) {
    d.gravar({
      ...linhaBase(d, id),
      modeloRetornado: null,
      localizacaoDeclarada: null,
      pergunta: null,
      tipo: null,
      estagio: null,
      promptEnviado: null,
      status: "sem_credencial",
      erro: `sem ${PLATAFORMAS[id].chaveEnv} no ambiente`,
      resposta: null,
      citacoes: [],
      ...VAZIA,
    });
  }

  const abortadas = new Set<IdPlataforma>();
  let proximo = 0;
  let gasto = 0;
  let feitas = 0;
  let parada: ResultadoExecucao["paradaPor"] = null;
  const puladas: Partial<Record<IdPlataforma, number>> = {};
  let citacoesSemDominio = 0;
  const arred = (x: number) => Math.round(x * 1e6) / 1e6;

  async function trabalhador(): Promise<void> {
    for (;;) {
      if (parada !== null) return;
      const item = itens[proximo++];
      if (item === undefined) return;
      if (abortadas.has(item.plataforma)) {
        puladas[item.plataforma] = (puladas[item.plataforma] ?? 0) + 1;
        continue;
      }
      const p = PLATAFORMAS[item.plataforma];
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
        ...linhaBase(d, item.plataforma),
        localizacaoDeclarada: localizacaoDeclarada(p, q.localizada),
        pergunta: q.pergunta,
        tipo: q.tipo,
        estagio: q.estagio,
      };
      try {
        const r = await d.consultar(item, (n) => {
          if (n > 1) reservar();
        });
        feitas++;
        const vazia = r.texto.trim() === "";
        const a = analisarResposta(r.texto, r.citacoes, d.concorrentes, d.homonimos);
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
            return { ...c, dominio };
          }),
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
    gastoEstimadoUsd: gasto,
    paradaPor: parada,
    abortadas: [...abortadas],
    puladas,
    citacoesSemDominio,
  };
}

function dominioDoUrl(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./u, "");
  } catch {
    return null;
  }
}
