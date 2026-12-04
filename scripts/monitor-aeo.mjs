#!/usr/bin/env node
/**
 * MONITOR AEO — perguntas de docs/auditoria/aeo-perguntas.json feitas às APIs
 * OFICIAIS (com busca) das plataformas que tiverem chave no ambiente. Nada de
 * interface de consumo; nada simulado.
 *
 *   node scripts/monitor-aeo.mjs                      # SIMULAÇÃO (padrão): lista e estima o custo
 *   OPENAI_API_KEY=… PERPLEXITY_API_KEY=… GEMINI_API_KEY=… \
 *     node scripts/monitor-aeo.mjs --executar --limite 20 --teto-usd 1.50
 *
 * Flags: --executar --limite N --teto-usd X [--plataforma openai,gemini]
 *        [--estagio decisão] [--tipo marca|descoberta] [--concorrencia 1|2]
 *        [--forcar] [--ajuda]
 *
 * GASTAR exige as três: --executar E --limite N (total de consultas, todas as
 * plataformas somadas) E --teto-usd X (gasto máximo ESTIMADO). Sem --forcar o
 * limite não passa de 150. Chaves só por variável de ambiente; o valor nunca é
 * impresso nem gravado.
 *
 * Saída (nunca sobrescreve):
 *   docs/monitoramento/aeo/AAAA-MM.jsonl            uma linha por consulta TENTADA (esquema v2)
 *   docs/monitoramento/aeo/resumo-<runId>.json      resumo imutável da rodada
 * Métricas: denominador = consultas VÁLIDAS; erro/sem credencial = indisponível,
 * nunca zero. Veja docs/auditoria/AEO-GEO-MONITORAMENTO.md e docs/monitoramento/README.md.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  ESQUEMA_VERSAO,
  anexarLinha,
  arquivoDoMes,
  gerarRunId,
  gravarResumo,
} from "../src/lib/aeo/registro.ts";
import { formatarTaxa, resumir } from "../src/lib/aeo/metricas.ts";
import {
  ErroDeUso,
  FLAGS_AEO,
  descreverSimulacao,
  parsearArgs,
  planejar,
} from "../src/lib/aeo/plano.ts";
import { executarPlano } from "../src/lib/aeo/executor.ts";
import { PLATAFORMAS, perguntarPlataforma } from "../src/lib/aeo/plataformas.ts";
import { HOMONIMOS_PADRAO } from "../src/lib/aeo/analisar.ts";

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

const perguntas = JSON.parse(
  readFileSync(join(RAIZ, "docs/auditoria/aeo-perguntas.json"), "utf8"),
).filter(
  (p) => (!args.estagio || p.estagio === args.estagio) && (!args.tipo || p.tipo === args.tipo),
);
if (perguntas.length === 0) {
  console.error("Nenhuma pergunta casa com --estagio/--tipo.");
  process.exit(2);
}
const config = JSON.parse(
  readFileSync(join(import.meta.dirname, "monitor-concorrentes.json"), "utf8"),
);

if (!args.executar) {
  console.log(descreverSimulacao(args, perguntas).linhas.join("\n"));
  process.exit(0);
}

const comChave = args.plataformas.filter((p) => args.chavesPresentes.includes(p));
const semChave = args.plataformas.filter((p) => !args.chavesPresentes.includes(p));
const plano = planejar(perguntas, comChave, { limite: args.limite, tetoUsd: args.tetoUsd });

const agora = new Date();
const runId = gerarRunId(agora);
const pasta = join(RAIZ, "docs/monitoramento/aeo");
const arquivo = arquivoDoMes(pasta, agora);
const linhas = [];

console.log(
  `Rodada ${runId}: ${String(plano.itens.length)} consultas planejadas, ~US$ ${plano.custoEstimadoUsd.toFixed(4)} estimados (teto US$ ${String(args.tetoUsd)}).`,
);
for (const p of semChave)
  console.log(
    `– ${p}: sem ${PLATAFORMAS[p].chaveEnv}; registrada como sem_credencial (indisponível)`,
  );

const resultado = await executarPlano(plano.itens, {
  runId,
  concorrencia: args.concorrencia,
  tetoUsd: args.tetoUsd,
  concorrentes: config.concorrentes,
  homonimos: config.homonimos ?? HOMONIMOS_PADRAO,
  semChave,
  aviso: (m) => console.error(`! ${m}`),
  gravar: (linha) => {
    linhas.push(linha);
    anexarLinha(arquivo, linha);
  },
  consultar: (item, onTentativa) =>
    perguntarPlataforma(
      PLATAFORMAS[item.plataforma],
      process.env[PLATAFORMAS[item.plataforma].chaveEnv] ?? "",
      item.pergunta.pergunta,
      item.pergunta.localizada,
      // Teto por TENTATIVA: onTentativa reserva o custo de cada uma; só 429 repete.
      { tentativas: 3, baseMs: 2000, maxMs: 30_000, timeoutMs: 60_000, onTentativa },
    ),
});

const resumo = resumir(linhas, runId);
const arquivoResumo = gravarResumo(pasta, runId, {
  esquema: ESQUEMA_VERSAO,
  runId,
  data: agora.toISOString(),
  plano: {
    limite: args.limite,
    tetoUsd: args.tetoUsd,
    plataformas: args.plataformas,
    estagio: args.estagio,
    tipo: args.tipo,
    concorrencia: args.concorrencia,
    forcar: args.forcar,
    consultasPlanejadas: plano.itens.length,
    cortadoPor: plano.cortadoPor,
  },
  execucao: resultado,
  metricas: resumo,
});

for (const [nome, r] of Object.entries(resumo.porPlataforma)) {
  const d = r.descoberta;
  console.log(
    `${nome}: válidas ${String(r.total.validas)}/${String(r.total.tentadas)} | descoberta: menção ${formatarTaxa(d.taxaMencao)}, site ${formatarTaxa(d.taxaSiteCitado)}, recomendada ${formatarTaxa(d.taxaRecomendada)} (n=${String(d.validas)})${r.semCredencial ? " | SEM CREDENCIAL" : ""}${r.credencialInvalida ? " | CREDENCIAL RECUSADA" : ""}`,
  );
}
console.log(
  `${String(resultado.consultasFeitas)} consultas feitas${resultado.paradaPor ? `, paradas por ${resultado.paradaPor}` : ""}; gasto estimado US$ ${resultado.gastoEstimadoUsd.toFixed(4)} (por tentativa).${Object.keys(resultado.puladas).length > 0 ? `\nPuladas por credencial recusada: ${JSON.stringify(resultado.puladas)}.` : ""}${resultado.citacoesSemDominio > 0 ? `\nCitações sem domínio resolvido: ${String(resultado.citacoesSemDominio)}.` : ""}\nLinhas: ${arquivo}\nResumo: ${arquivoResumo}`,
);
