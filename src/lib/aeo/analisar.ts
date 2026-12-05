/**
 * Análise de UMA resposta de mecanismo de IA, sem rede e sem efeito colateral.
 * Usada por scripts/monitor-aeo.mjs; separada para ser testada.
 *
 * Sem imports com "@/": o script a carrega direto pelo Node (type stripping).
 *
 * Princípio: falso positivo de menção infla a métrica e leva a decisão errada.
 * Todo casamento de nome usa FRONTEIRA de palavra Unicode (\b não serve com
 * acento) e nunca o primeiro token do nome ("Clínica", "Oral" casavam em quase
 * toda resposta de saúde bucal).
 */
/**
 * `dominio` ausente = o chamador deduz do URL; `null` = domínio NÃO resolvido
 * (ex.: redirecionamento vertexaisearch do Gemini sem título com domínio).
 */
export type Citacao = { url: string; titulo?: string; dominio?: string | null };

export type ConcorrenteAnalise = {
  nome: string;
  /** Formas de escrever o nome. Sem apelido explícito, vale o nome inteiro. */
  apelidos?: readonly string[];
  dominios?: readonly string[];
};

export type HomonimoAnalise = ConcorrenteAnalise;

export type Analise = {
  marcaMencionada: boolean;
  /** A marca foi reconhecida só por telefone/CEP da clínica, sem o nome. */
  marcaPorContato: boolean;
  /** Citação do site oficial (apex ou www). Subdomínio NÃO conta: decisão testada. */
  siteCitado: boolean;
  urlsDaJp: string[];
  /** Instagram/Facebook oficiais: contados à parte, não são o site. */
  perfisOficiais: string[];
  /** A JP aparece como opção/recomendação — HEURÍSTICA, ver HEURISTICA_RECOMENDADA. */
  recomendada: boolean;
  concorrentesMencionados: string[];
  urlsConcorrentes: { nome: string; url: string }[];
  /** JP Odonto (outra empresa) apareceu no texto ou nas fontes. */
  homonimoDetectado: boolean;
  urlsCitadas: string[];
  /** Versão normalizada (ver normalizarUrl) de cada URL citada, mesma ordem de `urlsCitadas`. */
  urlsNormalizadas: (string | null)[];
  /** Formas do nome da JP encontradas no texto (minúsculas), na ordem de aparição. */
  marcaNomes: string[];
  /** Trecho (até ~200 caracteres) ao redor da primeira menção; null sem menção. */
  evidenciaMencao: string | null;
  /** Alias aprovado (ex.: Dra. Juliana Pelisser) SEM o nome da clínica: contado à parte. */
  mencaoPorAlias: boolean;
  classeEvidencia: ClasseEvidencia;
  /** Demais classes que também valem para a resposta (a principal não se repete). */
  classesSecundarias: string[];
  urlsDiretorio: string[];
};

/**
 * Classe PRINCIPAL e mutuamente exclusiva da resposta, por prioridade:
 * confusao_entidade > citacao_oficial > citacao_diretorio > mencao_sem_citacao
 * > mencao_por_alias > ausencia. As demais que valem vão em `classesSecundarias`.
 */
export const CLASSES_EVIDENCIA = [
  "confusao_entidade",
  "citacao_oficial",
  "citacao_diretorio",
  "mencao_sem_citacao",
  "mencao_por_alias",
  "ausencia",
] as const;
export type ClasseEvidencia = (typeof CLASSES_EVIDENCIA)[number];

export type OpcoesAnalise = {
  /** Domínios de diretório/agregador (config em docs/auditoria/aeo-conjuntos/diretorios.json). */
  diretorios?: readonly string[];
  /** Apelidos APROVADOS pela clínica (contam como "por alias", nunca como menção à marca). */
  aliasesAprovados?: readonly string[];
  /** Apelidos ambíguos (usados por outra empresa): só marcados como secundária, nunca contados. */
  aliasesAmbiguos?: readonly string[];
};

export const DIRETORIOS_PADRAO: readonly string[] = [
  "dentmap.com.br",
  "doctoralia.com.br",
  "encontreumdentista.com.br",
  "apontador.com.br",
  "comerciosaopaulo.com.br",
  "saopauloguiafacil.com.br",
  "idealconsulta.com.br",
  "guiamais.com.br",
  "telelistas.net",
  "casadosdados.com.br",
  "consultasocio.com",
  "empresas.serasaexperian.com.br",
];

export const ALIASES_APROVADOS_PADRAO: readonly string[] = [
  "Dra. Juliana Pelisser Barbosa",
  "Juliana Pelisser Barbosa",
  "Dra. Juliana Pelisser",
];
/** "Sempre Sorrindo" também nomeia outra rede em Pirituba: decisão da clínica pendente. */
export const ALIASES_AMBIGUOS_PADRAO: readonly string[] = ["Sempre Sorrindo"];

/**
 * URL canônica para contar/agrupar: esquema e host em minúsculas, sem `www.`,
 * sem fragmento, sem utm_ (e gclid, fbclid), sem barra final. Inválida ou não
 * http(s) = null (nunca lança).
 */
export function normalizarUrl(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  const host = u.hostname.toLowerCase().replace(/^www\./u, "");
  if (host === "") return null;
  const params = [...u.searchParams.entries()].filter(
    ([k]) => !/^utm_/iu.test(k) && !["gclid", "fbclid", "msclkid"].includes(k.toLowerCase()),
  );
  const consulta = new URLSearchParams(params).toString();
  const caminho = u.pathname.replace(/\/+$/u, "");
  return `${u.protocol}//${host}${u.port === "" ? "" : `:${u.port}`}${caminho}${consulta === "" ? "" : `?${consulta}`}`;
}

/** Host exato ou subdomínio de `dominio`; nunca por sufixo de texto ("evil-dominio.com" não casa). */
export const hostPertence = (host: string, dominio: string): boolean =>
  host === dominio || host.endsWith(`.${dominio}`);

export const DOMINIO_JP = "jpclinicaodontologica.com.br";

/**
 * Homônimo conhecido. CNPJ 33.241.158/0001-02 é outra empresa: "JP Odonto" não
 * é a JP Clínica Integrada Odontológica e nunca conta como menção a ela.
 */
export const HOMONIMOS_PADRAO: readonly HomonimoAnalise[] = [
  {
    nome: "JP Odonto",
    apelidos: ["JP Odonto"],
    dominios: ["jpodonto.com.br", "jpodonto.codental.site"],
  },
];

export const HEURISTICA_RECOMENDADA =
  "recomendada = a JP aparece (a) entre os 5 primeiros itens de uma lista ou (b) numa frase " +
  "com verbo de indicação (recomend*, indic*, sugir*, 'boa opção', 'opções') sem negação. " +
  "É uma regra simples e determinística; confira amostras à mão antes de decidir algo.";

/**
 * Telefones e CEP vêm de src/lib/jp.ts; o teste confere que não divergiram.
 * Os dois números contam: o principal (WhatsApp, o do Perfil no Google) e o
 * fixo, que muitas fontes antigas ainda citam.
 */
export const TELEFONE_JP_DIGITOS = "11976165117";
export const TELEFONE_FIXO_JP_DIGITOS = "1139759902";
export const CEP_JP_DIGITOS = "02934201";

const L = "\\p{L}\\p{N}";
const comFronteira = (corpo: string) => new RegExp(`(?<![${L}])(?:${corpo})(?![${L}])`, "iu");
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
const MARCA = comFronteira("JP\\s+Cl[ií]nica|jpclinicaodontologica");
const TELEFONE =
  /(?<!\d)(?:\+?55[\s.-]*)?\(?11\)?[\s.-]*(?:3975[\s.-]?9902|9[\s.-]?7616[\s.-]?5117)(?!\d)/u;
const CEP = /(?<!\d)02934[\s.-]?201(?!\d)/u;

function hostDe(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

const doDominio = (host: string, dominio: string) => hostPertence(host, dominio);

function regexDeNomes(c: ConcorrenteAnalise): RegExp | null {
  const nomes = (c.apelidos ?? [c.nome]).filter((n) => n.trim() !== "");
  if (nomes.length === 0) return null;
  return comFronteira(nomes.map((n) => escapar(n.trim()).replace(/\s+/gu, "\\s+")).join("|"));
}

const normalizarCitacao = (c: string | Citacao): Citacao =>
  typeof c === "string" ? { url: c } : c;

/** Domínio efetivo: o declarado (ex.: título do chunk do Gemini) ou o do URL. */
function dominioDe(c: Citacao): string | null {
  return (c.dominio ?? hostDe(c.url))?.toLowerCase().replace(/^www\./u, "") ?? null;
}

const VERBOS_INDICACAO =
  /recomend|indic(?:a|o|am|ad[oa]s?|aç)|sugir|sugest|boa\s+op[cç][aã]o|boas\s+op[cç][õo]es|op[cç][õo]es?\s+(?:inclu|s[aã]o|como|na regi)|destac/iu;
const NEGACAO =
  /\bn[ãa]o\s+(?:encontr|recomend|indic|consegui|identific|h[áa]|existe|localiz)|nenhum[ao]?\s|sem\s+informa/iu;
const ITEM_DE_LISTA = /^\s*(?:\d{1,2}[.)]|[-*•–])\s+(.*)$/u;

/** Regra (a)+(b) de HEURISTICA_RECOMENDADA. */
export function detectarRecomendacao(texto: string): boolean {
  const linhas = texto.split(/\r?\n/u);
  let posicao = 0;
  let naLista = false;
  for (const linha of linhas) {
    const m = ITEM_DE_LISTA.exec(linha);
    if (m === null) {
      if (linha.trim() !== "") naLista = false;
      continue;
    }
    if (!naLista) {
      naLista = true;
      posicao = 0;
    }
    posicao++;
    if (posicao <= 5 && MARCA.test(m[1] ?? "") && !NEGACAO.test(m[1] ?? "")) return true;
  }
  for (const frase of texto.split(/(?<=[.!?])\s+|\n+/u)) {
    if (MARCA.test(frase) && VERBOS_INDICACAO.test(frase) && !NEGACAO.test(frase)) return true;
  }
  return false;
}

export function analisarResposta(
  texto: string,
  citacoesEntrada: readonly (string | Citacao)[],
  concorrentes: readonly (string | ConcorrenteAnalise)[],
  homonimos: readonly HomonimoAnalise[] = HOMONIMOS_PADRAO,
  opcoes: OpcoesAnalise = {},
): Analise {
  const vistas = new Set<string>();
  const citacoes: Citacao[] = [];
  for (const c of citacoesEntrada.map(normalizarCitacao)) {
    if (vistas.has(c.url)) continue;
    vistas.add(c.url);
    citacoes.push(c);
  }

  const urlsDaJp: string[] = [];
  const perfisOficiais: string[] = [];
  const urlsConcorrentes: { nome: string; url: string }[] = [];
  const urlsDiretorio: string[] = [];
  const diretorios = opcoes.diretorios ?? DIRETORIOS_PADRAO;
  let homonimoNasFontes = false;
  const cfgConcorrentes: ConcorrenteAnalise[] = concorrentes.map((c) =>
    typeof c === "string" ? { nome: c } : c,
  );

  for (const c of citacoes) {
    const dom = dominioDe(c);
    if (dom === null) continue;
    // Site oficial: só o apex e o www. Subdomínio (blog.…) é decisão explícita
    // de NÃO contar até a clínica ter um subdomínio real.
    if (dom === DOMINIO_JP) urlsDaJp.push(c.url);
    const caminho = (() => {
      try {
        return new URL(c.url).pathname.toLowerCase();
      } catch {
        return "";
      }
    })();
    if (
      (dom === "instagram.com" || dom === "facebook.com") &&
      caminho.replace(/^\/|\/$/gu, "").startsWith("jpclinicaodontologica")
    ) {
      perfisOficiais.push(c.url);
    }
    if (diretorios.some((d) => doDominio(dom, d))) urlsDiretorio.push(c.url);
    for (const h of homonimos) {
      if ((h.dominios ?? []).some((d) => doDominio(dom, d))) homonimoNasFontes = true;
    }
    for (const k of cfgConcorrentes) {
      if ((k.dominios ?? []).some((d) => doDominio(dom, d))) {
        urlsConcorrentes.push({ nome: k.nome, url: c.url });
      }
    }
  }

  const mencionados: string[] = [];
  for (const k of cfgConcorrentes) {
    const re = regexDeNomes(k);
    const porUrl = urlsConcorrentes.some((u) => u.nome === k.nome);
    if ((re !== null && re.test(texto)) || porUrl) mencionados.push(k.nome);
  }

  const homonimoNoTexto = homonimos.some((h) => regexDeNomes(h)?.test(texto) === true);
  const nome = MARCA.test(texto);
  const contato = TELEFONE.test(texto) || CEP.test(texto);
  const aliases = regexDeNomes({
    nome: "alias",
    apelidos: opcoes.aliasesAprovados ?? ALIASES_APROVADOS_PADRAO,
  });
  const ambiguos = regexDeNomes({
    nome: "ambiguo",
    apelidos: opcoes.aliasesAmbiguos ?? ALIASES_AMBIGUOS_PADRAO,
  });
  const porAlias = !nome && aliases?.test(texto) === true;
  const siteCitado = urlsDaJp.length > 0;
  const marcaPresente = nome || contato || siteCitado;

  const confusaoTexto = homonimoNoTexto && !marcaPresente;
  const confusaoFonte = homonimoNasFontes && marcaPresente;
  const confusao = confusaoTexto || confusaoFonte;
  // Diretório só conta como evidência da JP quando a resposta menciona a marca
  // ou o próprio link do diretório é da JP (jp-clinica…): diretório solto é ruído.
  const diretorioDaJp = urlsDiretorio.filter((u) => nome || /jp-?clinica|jpclinica/iu.test(u));
  const classes: ClasseEvidencia[] = [];
  if (confusaoTexto || (confusaoFonte && !siteCitado)) classes.push("confusao_entidade");
  if (siteCitado) classes.push("citacao_oficial");
  if (diretorioDaJp.length > 0) classes.push("citacao_diretorio");
  if ((nome || contato) && !siteCitado && diretorioDaJp.length === 0)
    classes.push("mencao_sem_citacao");
  if (porAlias) classes.push("mencao_por_alias");
  const principal: ClasseEvidencia = classes[0] ?? "ausencia";
  const secundarias: string[] = classes.slice(1);
  if (confusao && principal !== "confusao_entidade") secundarias.push("confusao_entidade");
  if (ambiguos?.test(texto) === true) secundarias.push("alias_ambiguo");

  const nomes = new Set<string>();
  const globalMarca = new RegExp(MARCA.source, "giu");
  const achados: { indice: number; trecho: string }[] = [];
  for (const m of texto.matchAll(globalMarca)) {
    nomes.add(m[0].replace(/\s+/gu, " ").toLowerCase());
    achados.push({ indice: m.index, trecho: m[0] });
  }
  if (!nome && aliases !== null) {
    const m = aliases.exec(texto);
    if (m !== null) {
      nomes.add(m[0].replace(/\s+/gu, " ").toLowerCase());
      achados.push({ indice: m.index, trecho: m[0] });
    }
  }
  const tel = TELEFONE.exec(texto) ?? CEP.exec(texto);
  if (achados.length === 0 && tel !== null) achados.push({ indice: tel.index, trecho: tel[0] });
  achados.sort((x, y) => x.indice - y.indice);
  const primeiro = achados[0];
  const evidencia =
    primeiro === undefined
      ? null
      : texto
          .slice(Math.max(0, primeiro.indice - 100), primeiro.indice + primeiro.trecho.length + 100)
          .replace(/\s+/gu, " ")
          .trim();

  return {
    marcaMencionada: nome || contato,
    marcaPorContato: !nome && contato,
    siteCitado,
    urlsDaJp,
    perfisOficiais,
    recomendada: nome && detectarRecomendacao(texto),
    concorrentesMencionados: mencionados,
    urlsConcorrentes,
    homonimoDetectado: homonimoNoTexto || homonimoNasFontes,
    urlsCitadas: citacoes.map((c) => c.url),
    urlsNormalizadas: citacoes.map((c) => normalizarUrl(c.url)),
    marcaNomes: [...nomes],
    evidenciaMencao: evidencia,
    mencaoPorAlias: porAlias,
    classeEvidencia: principal,
    classesSecundarias: secundarias,
    urlsDiretorio,
  };
}
