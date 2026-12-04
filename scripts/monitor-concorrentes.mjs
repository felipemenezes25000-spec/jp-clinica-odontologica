#!/usr/bin/env node
/**
 * MONITOR DE CONCORRENTES — só o que é público e observável.
 *
 *   node scripts/monitor-concorrentes.mjs            # imprime o retrato e as mudanças
 *   node scripts/monitor-concorrentes.mjs --gravar   # grava docs/monitoramento/concorrentes/AAAA-MM-DD.json
 *   node scripts/monitor-concorrentes.mjs --texto    # também imprime títulos/H1/H2 (SÓ no console)
 *
 * Para cada URL de scripts/monitor-concorrentes.json: confere o robots.txt
 * (RFC 9309: Allow, curingas, grupo do nosso agente; robots fora do ar = NÃO
 * coletar), lê o HTML público e guarda SÓ metadados e hashes (título, descrição,
 * H1, H2, tipos de JSON-LD, nº de URLs do sitemap, hash do corpo normalizado).
 *
 * 403, erro de rede, robots negado e corpo vazio viram LACUNA, não retrato:
 * nunca contornamos bloqueio nem trocamos User-Agent. O diff compara apenas
 * retratos ok com o último retrato ok do mesmo concorrente. Cada --gravar cria
 * um snapshot novo (flag "wx"); o histórico nunca é sobrescrito. Uma requisição
 * por vez, com pausa, retry curto para 429/5xx. Não lê área logada, não envia
 * formulário, não estima tráfego nem receita.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  ErroFatalCredencial,
  STATUS_TRANSITORIOS,
  buscarComRetry,
} from "../src/lib/monitor/http.ts";
import { pendentes, validarConfig } from "../src/lib/monitor/config.ts";
import {
  cobertura,
  classificarRetrato,
  compararRetratos,
  descreverMudanca,
  extrairTextos,
  lacunasPersistentes,
} from "../src/lib/monitor/retrato.ts";
import {
  MAX_SALTOS_ROBOTS,
  mesmoSiteRobots,
  motivoRobotsIndisponivel,
  parsearRobots,
  podeColetar,
  politicaPorStatus,
} from "../src/lib/monitor/robots.ts";
import {
  gravarSnapshot,
  lerSnapshots,
  ultimoOkPorConcorrente,
} from "../src/lib/monitor/snapshots.ts";

const RAIZ = join(import.meta.dirname, "..");
const PASTA = join(RAIZ, "docs/monitoramento/concorrentes");
const AGENTE = "JPClinicaMonitor/1.0 (+https://www.jpclinicaodontologica.com.br)";
const config = JSON.parse(
  readFileSync(join(import.meta.dirname, "monitor-concorrentes.json"), "utf8"),
);
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
// 3xx e 4xx chegam como Response, exceto 429: esse precisa do retry com backoff.
const STATUS_LIDOS = Array.from({ length: 200 }, (_, i) => 300 + i).filter(
  (s) => !STATUS_TRANSITORIOS.includes(s),
);

const problemas = validarConfig(config);
if (problemas.length > 0) {
  console.error(`monitor-concorrentes.json inválido:\n- ${problemas.join("\n- ")}`);
  process.exit(2);
}

/**
 * GET que só segue redirecionamento para o MESMO host (até 3 saltos). Para o
 * robots.txt, `robots: true` segue até 5 saltos e aceita apex <-> www do mesmo
 * domínio (RFC 9309).
 */
async function ler(url, { robots = false } = {}) {
  let atual = url;
  const maxSaltos = robots ? MAX_SALTOS_ROBOTS : 3;
  for (let salto = 0; salto <= maxSaltos; salto++) {
    let r;
    try {
      r = await buscarComRetry(
        atual,
        { headers: { "user-agent": AGENTE }, redirect: "manual" },
        {
          tentativas: 2,
          baseMs: 5000,
          maxMs: 30_000,
          timeoutMs: 20_000,
          aceitarStatus: STATUS_LIDOS,
          statusFatais: [],
        },
      );
    } catch (e) {
      if (e instanceof ErroFatalCredencial) return { status: e.status, corpo: "" };
      return {
        status: typeof e?.status === "number" ? e.status : null,
        corpo: "",
        erro: String(e?.message ?? e).slice(0, 80),
      };
    }
    if (r.status >= 300 && r.status < 400) {
      const destino = r.headers.get("location");
      if (!destino) return { status: r.status, corpo: "", erro: "redirecionamento sem destino" };
      const novo = new URL(destino, atual);
      const mesmo = robots ? mesmoSiteRobots(url, novo.href) : novo.host === new URL(url).host;
      if (!mesmo) {
        return { status: r.status, corpo: "", erro: "redirecionamento para outro host" };
      }
      atual = novo.href;
      continue;
    }
    return { status: r.status, corpo: r.ok ? await r.text() : "" };
  }
  return { status: null, corpo: "", erro: "redirecionamentos demais" };
}

const historico = lerSnapshots(PASTA);
const ultimoOk = ultimoOkPorConcorrente(historico);
const retratos = {};
const mudancas = [];
const textos = {};

for (const c of config.concorrentes) {
  if (!c.url) continue;
  const u = new URL(c.url);
  const caminho = `${u.pathname}${u.search}`;

  const robots = await ler(`${u.origin}/robots.txt`, { robots: true });
  const politica = politicaPorStatus(robots.status);
  if (politica === "bloqueado") {
    retratos[c.nome] = classificarRetrato({
      url: c.url,
      status: robots.status,
      lacuna: motivoRobotsIndisponivel(robots.status, robots.erro),
    });
    continue;
  }
  const regras =
    politica === "aplicar" ? parsearRobots(robots.corpo) : { grupos: [], sitemaps: [] };
  if (!podeColetar(regras, caminho).permitido) {
    retratos[c.nome] = classificarRetrato({
      url: c.url,
      status: null,
      lacuna: "robots.txt não permite",
    });
    continue;
  }
  await pausa(1000);
  const pagina = await ler(c.url);
  let urlsNoSitemap = null;
  const sm = regras.sitemaps[0];
  if (pagina.corpo && sm) {
    const su = new URL(sm, u.origin);
    if (su.host === u.host && podeColetar(regras, `${su.pathname}${su.search}`).permitido) {
      await pausa(1000);
      const lido = await ler(su.href);
      if (lido.corpo) urlsNoSitemap = (lido.corpo.match(/<loc>/gu) ?? []).length;
    }
  }
  const retrato = classificarRetrato({
    url: c.url,
    status: pagina.status,
    ...(pagina.erro ? { lacuna: pagina.erro } : {}),
    html: pagina.corpo,
    urlsNoSitemap,
  });
  retratos[c.nome] = retrato;
  if (retrato.estado === "ok" && process.argv.includes("--texto"))
    textos[c.nome] = extrairTextos(pagina.corpo);
  for (const m of compararRetratos(ultimoOk[c.nome] ?? null, retrato)) {
    mudancas.push({ nome: c.nome, ...m });
  }
  await pausa(1000);
}

const snapshot = {
  esquema: 1,
  data: new Date().toISOString(),
  retratos,
  mudancas,
  cobertura: cobertura(retratos),
  pendentesDeIdentificacao: pendentes(config),
};
console.log(JSON.stringify(snapshot, null, 2));
console.log(`\nCobertura: ${snapshot.cobertura.texto} concorrentes lidos.`);
for (const n of snapshot.pendentesDeIdentificacao)
  console.log(`Pendente de identificação (sem URL): ${n}`);
for (const [nome, r] of Object.entries(retratos)) {
  if (r.estado === "lacuna") console.log(`Sem leitura: ${nome}: ${r.motivoLacuna}`);
}
for (const m of mudancas) console.log(descreverMudanca(m.nome, m));
const persistentes = lacunasPersistentes([...historico.map((h) => h.retratos), retratos]);
for (const n of persistentes)
  console.log(
    `Pendência MANUAL: ${n} sem leitura há 3 rodadas; abrir no navegador e conferir (não contornar bloqueio).`,
  );
if (process.argv.includes("--texto")) console.log(JSON.stringify(textos, null, 2));

if (process.argv.includes("--gravar")) {
  console.log(`Gravado em ${gravarSnapshot(PASTA, new Date(), snapshot)}`);
}
