/**
 * Plano de execução do monitor AEO: argumentos, tetos e custo estimado.
 * Puro, sem rede. Sem imports com "@/": scripts/monitor-aeo.mjs o carrega
 * pelo Node (type stripping).
 *
 * O padrão é SIMULAÇÃO. Gastar dinheiro exige três decisões explícitas:
 * --executar, --limite N e --teto-usd X. Ter chave no ambiente nunca basta.
 */
import type { TipoConsulta } from "./classificar.ts";
import type { PerguntaAeo } from "./cobertura.ts";
import { NOMES_CONJUNTO, GRUPOS_BENCHMARK } from "./conjuntos.ts";
import type { NomeConjunto } from "./conjuntos.ts";
import { IDS_PLATAFORMAS, PLATAFORMAS, configsEfetivas, ErroModelo } from "./plataformas.ts";
import type { IdPlataforma, PlataformaConfig } from "./plataformas.ts";

/** Toda flag aceita aqui; o teste de docs confere que a doc cita cada uma. */
export const FLAGS_AEO = [
  "--executar",
  "--limite",
  "--teto-usd",
  "--plataforma",
  "--estagio",
  "--tipo",
  "--conjunto",
  "--grupo",
  "--regiao",
  "--concorrentes",
  "--retomar",
  "--concorrencia",
  "--forcar",
  "--ajuda",
] as const;

/** Sem --forcar, nenhuma rodada passa deste total de consultas. */
export const LIMITE_RIGIDO = 150;
/** Quanto a simulação mostra quando não se informa --limite. */
export const LIMITE_PADRAO_SIMULACAO = 20;
export const CONCORRENCIA_MAXIMA = 2;

export class ErroDeUso extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroDeUso";
  }
}

export type ArgsAeo = {
  executar: boolean;
  limite: number | null;
  tetoUsd: number | null;
  plataformas: IdPlataforma[];
  estagio: string | null;
  tipo: TipoConsulta | null;
  /** 101 = aeo-perguntas.json (padrão); benchmark = aeo-conjuntos/benchmark.json. */
  conjunto: NomeConjunto;
  grupo: string | null;
  regiao: string | null;
  /** Nomes (ou apelidos) dos concorrentes a considerar; null = todos do JSON. */
  concorrentes: string[] | null;
  /** runId de uma rodada interrompida a continuar. */
  retomar: string | null;
  /** Modelos efetivos (AEO_MODELO_* do ambiente ou o padrão). */
  configs: Record<IdPlataforma, PlataformaConfig>;
  concorrencia: number;
  forcar: boolean;
  ajuda: boolean;
  /** Só QUAIS chaves existem, nunca o valor. */
  chavesPresentes: IdPlataforma[];
};

const COM_VALOR = new Set([
  "--limite",
  "--teto-usd",
  "--plataforma",
  "--estagio",
  "--tipo",
  "--conjunto",
  "--grupo",
  "--regiao",
  "--concorrentes",
  "--retomar",
  "--concorrencia",
]);

export function parsearArgs(
  argv: readonly string[],
  env: Readonly<Record<string, string | undefined>>,
): ArgsAeo {
  const flags = new Map<string, string | true>();
  for (let i = 0; i < argv.length; i++) {
    const bruto = argv[i] ?? "";
    const [nome, inline] = bruto.includes("=")
      ? [bruto.slice(0, bruto.indexOf("=")), bruto.slice(bruto.indexOf("=") + 1)]
      : [bruto, undefined];
    if (!(FLAGS_AEO as readonly string[]).includes(nome))
      throw new ErroDeUso(`flag desconhecida: ${nome}`);
    if (COM_VALOR.has(nome)) {
      const valor = inline ?? argv[++i];
      if (valor === undefined || valor.startsWith("--"))
        throw new ErroDeUso(`${nome} exige um valor`);
      flags.set(nome, valor);
    } else {
      flags.set(nome, true);
    }
  }
  const texto = (n: string) => {
    const v = flags.get(n);
    return typeof v === "string" ? v : null;
  };
  const numero = (n: string, ehInteiro: boolean): number | null => {
    const v = texto(n);
    if (v === null) return null;
    const x = Number(v);
    if (!Number.isFinite(x) || x <= 0 || (ehInteiro && !Number.isInteger(x))) {
      throw new ErroDeUso(`${n} precisa ser um número positivo${ehInteiro ? " inteiro" : ""}`);
    }
    return x;
  };

  const executar = flags.has("--executar");
  const forcar = flags.has("--forcar");
  const limite = numero("--limite", true);
  const tetoUsd = numero("--teto-usd", false);
  const concorrencia = numero("--concorrencia", true) ?? 1;
  if (concorrencia > CONCORRENCIA_MAXIMA)
    throw new ErroDeUso(`--concorrencia vai de 1 a ${String(CONCORRENCIA_MAXIMA)}`);
  if (executar && limite === null)
    throw new ErroDeUso("--executar exige --limite N (total de consultas)");
  if (executar && tetoUsd === null)
    throw new ErroDeUso("--executar exige --teto-usd X (gasto máximo estimado)");
  if (limite !== null && limite > LIMITE_RIGIDO && !forcar) {
    throw new ErroDeUso(`--limite acima de ${String(LIMITE_RIGIDO)} exige --forcar`);
  }

  const escolhida = texto("--plataforma");
  let plataformas: IdPlataforma[] = [...IDS_PLATAFORMAS];
  if (escolhida !== null) {
    const ids = escolhida.split(",").map((s) => s.trim());
    const invalida = ids.find((i) => !(IDS_PLATAFORMAS as readonly string[]).includes(i));
    if (invalida !== undefined) throw new ErroDeUso(`plataforma desconhecida: ${invalida}`);
    plataformas = ids as IdPlataforma[];
  }
  const tipo = texto("--tipo");
  if (tipo !== null && tipo !== "marca" && tipo !== "descoberta") {
    throw new ErroDeUso("--tipo é marca ou descoberta");
  }

  const conjunto = texto("--conjunto") ?? "101";
  if (!(NOMES_CONJUNTO as readonly string[]).includes(conjunto))
    throw new ErroDeUso(`--conjunto é ${NOMES_CONJUNTO.join(" ou ")}`);
  const grupo = texto("--grupo");
  if (grupo !== null) {
    if (conjunto !== "benchmark") throw new ErroDeUso("--grupo só existe no --conjunto benchmark");
    if (!(GRUPOS_BENCHMARK as readonly string[]).includes(grupo))
      throw new ErroDeUso(`--grupo é um de: ${GRUPOS_BENCHMARK.join(", ")}`);
  }
  const regiao = texto("--regiao");
  if (regiao !== null && conjunto !== "benchmark")
    throw new ErroDeUso("--regiao só existe no --conjunto benchmark");
  const retomar = texto("--retomar");
  if (retomar !== null && !/^[0-9A-Za-z-]{8,40}$/u.test(retomar))
    throw new ErroDeUso("--retomar espera um runId (ex.: 20261204T153012Z-a1b2c3)");
  if (retomar !== null && !executar) throw new ErroDeUso("--retomar exige --executar");
  const listaConcorrentes = texto("--concorrentes");
  const concorrentes =
    listaConcorrentes === null
      ? null
      : listaConcorrentes
          .split(",")
          .map((c) => c.trim())
          .filter((c) => c !== "");
  if (concorrentes !== null && concorrentes.length === 0)
    throw new ErroDeUso("--concorrentes exige ao menos um nome");

  let configs: Record<IdPlataforma, PlataformaConfig>;
  try {
    configs = configsEfetivas(env);
  } catch (e) {
    if (e instanceof ErroModelo) throw new ErroDeUso(e.message);
    throw e;
  }

  return {
    executar,
    limite,
    tetoUsd,
    plataformas,
    estagio: texto("--estagio"),
    tipo,
    conjunto: conjunto as NomeConjunto,
    grupo,
    regiao,
    concorrentes,
    retomar,
    configs,
    concorrencia,
    forcar,
    ajuda: flags.has("--ajuda"),
    chavesPresentes: IDS_PLATAFORMAS.filter((id) => (env[PLATAFORMAS[id].chaveEnv] ?? "") !== ""),
  };
}

const micro = (usd: number) => Math.round(usd * 1e6) / 1e6;

/** Custo ESTIMADO de uma consulta (ver aviso em PlataformaConfig.preco). */
export function custoPorConsulta(p: PlataformaConfig): number {
  const c = p.preco;
  return micro(
    c.usdPorChamadaBusca * c.chamadasBuscaMedias +
      (c.tokensEntradaMedios / 1000) * c.usdPorMilTokensEntrada +
      (c.tokensSaidaMedios / 1000) * c.usdPorMilTokensSaida,
  );
}

export type ItemPlano = { plataforma: IdPlataforma; pergunta: PerguntaAeo };

export type Planejado = {
  itens: ItemPlano[];
  custoEstimadoUsd: number;
  cortadoPor: "limite" | "teto_usd" | null;
  /** Quantas consultas existiriam sem nenhum corte. */
  totalSemCorte: number;
};

/**
 * Ordem pergunta a pergunta (todas as plataformas na mesma pergunta), para que
 * um corte por limite ou teto preserve comparabilidade entre plataformas.
 */
export function planejar(
  perguntas: readonly PerguntaAeo[],
  plataformas: readonly IdPlataforma[],
  corte: { limite: number | null; tetoUsd: number | null },
  configs: Readonly<Record<IdPlataforma, PlataformaConfig>> = PLATAFORMAS,
): Planejado {
  const todos: ItemPlano[] = perguntas.flatMap((pergunta) =>
    plataformas.map((plataforma) => ({ plataforma, pergunta })),
  );
  const itens: ItemPlano[] = [];
  let custo = 0;
  let cortadoPor: Planejado["cortadoPor"] = null;
  for (const item of todos) {
    if (corte.limite !== null && itens.length >= corte.limite) {
      cortadoPor = "limite";
      break;
    }
    const c = custoPorConsulta(configs[item.plataforma]);
    if (corte.tetoUsd !== null && micro(custo + c) > corte.tetoUsd) {
      cortadoPor = "teto_usd";
      break;
    }
    custo = micro(custo + c);
    itens.push(item);
  }
  return { itens, custoEstimadoUsd: custo, cortadoPor, totalSemCorte: todos.length };
}

/** Texto da simulação: o que seria feito e quanto custaria, sem rede. */
export function descreverSimulacao(
  args: ArgsAeo,
  perguntas: readonly PerguntaAeo[],
): { linhas: string[]; planejado: Planejado } {
  const limite = args.limite ?? LIMITE_PADRAO_SIMULACAO;
  const comChave = args.plataformas.filter((p) => args.chavesPresentes.includes(p));
  const planejado = planejar(perguntas, comChave, { limite, tetoUsd: args.tetoUsd }, args.configs);
  const cheio = planejar(
    perguntas,
    args.plataformas,
    { limite: null, tetoUsd: null },
    args.configs,
  );
  // Sugestão de teto: custo de `limite` consultas em TODAS as plataformas pedidas, com folga.
  const sugestaoTeto =
    Math.ceil(
      planejar(perguntas, args.plataformas, { limite, tetoUsd: null }, args.configs)
        .custoEstimadoUsd * 120,
    ) / 100;
  const linhas = [
    "SIMULAÇÃO (nada foi enviado; nenhuma chave foi usada).",
    `Conjunto: ${args.conjunto}${args.grupo === null ? "" : ` (grupo ${args.grupo})`}${args.regiao === null ? "" : ` (região ${args.regiao})`}`,
    `Perguntas selecionadas: ${String(perguntas.length)}`,
    "",
    "plataforma   modelo              chave        consultas  custo estimado (US$)",
  ];
  for (const id of args.plataformas) {
    const p = args.configs[id];
    const tem = args.chavesPresentes.includes(id);
    const n = planejado.itens.filter((i) => i.plataforma === id).length;
    linhas.push(
      `${id.padEnd(12)} ${p.modelo.padEnd(19)} ${(tem ? "presente" : "AUSENTE").padEnd(12)} ${String(n).padStart(9)}  ${(n * custoPorConsulta(p)).toFixed(4)}${tem ? "" : "  (seria registrada como sem_credencial)"}`,
    );
  }
  linhas.push(
    "",
    `Esta rodada: ${String(planejado.itens.length)} consultas, ~US$ ${planejado.custoEstimadoUsd.toFixed(4)}${planejado.cortadoPor === null ? "" : ` (cortada por ${planejado.cortadoPor})`}`,
    `Bateria completa (todas as plataformas, sem corte): ${String(cheio.totalSemCorte)} consultas, ~US$ ${cheio.custoEstimadoUsd.toFixed(2)}`,
    `Preços são ESTIMATIVA (tabelas oficiais lidas em ${[...new Set(args.plataformas.map((i) => args.configs[i].preco.conferidoEm))].join(", ")}; confira antes de gastar).`,
    "",
    `Para executar (com as chaves no ambiente): --executar --limite ${String(limite)} --teto-usd ${String(args.tetoUsd ?? sugestaoTeto)}${args.conjunto === "101" ? "" : ` --conjunto ${args.conjunto}`}`,
  );
  return { linhas, planejado };
}
