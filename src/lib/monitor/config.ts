/**
 * Validação de scripts/monitor-concorrentes.json.
 * Sem imports com "@/": o script carrega este arquivo pelo Node.
 */
export type ConcorrenteConfig = {
  nome: string;
  url: string | null;
  /** Como a imprensa/IA escreve o nome. Casamento com fronteira de palavra. */
  apelidos?: string[];
  /** Domínios próprios (sem www); casam também subdomínios. */
  dominios?: string[];
};

export type HomonimoConfig = {
  nome: string;
  apelidos?: string[];
  dominios?: string[];
  /** Só para documentar que é OUTRA empresa; nunca usado para casar texto. */
  cnpj?: string;
};

export type ConfigMonitor = { concorrentes: ConcorrenteConfig[]; homonimos?: HomonimoConfig[] };

/** Nomes sem URL: aparecem como "pendente de identificação", nunca somem. */
export const pendentes = (cfg: ConfigMonitor): string[] =>
  cfg.concorrentes.filter((c) => c.url === null || c.url === "").map((c) => c.nome);

/** Problemas de dados do JSON; vazio = ok. */
export function validarConfig(cfg: ConfigMonitor): string[] {
  const erros: string[] = [];
  const vistos = new Set<string>();
  for (const c of cfg.concorrentes) {
    if (c.url === null || c.url === "") continue;
    let u: URL;
    try {
      u = new URL(c.url);
    } catch {
      erros.push(`${c.nome}: URL inválida`);
      continue;
    }
    if (u.protocol !== "https:") erros.push(`${c.nome}: a URL precisa ser https`);
    const chave = `${u.host}${u.pathname}`;
    if (vistos.has(chave)) erros.push(`${c.nome}: URL duplicada (${chave})`);
    vistos.add(chave);
  }
  return erros;
}
