/**
 * Relatório temporal do monitor AEO (AEO-02): só LEITURA dos .jsonl já gravados.
 * Sem imports com "@/": scripts/relatorio-aeo.mjs o carrega pelo Node.
 *
 * Regras de honestidade (todas testadas):
 * - Denominador explícito em toda taxa: consultas VÁLIDAS (status ok, resposta
 *   não vazia). Sem resposta (vazia) e erro (HTTP/timeout/rede) são contados
 *   à parte e nunca viram zero.
 * - Célula com n válidas < mínimo = "inconclusivo"; n = 0 = "não medido".
 * - Só se compara o que tem a MESMA metodologia (conjunto + versão do conjunto
 *   + versão do prompt, e o mesmo modelo por plataforma). Misturar vira recusa.
 * - Métricas de DESCOBERTA (pergunta sem o nome da JP) e de MARCA ficam em
 *   tabelas separadas.
 * - "Participação entre marcas observadas" NÃO é posição nem share of voice:
 *   é menções da JP ÷ (menções da JP + menções de concorrentes) NAS RESPOSTAS
 *   coletadas, com o n impresso.
 * - Amostras manuais (Copilot/Bing, AI Overviews, interfaces de consumo) são
 *   uma série à parte, nunca somada à API.
 */
import { DIRETORIOS_PADRAO, DOMINIO_JP, hostPertence, normalizarUrl } from "./analisar.ts";
import { ehSemResposta, temConfusao } from "./metricas.ts";
import type { AmostraManual, LinhaConsulta } from "./registro.ts";

export const MINIMO_POR_CELULA = 5;

export const AVISO_SHARE =
  "Participação entre marcas observadas = menções da JP ÷ (menções da JP + menções de concorrentes) nas respostas coletadas. Não é posição, ranking nem 'share of voice' de mercado; com n pequeno é ruído.";

export type Situacao = "mensuravel" | "inconclusivo" | "nao_medido";

export type OpcoesRelatorio = {
  minimoPorCelula?: number;
  /** Domínios de concorrentes (do JSON do monitor), para classificar as URLs. */
  dominiosConcorrentes?: readonly string[];
  diretorios?: readonly string[];
};

/** Metodologia comparável: mudar qualquer parte separa as séries. */
export function metodologiaDe(l: LinhaConsulta): string {
  return [
    `conjunto=${l.conjunto ?? "?"}@${l.versaoConjunto ?? "sem-versao"}`,
    `prompt=${l.versaoPrompt ?? "sem-versao"}`,
    `recorte=${l.recorte ?? "nao-registrado"}`,
  ].join(" ");
}

export type LinhaRelatorio = {
  metodologia: string;
  plataforma: string;
  modelo: string;
  tipo: "descoberta" | "marca";
  regiao: string;
  etapa: string;
  mes: string;
  tentadas: number;
  validas: number;
  semResposta: number;
  erros: number;
  errosPorCausa: Record<string, number>;
  mencoes: number;
  taxaMencao: number | null;
  citacoesOficiais: number;
  taxaCitacaoOficial: number | null;
  /** Só respostas válidas de etapa "decisão". */
  validasDecisao: number;
  recomendadasDecisao: number;
  taxaRecomendacaoDecisao: number | null;
  confusoes: number;
  taxaConfusao: number | null;
  /** Menções observadas: JP e concorrentes (soma por resposta). */
  mencoesJp: number;
  mencoesConcorrentes: number;
  shareEntreMarcas: number | null;
  /** Respostas válidas em que a busca web NÃO foi acionada (resposta de memória). */
  semBusca: number;
  situacao: Situacao;
};

export type DistribuicaoUrls = {
  metodologia: string;
  plataforma: string;
  modelo: string;
  citacoes: number;
  porClasse: Record<string, number>;
  porDominio: { dominio: string; n: number }[];
};

export type ResumoManual = {
  plataforma: string;
  amostras: number;
  jpMencionada: number;
  siteOficialCitado: number;
  logadas: number;
};

export type Relatorio = {
  geradoEm: string;
  minimoPorCelula: number;
  totalLinhas: number;
  semCredencial: number;
  /** Linhas v2 (sem versão de conjunto/prompt): ficam num bloco "sem-versao", nunca misturadas às v3. */
  metodologias: string[];
  linhas: LinhaRelatorio[];
  urls: DistribuicaoUrls[];
  manual: ResumoManual[];
  avisos: string[];
};

const taxa = (n: number, d: number): number | null => (d === 0 ? null : n / d);

const ehValida = (l: LinhaConsulta) => l.status === "ok" && (l.resposta ?? "").trim() !== "";

function situacaoDe(validas: number, minimo: number): Situacao {
  if (validas === 0) return "nao_medido";
  return validas < minimo ? "inconclusivo" : "mensuravel";
}

function agregar(
  chave: Pick<
    LinhaRelatorio,
    "metodologia" | "plataforma" | "modelo" | "tipo" | "regiao" | "etapa" | "mes"
  >,
  linhas: readonly LinhaConsulta[],
  minimo: number,
): LinhaRelatorio {
  const tentadas = linhas.filter((l) => l.status === "ok" || l.status === "erro");
  const validas = tentadas.filter(ehValida);
  const semResposta = tentadas.filter(ehSemResposta).length;
  const errosPorCausa: Record<string, number> = {};
  for (const l of tentadas) {
    if (ehValida(l) || ehSemResposta(l)) continue;
    const causa = l.erro ?? "erro_desconhecido";
    errosPorCausa[causa] = (errosPorCausa[causa] ?? 0) + 1;
  }
  const mencoes = validas.filter((l) => l.marcaMencionada).length;
  const oficiais = validas.filter((l) => l.siteCitado).length;
  const decisao = validas.filter((l) => l.estagio === "decisão");
  const recomendadas = decisao.filter((l) => l.recomendada).length;
  const confusoes = validas.filter(temConfusao).length;
  const mencoesConcorrentes = validas.reduce((t, l) => t + l.concorrentesMencionados.length, 0);
  return {
    ...chave,
    tentadas: tentadas.length,
    validas: validas.length,
    semResposta,
    erros: tentadas.length - validas.length - semResposta,
    errosPorCausa,
    mencoes,
    taxaMencao: taxa(mencoes, validas.length),
    citacoesOficiais: oficiais,
    taxaCitacaoOficial: taxa(oficiais, validas.length),
    validasDecisao: decisao.length,
    recomendadasDecisao: recomendadas,
    taxaRecomendacaoDecisao: taxa(recomendadas, decisao.length),
    confusoes,
    taxaConfusao: taxa(confusoes, validas.length),
    mencoesJp: mencoes,
    mencoesConcorrentes,
    shareEntreMarcas: taxa(mencoes, mencoes + mencoesConcorrentes),
    semBusca: validas.filter((l) => l.buscaAcionada === false).length,
    situacao: situacaoDe(validas.length, minimo),
  };
}

const agrupar = <T>(itens: readonly T[], chave: (x: T) => string): Map<string, T[]> => {
  const m = new Map<string, T[]>();
  for (const i of itens) {
    const k = chave(i);
    m.set(k, [...(m.get(k) ?? []), i]);
  }
  return m;
};

function classeDoDominio(dominio: string, o: Required<OpcoesRelatorioInterna>): string {
  if (dominio === DOMINIO_JP) return "oficial";
  if (hostPertence(dominio, "jpodonto.com.br") || hostPertence(dominio, "jpodonto.codental.site"))
    return "homonimo_jp_odonto";
  if (o.diretorios.some((d) => hostPertence(dominio, d))) return "diretorio";
  if (o.dominiosConcorrentes.some((d) => hostPertence(dominio, d))) return "concorrente";
  return "outros";
}
type OpcoesRelatorioInterna = {
  diretorios: readonly string[];
  dominiosConcorrentes: readonly string[];
};

function distribuicao(
  chave: Pick<DistribuicaoUrls, "metodologia" | "plataforma" | "modelo">,
  linhas: readonly LinhaConsulta[],
  o: Required<OpcoesRelatorioInterna>,
): DistribuicaoUrls {
  const porDominio = new Map<string, number>();
  const porClasse: Record<string, number> = {};
  let total = 0;
  for (const l of linhas.filter(ehValida)) {
    const vistas = new Set<string>();
    for (const c of l.citacoes) {
      const norm = c.urlNormalizada ?? normalizarUrl(c.url) ?? c.url;
      if (vistas.has(norm)) continue; // cada URL conta uma vez por resposta
      vistas.add(norm);
      total++;
      const dominio = c.dominio ?? null;
      if (dominio === null) {
        porDominio.set("(não resolvido)", (porDominio.get("(não resolvido)") ?? 0) + 1);
        porClasse["nao_resolvido"] = (porClasse["nao_resolvido"] ?? 0) + 1;
        continue;
      }
      const d = dominio.toLowerCase().replace(/^www\./u, "");
      porDominio.set(d, (porDominio.get(d) ?? 0) + 1);
      const cl = classeDoDominio(d, o);
      porClasse[cl] = (porClasse[cl] ?? 0) + 1;
    }
  }
  return {
    ...chave,
    citacoes: total,
    porClasse,
    porDominio: [...porDominio.entries()]
      .map(([dominio, n]) => ({ dominio, n }))
      .sort((a, b) => b.n - a.n || a.dominio.localeCompare(b.dominio))
      .slice(0, 20),
  };
}

export function resumirManuais(amostras: readonly AmostraManual[]): ResumoManual[] {
  return [...agrupar(amostras, (a) => a.plataforma).entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([plataforma, v]) => ({
      plataforma,
      amostras: v.length,
      jpMencionada: v.filter((a) => a.jpMencionada).length,
      siteOficialCitado: v.filter((a) => a.siteOficialCitado).length,
      logadas: v.filter((a) => a.logado).length,
    }));
}

export function montarRelatorio(
  todas: readonly LinhaConsulta[],
  manuais: readonly AmostraManual[],
  opcoes: OpcoesRelatorio = {},
  agora: Date = new Date(),
): Relatorio {
  const minimo = opcoes.minimoPorCelula ?? MINIMO_POR_CELULA;
  const o = {
    diretorios: opcoes.diretorios ?? DIRETORIOS_PADRAO,
    dominiosConcorrentes: opcoes.dominiosConcorrentes ?? [],
  };
  const semCredencial = todas.filter((l) => l.status === "sem_credencial").length;
  const feitas = todas.filter((l) => l.status === "ok" || l.status === "erro");
  const linhas: LinhaRelatorio[] = [];

  const chaveBase = (l: LinhaConsulta) =>
    [
      metodologiaDe(l),
      l.plataforma,
      l.modeloPedido,
      l.tipo ?? "descoberta",
      l.data.slice(0, 7),
    ].join("\u0000");
  for (const [k, grupo] of agrupar(feitas, chaveBase)) {
    const [metodologia, plataforma, modelo, tipo, mes] = k.split("\u0000") as [
      string,
      string,
      string,
      "descoberta" | "marca",
      string,
    ];
    const base = { metodologia, plataforma, modelo, tipo, mes };
    linhas.push(agregar({ ...base, regiao: "todas", etapa: "todas" }, grupo, minimo));
    for (const [rg, porRegiao] of agrupar(grupo, (l) => l.regiao ?? "(sem região)")) {
      for (const [et, porEtapa] of agrupar(porRegiao, (l) => l.estagio ?? "(sem etapa)")) {
        linhas.push(agregar({ ...base, regiao: rg, etapa: et }, porEtapa, minimo));
      }
    }
  }
  linhas.sort((a, b) =>
    [a.metodologia, a.plataforma, a.tipo, a.mes, a.regiao, a.etapa]
      .join("\u0000")
      .localeCompare(
        [b.metodologia, b.plataforma, b.tipo, b.mes, b.regiao, b.etapa].join("\u0000"),
      ),
  );

  const urls = [
    ...agrupar(feitas, (l) => [metodologiaDe(l), l.plataforma, l.modeloPedido].join("\u0000")),
  ]
    .map(([k, v]) => {
      const [metodologia, plataforma, modelo] = k.split("\u0000") as [string, string, string];
      return distribuicao({ metodologia, plataforma, modelo }, v, o);
    })
    .sort((a, b) =>
      `${a.metodologia}${a.plataforma}`.localeCompare(`${b.metodologia}${b.plataforma}`),
    );

  const metodologias = [...new Set(feitas.map(metodologiaDe))].sort();
  const avisos: string[] = [];
  if (feitas.length === 0)
    avisos.push("NÃO MEDIDO: nenhuma consulta real foi gravada ainda (nenhuma taxa existe).");
  if (metodologias.length > 1)
    avisos.push(
      `Há ${String(metodologias.length)} metodologias diferentes; elas aparecem separadas e NÃO são comparáveis entre si: ${metodologias.join(" | ")}.`,
    );
  const modelosPorPlataforma = new Map<string, Set<string>>();
  for (const l of feitas)
    modelosPorPlataforma.set(
      l.plataforma,
      (modelosPorPlataforma.get(l.plataforma) ?? new Set()).add(l.modeloPedido),
    );
  for (const [pl, ms] of modelosPorPlataforma)
    if (ms.size > 1)
      avisos.push(
        `${pl}: mais de um modelo na série (${[...ms].join(", ")}). Trocar o modelo muda a série; não compare entre eles.`,
      );
  if (metodologias.some((m) => m.includes("sem-versao")))
    avisos.push(
      "Linhas do esquema v2 não registram versão do conjunto nem do prompt: ficam num bloco 'sem-versao'.",
    );

  return {
    geradoEm: agora.toISOString(),
    minimoPorCelula: minimo,
    totalLinhas: todas.length,
    semCredencial,
    metodologias,
    linhas,
    urls,
    manual: resumirManuais(manuais),
    avisos,
  };
}

// ---------------------------------------------------------------------------
// Baseline: comparar dois meses SÓ com a mesma metodologia e o mesmo modelo.
// ---------------------------------------------------------------------------

export type ComparacaoBaseline =
  | {
      plataforma: string;
      tipo: string;
      recusada: true;
      motivo: string;
    }
  | {
      plataforma: string;
      tipo: string;
      recusada: false;
      modelo: string;
      metodologia: string;
      base: {
        mes: string;
        validas: number;
        taxaMencao: number | null;
        taxaCitacaoOficial: number | null;
      };
      atual: {
        mes: string;
        validas: number;
        taxaMencao: number | null;
        taxaCitacaoOficial: number | null;
      };
      conclusiva: boolean;
      deltaMencaoPp: number | null;
      deltaCitacaoOficialPp: number | null;
    };

export function compararBaseline(
  relatorio: Relatorio,
  mesBase: string,
  mesAtual: string,
): ComparacaoBaseline[] {
  const totais = relatorio.linhas.filter((l) => l.regiao === "todas" && l.etapa === "todas");
  const pares = new Set(totais.map((l) => `${l.plataforma}\u0000${l.tipo}`));
  const saida: ComparacaoBaseline[] = [];
  for (const par of [...pares].sort()) {
    const [plataforma, tipo] = par.split("\u0000") as [string, string];
    const doMes = (mes: string) =>
      totais.filter((l) => l.plataforma === plataforma && l.tipo === tipo && l.mes === mes);
    const b = doMes(mesBase);
    const a = doMes(mesAtual);
    if (b.length === 0 || a.length === 0) {
      saida.push({
        plataforma,
        tipo,
        recusada: true,
        motivo: `sem dados em ${b.length === 0 ? mesBase : mesAtual}`,
      });
      continue;
    }
    const chaves = (v: LinhaRelatorio[]) =>
      v.map((l) => `${l.metodologia} / modelo=${l.modelo}`).sort();
    if (b.length > 1 || a.length > 1 || chaves(b)[0] !== chaves(a)[0]) {
      saida.push({
        plataforma,
        tipo,
        recusada: true,
        motivo: `metodologia ou modelo diferente entre ${mesBase} (${chaves(b).join(" ; ")}) e ${mesAtual} (${chaves(a).join(" ; ")}): comparação recusada`,
      });
      continue;
    }
    const lb = b[0] as LinhaRelatorio;
    const la = a[0] as LinhaRelatorio;
    const conclusiva = lb.situacao === "mensuravel" && la.situacao === "mensuravel";
    const pp = (x: number | null, y: number | null) =>
      conclusiva && x !== null && y !== null ? Math.round((y - x) * 1000) / 10 : null;
    saida.push({
      plataforma,
      tipo,
      recusada: false,
      modelo: la.modelo,
      metodologia: la.metodologia,
      base: {
        mes: mesBase,
        validas: lb.validas,
        taxaMencao: lb.taxaMencao,
        taxaCitacaoOficial: lb.taxaCitacaoOficial,
      },
      atual: {
        mes: mesAtual,
        validas: la.validas,
        taxaMencao: la.taxaMencao,
        taxaCitacaoOficial: la.taxaCitacaoOficial,
      },
      conclusiva,
      deltaMencaoPp: pp(lb.taxaMencao, la.taxaMencao),
      deltaCitacaoOficialPp: pp(lb.taxaCitacaoOficial, la.taxaCitacaoOficial),
    });
  }
  return saida;
}

// ---------------------------------------------------------------------------
// Saídas
// ---------------------------------------------------------------------------

/** Taxa com o denominador sempre junto; null vira "não medido". */
export function formatarCelula(k: number, n: number, minimo: number): string {
  if (n === 0) return "não medido (n=0)";
  const pct = `${((k / n) * 100).toFixed(1)}% (${String(k)}/${String(n)})`;
  return n < minimo ? `${pct} inconclusivo` : pct;
}

const rotuloSituacao: Record<Situacao, string> = {
  mensuravel: "ok",
  inconclusivo: "inconclusivo",
  nao_medido: "não medido",
};

export function relatorioMarkdown(r: Relatorio, baseline: ComparacaoBaseline[] = []): string {
  const m = r.minimoPorCelula;
  const L: string[] = [
    "# Relatório AEO (monitor de IA via API)",
    "",
    `Gerado em ${r.geradoEm}. ${String(r.totalLinhas)} linhas lidas; ${String(r.semCredencial)} de sem_credencial (fora de todo denominador).`,
    "",
    "**Como ler.** Denominador de toda taxa = consultas VÁLIDAS (resposta não vazia). 'Sem resposta' (texto vazio) e 'erros' (HTTP, timeout, rede) são contados à parte e nunca viram zero. " +
      `Célula com menos de ${String(m)} válidas é 'inconclusivo'; sem nenhuma, 'não medido'. Descoberta (pergunta sem o nome da JP) e marca ficam em tabelas separadas.`,
    "",
    `**Participação entre marcas observadas.** ${AVISO_SHARE}`,
    "",
  ];
  for (const a of r.avisos) L.push(`> ${a}`);
  if (r.avisos.length > 0) L.push("");
  for (const tipo of ["descoberta", "marca"] as const) {
    const doTipo = r.linhas.filter((l) => l.tipo === tipo);
    L.push(`## Métricas de ${tipo === "descoberta" ? "descoberta (principal)" : "marca"}`, "");
    if (doTipo.length === 0) {
      L.push("Não medido: nenhuma consulta deste tipo.", "");
      continue;
    }
    L.push(
      "| Metodologia | Plataforma | Modelo | Mês | Região | Etapa | Tentadas | Válidas | Sem resposta | Erros | Sem busca (k/n) | Menção | Citação oficial | Recomendação (só decisão) | Confusão JP Odonto | Participação entre marcas (n) | Situação |",
      "| --- | --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- | --- | --- | --- |",
    );
    for (const l of doTipo) {
      const erros =
        l.erros === 0
          ? "0"
          : `${String(l.erros)} (${Object.entries(l.errosPorCausa)
              .map(([c, n]) => `${c}: ${String(n)}`)
              .join(", ")})`;
      const share =
        l.shareEntreMarcas === null
          ? "não medido (n=0)"
          : `${(l.shareEntreMarcas * 100).toFixed(1)}% (n=${String(l.mencoesJp + l.mencoesConcorrentes)})`;
      L.push(
        `| ${l.metodologia} | ${l.plataforma} | ${l.modelo} | ${l.mes} | ${l.regiao} | ${l.etapa} | ${String(l.tentadas)} | ${String(l.validas)} | ${String(l.semResposta)} | ${erros} | ${String(l.semBusca)}/${String(l.validas)} | ${formatarCelula(l.mencoes, l.validas, m)} | ${formatarCelula(l.citacoesOficiais, l.validas, m)} | ${l.validasDecisao === 0 ? "não medido (n=0)" : formatarCelula(l.recomendadasDecisao, l.validasDecisao, m)} | ${formatarCelula(l.confusoes, l.validas, m)} | ${share} | ${rotuloSituacao[l.situacao]} |`,
      );
    }
    L.push("");
  }
  L.push("## Distribuição de URLs citadas (cada URL conta uma vez por resposta válida)", "");
  if (r.urls.length === 0) L.push("Não medido: nenhuma citação gravada.", "");
  for (const u of r.urls) {
    L.push(
      `### ${u.plataforma} (${u.modelo}) — ${u.metodologia}`,
      "",
      `Citações: ${String(u.citacoes)}. Por classe: ${
        Object.entries(u.porClasse)
          .map(([c, n]) => `${c} ${String(n)}`)
          .join(", ") || "nenhuma"
      }.`,
      "",
    );
    if (u.porDominio.length > 0) {
      L.push(
        "| Domínio | Citações |",
        "| --- | ---: |",
        ...u.porDominio.map((d) => `| ${d.dominio} | ${String(d.n)} |`),
        "",
      );
    }
  }
  if (baseline.length > 0) {
    L.push("## Comparação com baseline", "");
    for (const c of baseline) {
      if (c.recusada) L.push(`- ${c.plataforma}/${c.tipo}: RECUSADA — ${c.motivo}`);
      else
        L.push(
          `- ${c.plataforma}/${c.tipo} (${c.modelo}): menção ${c.deltaMencaoPp === null ? "inconclusivo" : `${String(c.deltaMencaoPp)} p.p.`}, citação oficial ${c.deltaCitacaoOficialPp === null ? "inconclusivo" : `${String(c.deltaCitacaoOficialPp)} p.p.`} (${c.base.mes}: n=${String(c.base.validas)}; ${c.atual.mes}: n=${String(c.atual.validas)}).`,
        );
    }
    L.push("");
  }
  L.push("## Amostras manuais (série à parte; NUNCA somada à API)", "");
  if (r.manual.length === 0) L.push("Não medido: nenhuma amostra manual registrada.", "");
  else {
    L.push(
      "Contagens simples de observações de uma pessoa (conta, local e histórico variam): não são taxas e não se comparam com as da API.",
      "",
      "| Plataforma | Amostras | JP mencionada | Site oficial citado | Logadas |",
      "| --- | ---: | ---: | ---: | ---: |",
      ...r.manual.map(
        (x) =>
          `| ${x.plataforma} | ${String(x.amostras)} | ${String(x.jpMencionada)} | ${String(x.siteOficialCitado)} | ${String(x.logadas)} |`,
      ),
      "",
    );
  }
  return L.join("\n");
}

const celulaCsv = (v: string | number | null): string => {
  const t = v === null ? "" : String(v);
  return /[",\n;]/u.test(t) ? `"${t.replace(/"/gu, '""')}"` : t;
};

/** CSV com uma linha por célula; taxas vazias = não medido (nunca 0). */
export function relatorioCsv(r: Relatorio): string {
  const cab = [
    "metodologia",
    "plataforma",
    "modelo",
    "tipo",
    "mes",
    "regiao",
    "etapa",
    "tentadas",
    "validas",
    "sem_resposta",
    "erros",
    "mencoes",
    "taxa_mencao",
    "citacoes_oficiais",
    "taxa_citacao_oficial",
    "validas_decisao",
    "recomendadas_decisao",
    "taxa_recomendacao_decisao",
    "confusoes",
    "taxa_confusao",
    "mencoes_jp",
    "mencoes_concorrentes",
    "participacao_entre_marcas",
    "sem_busca",
    "situacao",
  ];
  const linhas = r.linhas.map((l) =>
    [
      l.metodologia,
      l.plataforma,
      l.modelo,
      l.tipo,
      l.mes,
      l.regiao,
      l.etapa,
      l.tentadas,
      l.validas,
      l.semResposta,
      l.erros,
      l.mencoes,
      l.taxaMencao,
      l.citacoesOficiais,
      l.taxaCitacaoOficial,
      l.validasDecisao,
      l.recomendadasDecisao,
      l.taxaRecomendacaoDecisao,
      l.confusoes,
      l.taxaConfusao,
      l.mencoesJp,
      l.mencoesConcorrentes,
      l.shareEntreMarcas,
      l.semBusca,
      l.situacao,
    ]
      .map(celulaCsv)
      .join(","),
  );
  return [cab.join(","), ...linhas].join("\n") + "\n";
}
