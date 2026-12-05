/**
 * Monta o relatório semanal do Search Console. Sem imports com "@/".
 *
 * O `fetch` (e a hora) entram por parâmetro: o teste usa fixtures e nenhuma
 * rede. Estados do relatório (campo `status`):
 *   sem_credenciais     nenhuma variável configurada: NENHUM número no resumo.
 *   credencial_invalida chave malformada ou recusada pelo Google.
 *   sem_permissao       a conta de serviço não é usuária da propriedade (403).
 *   erro                falha de rede/HTTP depois das tentativas.
 *   sem_dados           a API respondeu e não trouxe linha no período.
 *   ok                  números reais.
 * Em todo estado que não é "ok", `numeros` é null: indisponível NUNCA vira 0.
 */
import { ErroFatalCredencial, ErroHttp, ErroRede, ErroTimeout } from "../monitor/http.ts";
import {
  agregar,
  consultasOcultas,
  marcaPorTipoDePagina,
  porTipoDePagina,
  separarPorGrupo,
  topConsultas,
  type ConsultaTop,
  type LinhaApi,
  type Metricas,
  type Ocultos,
  type PorGrupo,
  type TipoDePagina,
} from "./agregar.ts";
import {
  ClienteSearchConsole,
  ErroCredenciaisMalformadas,
  lerCredenciais,
  type OpcoesCliente,
} from "./cliente.ts";
import {
  diasProvisorios,
  diasSemDado,
  janelaSemanal,
  semanaIso,
  ultimaDataComDado,
  type Janela,
} from "./janela.ts";

export const ESQUEMA_RELATORIO = 1;
export const PROPRIEDADE_PADRAO = "https://www.jpclinicaodontologica.com.br/";
export const FONTE =
  "Google Search Console API (searchanalytics.query, sitemaps.list, urlInspection.index.inspect)";
/** Cota oficial da inspeção: 2.000/dia e 600/min por propriedade. Aqui, bem abaixo. */
export const TETO_INSPECOES = 25;

/** URLs prioritárias para a inspeção (caminhos relativos à propriedade). */
export const URLS_PRIORITARIAS = [
  "/",
  "/tratamentos",
  "/urgencia-odontologica",
  "/como-chegar",
  "/sobre",
  "/conteudo",
] as const;

export type StatusRelatorio =
  "sem_credenciais" | "credencial_invalida" | "sem_permissao" | "erro" | "sem_dados" | "ok";

export type Numeros = {
  total: Metricas;
  porGrupo: PorGrupo;
  consultasOcultas: Ocultos;
  porTipoDePagina: Record<TipoDePagina, Metricas>;
  marcaPorTipoDePagina: Record<TipoDePagina, PorGrupo>;
  topConsultas: ConsultaTop[];
  consultasDescartadasPorPrivacidade: number;
};

export type Inspecao = {
  url: string;
  verdict: string | null;
  coverageState: string | null;
  googleCanonical: string | null;
  userCanonical: string | null;
  canonicalDiverge: boolean | null;
  lastCrawlTime: string | null;
};

export type Relatorio = {
  esquema: number;
  runId: string;
  geradoEm: string;
  semana: string;
  status: StatusRelatorio;
  mensagem: string;
  fonte: string;
  propriedade: string;
  periodo: Janela;
  dataState: "final" | "all";
  /** Última data com dado e dias sem dado: limitação, não zero. */
  atraso: {
    ultimaDataComDado: string | null;
    diasSemDado: string[];
    diasProvisorios: string[];
  } | null;
  numeros: Numeros | null;
  sitemaps: SitemapResumo[] | null;
  inspecoes: Inspecao[] | null;
  limitacoes: string[];
};

export type SitemapResumo = {
  caminho: string | null;
  ultimoEnvio: string | null;
  ultimaLeitura: string | null;
  pendente: boolean | null;
  erros: number | null;
  avisos: number | null;
  porTipo: { tipo: string; enviadas: number | null; indexadas: number | null }[];
};

const num = (v: unknown): number | null => {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export type OpcoesRelatorio = {
  env: Record<string, string | undefined>;
  hoje: Date;
  runId: string;
  /** Quantas URLs prioritárias inspecionar (0 = nenhuma). */
  inspecionar?: number;
  dataState?: "final" | "all";
  cliente?: OpcoesCliente;
};

const LIMITACOES_FIXAS = [
  "O Search Console atrasa 2 a 3 dias; dias recentes são provisórios.",
  "A API omite consultas anônimas: os números por consulta não somam o total (ver consultasOcultas).",
  "A API devolve no máximo 25.000 linhas por pedido; a marca por página usa só as linhas devolvidas.",
  "Posição média é ponderada por impressões; CTR é Σcliques/Σimpressões.",
];

function base(o: OpcoesRelatorio, janela: Janela, propriedade: string, dataState: "final" | "all") {
  return {
    esquema: ESQUEMA_RELATORIO,
    runId: o.runId,
    geradoEm: o.hoje.toISOString(),
    semana: semanaIso(janela.fim),
    fonte: FONTE,
    propriedade,
    periodo: janela,
    dataState,
    atraso: null,
    numeros: null,
    sitemaps: null,
    inspecoes: null,
  } as const;
}

export async function gerarRelatorio(o: OpcoesRelatorio): Promise<Relatorio> {
  const janela = janelaSemanal(o.hoje);
  const propriedade = o.env["GSC_SITE_URL"]?.trim() || PROPRIEDADE_PADRAO;
  const dataState = o.dataState ?? "final";
  const b = base(o, janela, propriedade, dataState);
  const falha = (status: StatusRelatorio, mensagem: string): Relatorio => ({
    ...b,
    status,
    mensagem,
    limitacoes: [],
  });

  let cred;
  try {
    cred = lerCredenciais(o.env);
  } catch (e) {
    if (e instanceof ErroCredenciaisMalformadas)
      return falha("credencial_invalida", "indisponível: credenciais malformadas");
    throw e;
  }
  if (cred === null) return falha("sem_credenciais", "indisponível: sem credenciais");

  const cliente = new ClienteSearchConsole(cred, o.cliente);
  const periodo = { startDate: janela.inicio, endDate: janela.fim, dataState };
  try {
    await cliente.autenticar();

    const [totalLinhas, porData, porConsulta, porPagina, porPaginaConsulta] = await Promise.all([
      cliente.consultar(propriedade, { ...periodo, dimensions: [] }),
      cliente.consultar(propriedade, { ...periodo, dimensions: ["date"] }),
      cliente.consultar(propriedade, { ...periodo, dimensions: ["query"] }),
      cliente.consultar(propriedade, { ...periodo, dimensions: ["page"] }),
      cliente.consultar(propriedade, { ...periodo, dimensions: ["page", "query"] }),
    ]);

    const datas = porData.map((l) => l.keys?.[0] ?? "").filter((d) => d !== "");
    const atraso = {
      ultimaDataComDado: ultimaDataComDado(datas),
      diasSemDado: diasSemDado(janela, datas),
      diasProvisorios: diasProvisorios(janela, o.hoje),
    };

    // Total: a linha sem dimensão; se a API não a trouxe, soma por data.
    const total = agregar(totalLinhas.length > 0 ? totalLinhas : porData);
    const sitemaps = await lerSitemaps(cliente, propriedade);
    const inspecoes = await inspecionarPrioritarias(cliente, propriedade, o.inspecionar ?? 0);

    const limitacoes = [...LIMITACOES_FIXAS];
    if (porConsulta.length >= 25_000 || porPaginaConsulta.length >= 25_000)
      limitacoes.push(
        "Pelo menos um pedido atingiu o limite de 25.000 linhas: há linhas omitidas.",
      );
    if (atraso.diasSemDado.length > 0)
      limitacoes.push(
        `Dias sem linha na série (sem dado, não zero): ${atraso.diasSemDado.join(", ")}.`,
      );
    if (sitemaps === null) limitacoes.push("sitemaps.list indisponível nesta rodada.");
    if (o.inspecionar === undefined || o.inspecionar === 0)
      limitacoes.push("Inspeção de URL não executada (use --inspecionar N).");

    if (porData.length === 0 && totalLinhas.length === 0) {
      return {
        ...b,
        status: "sem_dados",
        mensagem: "A API não devolveu linhas no período (sem dado, não zero).",
        atraso,
        sitemaps,
        inspecoes,
        limitacoes,
      };
    }

    const top = topConsultas(porConsulta);
    return {
      ...b,
      status: "ok",
      mensagem: "ok",
      atraso,
      numeros: {
        total,
        porGrupo: separarPorGrupo(porConsulta),
        consultasOcultas: consultasOcultas(total, agregar(porConsulta)),
        porTipoDePagina: porTipoDePagina(porPagina),
        marcaPorTipoDePagina: marcaPorTipoDePagina(porPaginaConsulta),
        topConsultas: top.itens,
        consultasDescartadasPorPrivacidade: top.descartadasPorPrivacidade,
      },
      sitemaps,
      inspecoes,
      limitacoes,
    };
  } catch (e) {
    if (e instanceof ErroCredenciaisMalformadas)
      return falha("credencial_invalida", "indisponível: credenciais malformadas");
    if (e instanceof ErroFatalCredencial)
      return falha(
        "sem_permissao",
        `indisponível: o Google recusou o acesso (HTTP ${String(e.status)}). Confira se a conta de serviço é usuária da propriedade ${propriedade}.`,
      );
    // 400/401 no token = chave/assinatura inválida; outros HTTP = erro genérico.
    if (e instanceof ErroHttp && (e.status === 400 || e.status === 401))
      return falha(
        "credencial_invalida",
        `indisponível: credencial recusada (HTTP ${String(e.status)})`,
      );
    if (e instanceof ErroHttp || e instanceof ErroTimeout || e instanceof ErroRede)
      return falha("erro", `indisponível: ${e.message}`);
    throw e;
  }
}

async function lerSitemaps(
  cliente: ClienteSearchConsole,
  propriedade: string,
): Promise<SitemapResumo[] | null> {
  try {
    const lista = await cliente.listarSitemaps(propriedade);
    return lista.map((s) => ({
      caminho: s.path ?? null,
      ultimoEnvio: s.lastSubmitted ?? null,
      ultimaLeitura: s.lastDownloaded ?? null,
      pendente: s.isPending ?? null,
      erros: num(s.errors),
      avisos: num(s.warnings),
      porTipo: (s.contents ?? []).map((c) => ({
        tipo: c.type ?? "desconhecido",
        enviadas: num(c.submitted),
        // `indexed` costuma vir ausente: null = a API não informou, não zero.
        indexadas: num(c.indexed),
      })),
    }));
  } catch (e) {
    if (e instanceof ErroFatalCredencial) throw e;
    return null;
  }
}

async function inspecionarPrioritarias(
  cliente: ClienteSearchConsole,
  propriedade: string,
  quantas: number,
): Promise<Inspecao[] | null> {
  const n = Math.min(Math.max(0, Math.floor(quantas)), TETO_INSPECOES, URLS_PRIORITARIAS.length);
  if (n === 0) return null;
  const saida: Inspecao[] = [];
  for (const caminho of URLS_PRIORITARIAS.slice(0, n)) {
    const url = new URL(caminho, propriedade).toString();
    try {
      const r = (await cliente.inspecionar(propriedade, url)).indexStatusResult ?? {};
      saida.push({
        url,
        verdict: r.verdict ?? null,
        coverageState: r.coverageState ?? null,
        googleCanonical: r.googleCanonical ?? null,
        userCanonical: r.userCanonical ?? null,
        canonicalDiverge:
          r.googleCanonical && r.userCanonical ? r.googleCanonical !== r.userCanonical : null,
        lastCrawlTime: r.lastCrawlTime ?? null,
      });
    } catch (e) {
      if (e instanceof ErroFatalCredencial) throw e;
      // Cota ou falha: para aqui, sem insistir; o que já veio fica registrado.
      break;
    }
  }
  return saida;
}

const pct = (v: number | null) => (v === null ? "indisponível" : `${(v * 100).toFixed(1)}%`);
const pos = (v: number | null) => (v === null ? "indisponível" : v.toFixed(1));

function linhaMetricas(nome: string, m: Metricas): string {
  return `| ${nome} | ${String(m.cliques)} | ${String(m.impressoes)} | ${pct(m.ctr)} | ${pos(m.posicaoMedia)} |`;
}

/** Resumo curto em markdown (sem consulta sensível: topConsultas já vem filtrada). */
export function renderizarMarkdown(r: Relatorio): string {
  const l: string[] = [
    `# Search Console — ${r.semana}`,
    "",
    `- Propriedade: ${r.propriedade}`,
    `- Período: ${r.periodo.inicio} a ${r.periodo.fim} (termina ${String(r.periodo.atrasoDias)} dias antes da execução)`,
    `- Fonte: ${r.fonte}; dataState: ${r.dataState}`,
    `- Execução: ${r.runId} (${r.geradoEm})`,
    `- Estado: **${r.status}** — ${r.mensagem}`,
    "",
  ];
  if (r.numeros === null) {
    l.push("Nenhum número nesta rodada. Indisponível não é zero.", "");
    return `${l.join("\n")}\n`;
  }
  const n = r.numeros;
  l.push(
    "| Grupo | Cliques | Impressões | CTR | Posição média |",
    "|---|---:|---:|---:|---:|",
    linhaMetricas("Total", n.total),
    linhaMetricas("Marca", n.porGrupo.marca),
    linhaMetricas("Não marca", n.porGrupo.nao_marca),
    linhaMetricas("Homônimo (JP Odonto)", n.porGrupo.homonimo),
    "",
    `Consultas ocultas pela API (total − soma por consulta): ${String(n.consultasOcultas.cliques)} cliques e ${String(n.consultasOcultas.impressoes)} impressões (${pct(n.consultasOcultas.fracaoImpressoes)} das impressões). Limitação da API, não zero.`,
    "",
    "| Tipo de página | Cliques | Impressões | CTR | Posição média |",
    "|---|---:|---:|---:|---:|",
    ...Object.entries(n.porTipoDePagina).map(([t, m]) => linhaMetricas(t, m)),
    "",
  );
  if (r.atraso !== null)
    l.push(
      `Última data com dado: ${r.atraso.ultimaDataComDado ?? "nenhuma"}. Dias provisórios: ${r.atraso.diasProvisorios.join(", ") || "nenhum"}.`,
      "",
    );
  if (r.sitemaps !== null && r.sitemaps.length > 0) {
    l.push("Sitemaps:");
    for (const s of r.sitemaps)
      l.push(
        `- ${s.caminho ?? "?"}: leitura ${s.ultimaLeitura ?? "n/d"}, erros ${String(s.erros ?? "n/d")}, avisos ${String(s.avisos ?? "n/d")}; ${s.porTipo.map((t) => `${t.tipo} enviadas ${String(t.enviadas ?? "n/d")} / indexadas ${String(t.indexadas ?? "n/d")}`).join("; ")}`,
      );
    l.push("");
  }
  if (r.inspecoes !== null) {
    l.push("Inspeção de URL:");
    for (const i of r.inspecoes)
      l.push(
        `- ${i.url}: ${i.verdict ?? "n/d"} / ${i.coverageState ?? "n/d"}${i.canonicalDiverge === true ? ` (canonical diverge: Google ${i.googleCanonical ?? "?"})` : ""}`,
      );
    l.push("");
  }
  l.push("Limitações:", ...r.limitacoes.map((x) => `- ${x}`), "");
  return `${l.join("\n")}\n`;
}

export type { LinhaApi };
