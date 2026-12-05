#!/usr/bin/env node
/**
 * MONITOR AEO — perguntas dos conjuntos de docs/auditoria feitas às APIs
 * OFICIAIS (com busca) das plataformas que tiverem chave no ambiente. Nada de
 * interface de consumo; nada simulado.
 *
 *   node scripts/monitor-aeo.mjs                      # SIMULAÇÃO (padrão): lista e estima o custo
 *   OPENAI_API_KEY=… PERPLEXITY_API_KEY=… GEMINI_API_KEY=… \
 *     node scripts/monitor-aeo.mjs --executar --limite 20 --teto-usd 1.50
 *
 * Flags: --executar --limite N --teto-usd X [--plataforma openai,gemini]
 *        [--estagio decisão] [--tipo marca|descoberta]
 *        [--conjunto 101|benchmark] [--grupo G] [--regiao R] [--concorrentes a,b]
 *        [--retomar <runId>] [--concorrencia 1|2] [--forcar] [--ajuda]
 *
 * GASTAR exige as três: --executar E --limite N (total de consultas, todas as
 * plataformas somadas) E --teto-usd X (gasto máximo ESTIMADO). Sem --forcar o
 * limite não passa de 150. Chaves só por variável de ambiente; o valor nunca é
 * impresso nem gravado.
 *
 * Modelos: AEO_MODELO_OPENAI / AEO_MODELO_PERPLEXITY / AEO_MODELO_GEMINI trocam só o
 * NOME do modelo (a chave segue em <PLATAFORMA>_API_KEY). Modelo desligado é recusado.
 * Ctrl+C (SIGINT/SIGTERM) termina a consulta em curso, grava o resumo parcial
 * (paradaPor: "cancelado") e sai; --retomar continua sem repetir (nem cobrar) o já gravado.
 *
 * Saída (nunca sobrescreve):
 *   docs/monitoramento/aeo/AAAA-MM.jsonl            uma linha por consulta TENTADA (esquema v3; leitores aceitam v2)
 *   docs/monitoramento/aeo/resumo-<runId>.json      resumo imutável da rodada (retomada: resumo-<runId>-retomada-N.json)
 * Métricas: denominador = consultas VÁLIDAS; erro/sem credencial = indisponível,
 * nunca zero. Relatório temporal: scripts/relatorio-aeo.mjs.
 * Veja docs/auditoria/AEO-GEO-MONITORAMENTO.md e docs/monitoramento/aeo/README.md.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  ESQUEMA_VERSAO,
  anexarLinha,
  arquivoDoMes,
  gerarRunId,
  gravarResumo,
  lerLinhasDaPasta,
  linhasDoRunId,
  paresFeitos,
  proximaRetomada,
} from "../src/lib/aeo/registro.ts";
import { formatarTaxa, resumir } from "../src/lib/aeo/metricas.ts";
import {
  ErroDeUso,
  FLAGS_AEO,
  custoPorConsulta,
  descreverSimulacao,
  parsearArgs,
  planejar,
} from "../src/lib/aeo/plano.ts";
import { executarPlano } from "../src/lib/aeo/executor.ts";
import { PLATAFORMAS, VERSAO_PROMPT, perguntarPlataforma } from "../src/lib/aeo/plataformas.ts";
import { HOMONIMOS_PADRAO } from "../src/lib/aeo/analisar.ts";
import { carregarConjunto, filtrarPerguntas, recorteDaRodada } from "../src/lib/aeo/conjuntos.ts";

const RAIZ = join(import.meta.dirname, "..");

let args;
try {
  args = parsearArgs(process.argv.slice(2), process.env);
} catch (e) {
  if (e instanceof ErroDeUso) {
    console.error(`Erro: ${e.message}\nFlags aceitas: ${FLAGS_AEO.join(" ")}`);
    process.exit(2);
  }
  throw e;
}
if (args.ajuda) {
  console.log(
    `Flags aceitas: ${FLAGS_AEO.join(" ")}\nVeja o cabeçalho de scripts/monitor-aeo.mjs.`,
  );
  process.exit(0);
}

const conjunto = carregarConjunto(RAIZ, args.conjunto);
const perguntas = filtrarPerguntas(conjunto.perguntas, {
  estagio: args.estagio,
  tipo: args.tipo,
  grupo: args.grupo,
  regiao: args.regiao,
});
if (perguntas.length === 0) {
  console.error("Nenhuma pergunta casa com --estagio/--tipo/--grupo/--regiao.");
  process.exit(2);
}
const config = JSON.parse(
  readFileSync(join(import.meta.dirname, "monitor-concorrentes.json"), "utf8"),
);
const diretorios = JSON.parse(
  readFileSync(join(RAIZ, "docs/auditoria/aeo-conjuntos/diretorios.json"), "utf8"),
);

// --concorrentes filtra a lista do JSON por nome ou apelido (sem acento, sem caixa).
const norm = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
let concorrentes = config.concorrentes;
if (args.concorrentes !== null) {
  const pedidos = args.concorrentes.map(norm);
  const casa = (c, pedido) =>
    [c.nome, ...(c.apelidos ?? [])].some((n) => norm(n) === pedido || norm(n).startsWith(pedido));
  const desconhecido = pedidos.find((q) => !concorrentes.some((c) => casa(c, q)));
  if (desconhecido !== undefined) {
    console.error(`Concorrente desconhecido em --concorrentes: ${desconhecido}`);
    process.exit(2);
  }
  concorrentes = concorrentes.filter((c) => pedidos.some((q) => casa(c, q)));
}

if (!args.executar) {
  console.log(descreverSimulacao(args, perguntas).linhas.join("\n"));
  process.exit(0);
}

const comChave = args.plataformas.filter((p) => args.chavesPresentes.includes(p));
const semChave = args.plataformas.filter((p) => !args.chavesPresentes.includes(p));
const plano = planejar(
  perguntas,
  comChave,
  { limite: args.limite, tetoUsd: args.tetoUsd },
  args.configs,
);

const recorte = recorteDaRodada(
  plano.itens.map((i) => i.pergunta.pergunta),
  concorrentes.map((c) => c.nome),
);

const agora = new Date();
const pasta = join(RAIZ, "docs/monitoramento/aeo");
const arquivo = arquivoDoMes(pasta, agora);
const historico = lerLinhasDaPasta(pasta);

// Retomada: mesmo runId; o que já está gravado não se repete nem se cobra de novo.
let runId = gerarRunId(agora);
let retomada = 0;
let jaFeitos = new Set();
let gastoAnteriorUsd = 0;
if (args.retomar !== null) {
  runId = args.retomar;
  const anteriores = linhasDoRunId(historico, runId);
  if (anteriores.length === 0) {
    console.error(`--retomar: nenhuma linha do runId ${runId} em ${pasta}`);
    process.exit(2);
  }
  const mudou = anteriores.find(
    (l) => l.versaoConjunto != null && l.versaoConjunto !== conjunto.versaoConjunto,
  );
  if (mudou !== undefined) {
    console.error(
      "--retomar: o conjunto de perguntas mudou desde a rodada original; faça rodada nova.",
    );
    process.exit(2);
  }
  jaFeitos = paresFeitos(historico, runId);
  gastoAnteriorUsd =
    Math.round(
      anteriores
        // Linha parada pelo teto (erro teto_usd_atingido) não chegou a ser cobrada.
        .filter((l) => l.status === "ok" || (l.status === "erro" && l.erro !== "teto_usd_atingido"))
        .reduce(
          (t, l) => t + custoPorConsulta(args.configs[l.plataforma] ?? PLATAFORMAS.openai),
          0,
        ) * 1e6,
    ) / 1e6;
  retomada = proximaRetomada(pasta, runId);
}

// Teto diário por plataforma: o que já foi feito hoje (UTC) conta.
const hoje = agora.toISOString().slice(0, 10);
const consultasHoje = {};
for (const l of historico) {
  if (l.data.startsWith(hoje) && (l.status === "ok" || l.status === "erro"))
    consultasHoje[l.plataforma] = (consultasHoje[l.plataforma] ?? 0) + 1;
}

const linhas = [];
const cancelar = new AbortController();
let sinais = 0;
for (const sinal of ["SIGINT", "SIGTERM"]) {
  process.on(sinal, () => {
    sinais++;
    if (sinais > 1) process.exit(130);
    console.error(`! ${sinal}: terminando a consulta em curso e gravando o resumo parcial...`);
    cancelar.abort();
  });
}

console.log(
  `Rodada ${runId}${retomada > 0 ? ` (retomada ${String(retomada)}: ${String(jaFeitos.size)} pares já gravados, ~US$ ${gastoAnteriorUsd.toFixed(4)} já gastos)` : ""}: ${String(plano.itens.length)} consultas planejadas, ~US$ ${plano.custoEstimadoUsd.toFixed(4)} estimados (teto US$ ${String(args.tetoUsd)}). Conjunto ${conjunto.nome} (${conjunto.versaoConjunto}), prompt ${VERSAO_PROMPT}.`,
);
for (const p of semChave)
  console.log(
    `– ${p}: sem ${PLATAFORMAS[p].chaveEnv}; registrada como sem_credencial (indisponível)`,
  );

let resultado = null;
let falha = null;
try {
  resultado = await executarPlano(plano.itens, {
    runId,
    concorrencia: args.concorrencia,
    tetoUsd: args.tetoUsd,
    concorrentes,
    homonimos: config.homonimos ?? HOMONIMOS_PADRAO,
    opcoesAnalise: {
      diretorios: diretorios.diretorios,
      aliasesAprovados: diretorios.aliasesAprovados,
      aliasesAmbiguos: diretorios.aliasesAmbiguos,
    },
    configs: args.configs,
    conjunto: { nome: conjunto.nome, versaoConjunto: conjunto.versaoConjunto, recorte },
    jaFeitos,
    gastoAnteriorUsd,
    consultasHoje,
    signal: cancelar.signal,
    dormir: (ms) => new Promise((r) => setTimeout(r, ms)),
    semChave: retomada > 0 ? [] : semChave,
    aviso: (m) => console.error(`! ${m}`),
    gravar: (linha) => {
      linhas.push(linha);
      anexarLinha(arquivo, linha);
    },
    consultar: (item, onTentativa) =>
      perguntarPlataforma(
        args.configs[item.plataforma],
        process.env[PLATAFORMAS[item.plataforma].chaveEnv] ?? "",
        item.pergunta.pergunta,
        item.pergunta.localizada,
        // Teto por TENTATIVA: onTentativa reserva o custo de cada uma; só 429 repete.
        { tentativas: 3, baseMs: 2000, maxMs: 30_000, timeoutMs: 60_000, onTentativa },
        item.pergunta.regiao ?? null,
      ),
  });
} catch (e) {
  // Exceção imprevista (disco, bug): o resumo parcial ainda é gravado abaixo.
  falha = e instanceof Error ? e.name : "ErroDesconhecido";
  console.error(`! exceção imprevista (${falha}); gravando resumo parcial`);
}

const resumo = resumir(linhas, runId);
const paradaPor = falha !== null ? "excecao" : (resultado?.paradaPor ?? null);
const arquivoResumo = gravarResumo(
  pasta,
  runId,
  {
    esquema: ESQUEMA_VERSAO,
    runId,
    data: agora.toISOString(),
    retomada,
    parcial: paradaPor === "cancelado" || paradaPor === "excecao",
    paradaPor,
    metodologia: {
      conjunto: conjunto.nome,
      versaoArquivo: conjunto.versaoArquivo,
      versaoConjunto: conjunto.versaoConjunto,
      recorte,
      versaoPrompt: VERSAO_PROMPT,
      modelos: Object.fromEntries(args.plataformas.map((p) => [p, args.configs[p].modelo])),
    },
    plano: {
      limite: args.limite,
      tetoUsd: args.tetoUsd,
      plataformas: args.plataformas,
      estagio: args.estagio,
      tipo: args.tipo,
      grupo: args.grupo,
      regiao: args.regiao,
      concorrentes: args.concorrentes,
      concorrencia: args.concorrencia,
      forcar: args.forcar,
      consultasPlanejadas: plano.itens.length,
      cortadoPor: plano.cortadoPor,
    },
    execucao: resultado,
    metricas: resumo,
  },
  retomada,
);

for (const [nome, r] of Object.entries(resumo.porPlataforma)) {
  const d = r.descoberta;
  console.log(
    `${nome}: válidas ${String(r.total.validas)}/${String(r.total.tentadas)} (sem resposta ${String(r.total.semResposta)}, erros ${String(r.total.erros)}) | descoberta: menção ${formatarTaxa(d.taxaMencao)}, site ${formatarTaxa(d.taxaSiteCitado)}, recomendada ${formatarTaxa(d.taxaRecomendada)} (n=${String(d.validas)})${r.semCredencial ? " | SEM CREDENCIAL" : ""}${r.credencialInvalida ? " | CREDENCIAL RECUSADA" : ""}`,
  );
}
if (resultado !== null) {
  console.log(
    `${String(resultado.consultasFeitas)} consultas feitas${resultado.paradaPor ? `, paradas por ${resultado.paradaPor}` : ""}; gasto estimado US$ ${resultado.gastoEstimadoUsd.toFixed(4)} (por tentativa; acumulado US$ ${resultado.gastoAcumuladoUsd.toFixed(4)}).${Object.keys(resultado.puladas).length > 0 ? `\nPuladas (credencial recusada ou teto diário): ${JSON.stringify(resultado.puladas)}.` : ""}${resultado.citacoesSemDominio > 0 ? `\nCitações sem domínio resolvido: ${String(resultado.citacoesSemDominio)}.` : ""}`,
  );
}
console.log(`Linhas: ${arquivo}\nResumo: ${arquivoResumo}`);
if (paradaPor === "cancelado") {
  console.log(
    `Cancelada. Para continuar: --retomar ${runId} (com os mesmos --limite e --teto-usd).`,
  );
  process.exit(130);
}
if (falha !== null) process.exit(1);
