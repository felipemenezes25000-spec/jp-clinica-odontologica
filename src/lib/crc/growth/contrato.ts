/**
 * O contrato dos adaptadores do painel de Growth.
 *
 * ============================================================================
 *  CADA FONTE (CRC, Search Console, GA4, Perfil da Empresa, Ads, AEO,
 *  concorrência, performance) FALA A MESMA LÍNGUA: um `AdaptadorResultado`
 *  com um de seis estados. A tela e o orquestrador nunca precisam saber como a
 *  fonte funciona por dentro.
 *
 *    conectado        leu, e o dado está dentro do prazo de frescor
 *    sem_credenciais  falta a variável de servidor: não é erro, é pendência
 *    sem_dados        a fonte responde, mas ainda não há nada (zero de verdade
 *                     é `conectado` com contagem 0; "sem dados" é ausência)
 *    parcial          leu uma parte (escopo reduzido, página truncada)
 *    erro             tentou e falhou (timeout, 5xx, resposta inválida)
 *    desatualizado    leu, mas o dado é mais velho que o prazo da fonte
 *
 *  REGRAS DE EXECUÇÃO (`executarAdaptador`):
 *    - NUNCA LANÇA. Qualquer falha vira `erro`.
 *    - TIMEOUT por tentativa; no máximo 2 RETENTATIVAS (3 tentativas), só para
 *      falha de transporte. Resposta inválida não adianta repetir.
 *    - READ-ONLY: um adaptador só lê. Nenhum escreve em banco ou em conta
 *      externa.
 *    - SEGREDO nunca entra no resultado: o resultado só carrega o estado, o
 *      aviso e o dado agregado.
 *
 *  Sem relógio global: o instante vem em `contexto.agora`.
 * ============================================================================
 */
import { FUSO_DO_PAINEL, type Janela } from "../dominio/growth-funil";

import { avaliarFrescor } from "./frescor";

export type IdDaFonte =
  "crc" | "gsc" | "ga4" | "gbp" | "ads" | "aeo" | "concorrencia" | "performance";

export type EstadoDaFonte =
  "conectado" | "sem_credenciais" | "sem_dados" | "parcial" | "erro" | "desatualizado";

export type PeriodoDoResultado = { de: string; ate: string; fuso: typeof FUSO_DO_PAINEL };

export type AdaptadorResultado<T> = {
  fonte: IdDaFonte;
  estado: EstadoDaFonte;
  dados: T | null;
  /** ISO do instante da leitura. */
  coletadoEm: string;
  periodo: PeriodoDoResultado;
  /** Muda quando a definição da métrica muda; números de versões diferentes não se comparam. */
  versaoMetrica: string;
  aviso: string | null;
  proximoPasso: string | null;
  responsavel: string | null;
};

/** O que o adaptador recebe para ler. */
export type ContextoDeLeitura = {
  organizationId: string;
  /** Clínicas que o usuário alcança. */
  clinicIds: readonly string[];
  /** O usuário alcança TODAS as clínicas da organização? */
  escopoCompleto: boolean;
  /** O usuário pode ver custo e receita (`ver_financeiro`)? */
  podeVerFinanceiro: boolean;
  periodo: PeriodoDoResultado;
  /** A janela completa (com dias) e a anterior, de mesma duração. */
  janela: Janela;
  janelaAnterior: Janela;
  agora: Date;
  /** Lê uma variável de ambiente do servidor. Só presença/valor interno; nunca é devolvida. */
  ambiente: (nome: string) => string | undefined;
  signal?: AbortSignal;
};

/** O que um leitor devolve (o executor completa o resto). */
export type Leitura<T> =
  | {
      tipo: "ok";
      dados: T;
      /** Até quando o dado vai (ISO). Alimenta a regra de frescor. */
      dadosAte?: string | null;
      /** Presente = a leitura foi PARCIAL e este é o motivo. */
      parcial?: string;
      /** Aviso informativo que não muda o estado. */
      aviso?: string;
    }
  | { tipo: "sem_credenciais"; faltam?: readonly string[] }
  | { tipo: "sem_dados"; aviso: string };

export type Adaptador<T> = {
  fonte: IdDaFonte;
  versaoMetrica: string;
  responsavel: string;
  /** O que fazer quando não está conectado. */
  proximoPasso: string;
  /** Frescor máximo do dado, em dias; `null` = leitura ao vivo. */
  frescorMaximoEmDias: number | null;
  ler(contexto: ContextoDeLeitura): Promise<Leitura<T>>;
  /** Guarda manual da forma do dado; `false` vira `erro` (sem retentativa). */
  validar?(dados: unknown): dados is T;
};

/** Falha de leitura. `retentavel: false` pula as retentativas. */
export class ErroDeFonte extends Error {
  readonly retentavel: boolean;
  constructor(mensagem: string, retentavel = true) {
    super(mensagem);
    this.name = "ErroDeFonte";
    this.retentavel = retentavel;
  }
}

export type OpcoesDeExecucao = {
  timeoutMs?: number;
  /** Retentativas além da primeira tentativa. Teto absoluto: 2. */
  retentativas?: number;
  /** Espera entre tentativas. Injetável para o teste não dormir. */
  esperar?: (ms: number) => Promise<void>;
};

export const TIMEOUT_PADRAO_MS = 4_000;
export const RETENTATIVAS_MAXIMAS = 2;

const dormir = (ms: number): Promise<void> =>
  new Promise((resolver) => {
    setTimeout(resolver, ms);
  });

function resultadoBase<T>(
  adaptador: Adaptador<T>,
  contexto: ContextoDeLeitura,
): Omit<AdaptadorResultado<T>, "estado" | "dados" | "aviso" | "proximoPasso" | "responsavel"> {
  return {
    fonte: adaptador.fonte,
    coletadoEm: contexto.agora.toISOString(),
    periodo: contexto.periodo,
    versaoMetrica: adaptador.versaoMetrica,
  };
}

/** Uma tentativa, com timeout. Lança em timeout ou falha do leitor. */
async function tentar<T>(adaptador: Adaptador<T>, contexto: ContextoDeLeitura, timeoutMs: number) {
  const controle = new AbortController();
  let relogio: ReturnType<typeof setTimeout> | undefined;

  const limite = new Promise<never>((_, rejeitar) => {
    relogio = setTimeout(() => {
      controle.abort();
      rejeitar(new ErroDeFonte(`Sem resposta em ${String(timeoutMs)} ms.`));
    }, timeoutMs);
  });

  try {
    return await Promise.race([adaptador.ler({ ...contexto, signal: controle.signal }), limite]);
  } finally {
    if (relogio !== undefined) clearTimeout(relogio);
  }
}

/**
 * Executa um adaptador SEM NUNCA LANÇAR.
 *
 * O `Promise.allSettled` do orquestrador seria suficiente para isolar a falha
 * de uma fonte; este wrapper existe para que o resultado de uma fonte que
 * falhou ainda seja um `AdaptadorResultado` honesto (estado `erro`, aviso e
 * próximo passo), e não uma lacuna na tela.
 */
export async function executarAdaptador<T>(
  adaptador: Adaptador<T>,
  contexto: ContextoDeLeitura,
  opcoes: OpcoesDeExecucao = {},
): Promise<AdaptadorResultado<T>> {
  const base = resultadoBase(adaptador, contexto);
  const timeoutMs = opcoes.timeoutMs ?? TIMEOUT_PADRAO_MS;
  const retentativas = Math.min(
    Math.max(opcoes.retentativas ?? RETENTATIVAS_MAXIMAS, 0),
    RETENTATIVAS_MAXIMAS,
  );
  const esperar = opcoes.esperar ?? dormir;

  const falha = (aviso: string): AdaptadorResultado<T> => ({
    ...base,
    estado: "erro",
    dados: null,
    aviso,
    proximoPasso: "Tente recarregar. Se persistir, avise quem cuida do CRC.",
    responsavel: adaptador.responsavel,
  });

  let ultimoErro = "falha desconhecida";

  for (let tentativa = 0; tentativa <= retentativas; tentativa += 1) {
    try {
      const leitura = await tentar(adaptador, contexto, timeoutMs);

      if (leitura.tipo === "sem_credenciais") {
        return {
          ...base,
          estado: "sem_credenciais",
          dados: null,
          aviso:
            leitura.faltam !== undefined && leitura.faltam.length > 0
              ? `Faltam variáveis de servidor: ${leitura.faltam.join(", ")}.`
              : "Credenciais de servidor não configuradas.",
          proximoPasso: adaptador.proximoPasso,
          responsavel: adaptador.responsavel,
        };
      }

      if (leitura.tipo === "sem_dados") {
        return {
          ...base,
          estado: "sem_dados",
          dados: null,
          aviso: leitura.aviso,
          proximoPasso: adaptador.proximoPasso,
          responsavel: adaptador.responsavel,
        };
      }

      if (adaptador.validar !== undefined && !adaptador.validar(leitura.dados)) {
        return falha("A fonte respondeu num formato inesperado.");
      }

      // Frescor: o dado é mais velho que o prazo da fonte?
      const frescor = avaliarFrescor(
        adaptador.frescorMaximoEmDias,
        leitura.dadosAte ?? null,
        contexto.agora,
      );

      let estado: EstadoDaFonte = "conectado";
      let aviso: string | null = leitura.aviso ?? null;

      if (frescor.desatualizado) {
        estado = "desatualizado";
        aviso = frescor.aviso;
      } else if (leitura.parcial !== undefined) {
        estado = "parcial";
        aviso = leitura.parcial;
      }

      return {
        ...base,
        estado,
        dados: leitura.dados,
        aviso,
        proximoPasso: estado === "conectado" ? null : adaptador.proximoPasso,
        responsavel: adaptador.responsavel,
      };
    } catch (erro) {
      const retentavel = erro instanceof ErroDeFonte ? erro.retentavel : true;
      // Só a mensagem curta do nosso erro; o texto de erro de terceiros pode
      // carregar cabeçalho ou trecho de resposta.
      ultimoErro = erro instanceof ErroDeFonte ? erro.message : "A leitura falhou.";
      if (!retentavel || tentativa === retentativas) break;
      await esperar(150 * (tentativa + 1));
    }
  }

  return falha(ultimoErro);
}
