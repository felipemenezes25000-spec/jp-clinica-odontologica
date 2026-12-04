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
 * - O teto em US$ é conferido a cada consulta, além do corte do plano.
 */
import { analisarResposta } from "./analisar.ts";
import type { ConcorrenteAnalise, HomonimoAnalise } from "./analisar.ts";
import { custoPorConsulta } from "./plano.ts";
import type { ItemPlano } from "./plano.ts";
import { PLATAFORMAS, localizacaoDeclarada } from "./plataformas.ts";
import type { IdPlataforma, RespostaBruta } from "./plataformas.ts";
import { ESQUEMA_VERSAO } from "./registro.ts";
import type { LinhaConsulta } from "./registro.ts";
import { ErroFatalCredencial, ErroHttp, ErroRede, ErroTimeout } from "../monitor/http.ts";

export type DepsExecutor = {
  consultar: (item: ItemPlano) => Promise<RespostaBruta & { promptEnviado: string }>;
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

  async function trabalhador(): Promise<void> {
    for (;;) {
      if (parada !== null) return;
      const item = itens[proximo++];
      if (item === undefined) return;
      if (abortadas.has(item.plataforma)) continue;
      const p = PLATAFORMAS[item.plataforma];
      const custo = custoPorConsulta(p);
      // Reserva o custo ANTES da chamada: com concorrência 2, conferir depois
      // deixaria duas chamadas furarem o teto juntas.
      if (d.tetoUsd !== null && Math.round((gasto + custo) * 1e6) / 1e6 > d.tetoUsd) {
        parada = "teto_usd";
        return;
      }
      gasto = Math.round((gasto + custo) * 1e6) / 1e6;
      const q = item.pergunta;
      const base = {
        ...linhaBase(d, item.plataforma),
        localizacaoDeclarada: localizacaoDeclarada(p, q.localizada),
        pergunta: q.pergunta,
        tipo: q.tipo,
        estagio: q.estagio,
      };
      try {
        const r = await d.consultar(item);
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
          citacoes: r.citacoes.map((c) => ({ ...c, dominio: c.dominio ?? dominioDoUrl(c.url) })),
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
  };
}

function dominioDoUrl(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./u, "");
  } catch {
    return null;
  }
}
