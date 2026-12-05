/**
 * Validação de scripts/monitor-concorrentes.json.
 * Sem imports com "@/": o script carrega este arquivo pelo Node.
 *
 * O catálogo é de dados PROFISSIONAIS públicos (nome da clínica, unidade,
 * endereço comercial, página oficial). Cada URL precisa dizer de onde veio e
 * quando foi conferida; sem isso, é palpite e não entra.
 */

/** De onde vem a URL: site oficial, ficha de diretório (rotulada) ou nada achado. */
export type TipoFonte = "site_oficial" | "ficha_diretorio" | "nenhuma";

export const TIPOS_FONTE: readonly TipoFonte[] = ["site_oficial", "ficha_diretorio", "nenhuma"];

export type ConcorrenteConfig = {
  nome: string;
  url: string | null;
  /** Como a imprensa/IA escreve o nome. Casamento com fronteira de palavra. */
  apelidos?: string[];
  /** Domínios próprios (sem www); casam também subdomínios. */
  dominios?: string[];
  /** Unidade da rede (ex.: "Freguesia do Ó"); null = marca/profissional sem unidade. */
  unidade?: string | null;
  /** Endereço comercial público, como publicado; null = não confirmado. */
  endereco?: string | null;
  /** Página oficial da UNIDADE (não da rede); null = ainda não identificada. */
  url_oficial?: string | null;
  tipo_fonte?: TipoFonte;
  /** Descrição humana da fonte (qual página, qual verificação). */
  fonte?: string;
  /** AAAA-MM-DD da última verificação humana/automática da URL e do endereço. */
  data_da_verificacao?: string;
  observacao?: string;
  /** Marca com várias unidades: a URL precisa ser a da unidade, nunca a da rede. */
  rede?: boolean;
};

export type HomonimoConfig = {
  nome: string;
  apelidos?: string[];
  dominios?: string[];
  /** Só para documentar que é OUTRA empresa; nunca usado para casar texto. */
  cnpj?: string;
};

export type ConfigMonitor = { concorrentes: ConcorrenteConfig[]; homonimos?: HomonimoConfig[] };

/** Apelidos que casariam com qualquer clínica; proibidos como apelido sozinhos. */
export const APELIDOS_GENERICOS: readonly string[] = [
  "clínica",
  "clinica",
  "oral",
  "odonto",
  "odontologia",
  "dentista",
  "sorriso",
];

/** URL efetiva a coletar: `url` (compatibilidade) ou `url_oficial`. */
export const urlDoConcorrente = (c: ConcorrenteConfig): string | null => {
  const u = c.url ?? c.url_oficial ?? null;
  return u === "" ? null : u;
};

/** Nomes sem URL: aparecem como "pendente de identificação", nunca somem. */
export const pendentes = (cfg: ConfigMonitor): string[] =>
  cfg.concorrentes.filter((c) => urlDoConcorrente(c) === null).map((c) => c.nome);

const DATA = /^\d{4}-\d{2}-\d{2}$/u;

/** Problemas de dados do JSON; vazio = ok. */
export function validarConfig(cfg: ConfigMonitor): string[] {
  const erros: string[] = [];
  const vistos = new Set<string>();
  const nomes = new Set<string>();
  for (const c of cfg.concorrentes) {
    const nomeNorm = c.nome.trim().toLowerCase();
    if (nomes.has(nomeNorm)) erros.push(`${c.nome}: nome duplicado`);
    nomes.add(nomeNorm);
    for (const a of c.apelidos ?? []) {
      if (APELIDOS_GENERICOS.includes(a.trim().toLowerCase())) {
        erros.push(`${c.nome}: apelido genérico "${a}"`);
      }
    }
    if (c.data_da_verificacao !== undefined && !DATA.test(c.data_da_verificacao)) {
      erros.push(`${c.nome}: data_da_verificacao precisa ser AAAA-MM-DD`);
    }
    if (c.tipo_fonte !== undefined && !TIPOS_FONTE.includes(c.tipo_fonte)) {
      erros.push(`${c.nome}: tipo_fonte desconhecido`);
    }
    if (c.url && c.url_oficial && c.url !== c.url_oficial) {
      erros.push(`${c.nome}: url e url_oficial divergem`);
    }
    const url = urlDoConcorrente(c);
    if (url === null) {
      if (c.tipo_fonte !== undefined && c.tipo_fonte !== "nenhuma") {
        erros.push(`${c.nome}: sem URL, mas tipo_fonte não é "nenhuma"`);
      }
      continue;
    }
    let u: URL;
    try {
      u = new URL(url);
    } catch {
      erros.push(`${c.nome}: URL inválida`);
      continue;
    }
    if (u.protocol !== "https:") erros.push(`${c.nome}: a URL precisa ser https`);
    const chave = `${u.host}${u.pathname}`;
    if (vistos.has(chave)) erros.push(`${c.nome}: URL duplicada (${chave})`);
    vistos.add(chave);
    // URL com fonte e data: sem isso é palpite.
    if (c.tipo_fonte === undefined || c.tipo_fonte === "nenhuma") {
      erros.push(`${c.nome}: URL sem tipo_fonte (site_oficial ou ficha_diretorio)`);
    }
    if (c.fonte === undefined || c.fonte.trim() === "") erros.push(`${c.nome}: URL sem fonte`);
    if (c.data_da_verificacao === undefined) erros.push(`${c.nome}: URL sem data_da_verificacao`);
    // Rede com URL só da raiz (sem caminho) = URL da rede, não da unidade.
    if (c.rede === true && (u.pathname === "/" || u.pathname === "")) {
      erros.push(`${c.nome}: marca com várias unidades precisa da URL da unidade, não da rede`);
    }
    if (c.rede === true && (c.unidade ?? "") === "") {
      erros.push(`${c.nome}: marca com várias unidades precisa informar a unidade`);
    }
  }
  return erros;
}

/** Avisos que não impedem a rodada, mas pedem olho humano. */
export function avisosConfig(cfg: ConfigMonitor): string[] {
  const avisos: string[] = [];
  for (const c of cfg.concorrentes) {
    const url = urlDoConcorrente(c);
    if (url !== null && (c.endereco ?? "") === "") avisos.push(`${c.nome}: URL sem endereço`);
    if (url !== null && c.tipo_fonte === "ficha_diretorio") {
      avisos.push(`${c.nome}: a URL é ficha de diretório, não o site oficial`);
    }
  }
  return avisos;
}
