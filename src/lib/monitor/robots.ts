/**
 * robots.txt conforme o RFC 9309, para o monitor de concorrentes ler com
 * educação. Sem imports com "@/": o script carrega este arquivo pelo Node.
 *
 * Por que não o parser antigo (só "User-agent: *" e startsWith): ele ignorava
 * Allow, curingas e o grupo do nosso próprio agente, e tratava robots.txt
 * fora do ar como "tudo permitido". Aqui a dúvida resolve para NÃO coletar.
 */
export type RegraRobots = { permitir: boolean; padrao: string };
export type GrupoRobots = {
  agentes: string[];
  regras: RegraRobots[];
  /** Crawl-delay do grupo em segundos (não é do RFC 9309, mas é pedido do dono do site). */
  atrasoSegundos?: number;
};

/** Teto de bytes lidos do robots.txt (RFC 9309, 2.5: pelo menos 500 KiB são analisados). */
export const MAX_BYTES_ROBOTS = 500 * 1024;
export type Robots = { grupos: GrupoRobots[]; sitemaps: string[] };

/** Nosso token de produto, o que vem antes da "/" do User-Agent. */
export const TOKEN_AGENTE = "JPClinicaMonitor";

export function parsearRobots(texto: string): Robots {
  const grupos: GrupoRobots[] = [];
  const sitemaps: string[] = [];
  let atual: GrupoRobots | null = null;
  let lendoAgentes = false;
  for (const bruta of (texto.charCodeAt(0) === 0xfeff ? texto.slice(1) : texto).split(/\r?\n/u)) {
    const linha = bruta.replace(/#.*$/u, "").trim();
    if (linha === "") continue;
    const i = linha.indexOf(":");
    if (i < 0) continue;
    const chave = linha.slice(0, i).trim().toLowerCase();
    const valor = linha.slice(i + 1).trim();
    if (chave === "sitemap") {
      if (valor !== "") sitemaps.push(valor);
    } else if (chave === "user-agent") {
      // Várias User-agent seguidas formam UM grupo; a primeira regra o fecha.
      if (atual === null || !lendoAgentes) {
        atual = { agentes: [], regras: [] };
        grupos.push(atual);
      }
      atual.agentes.push(valor.toLowerCase());
      lendoAgentes = true;
    } else {
      // Qualquer outra diretiva (Allow, Disallow, Crawl-delay, Host, desconhecida)
      // fecha a lista de agentes: um User-agent depois dela abre OUTRO grupo.
      lendoAgentes = false;
      if (atual === null) continue;
      if (chave === "allow" || chave === "disallow") {
        // Disallow vazio = nada proibido; Allow vazio não diz nada.
        if (valor !== "") atual.regras.push({ permitir: chave === "allow", padrao: valor });
      } else if (chave === "crawl-delay") {
        const n = Number(valor);
        if (Number.isFinite(n) && n >= 0) atual.atrasoSegundos = n;
      }
    }
  }
  return { grupos, sitemaps };
}

/**
 * Normaliza percent-encoding (RFC 9309, 2.2.2): caracteres não reservados
 * codificados voltam ao literal (%7E = ~) e os demais escapes ficam em
 * maiúsculas, para "/a%2fb" e "/a%2Fb" serem o mesmo caminho.
 */
export function normalizarPercent(s: string): string {
  return s.replace(/%([0-9a-fA-F]{2})/gu, (_, h: string) => {
    const c = String.fromCharCode(parseInt(h, 16));
    return /[A-Za-z0-9\-._~]/u.test(c) ? c : `%${h.toUpperCase()}`;
  });
}

/**
 * Casamento com "*" (qualquer sequência) e "$" final, SEM RegExp: o algoritmo
 * de dois ponteiros com retrocesso só até o último "*" é O(n*m) no pior caso,
 * então um padrão hostil como "/*a*a*a*b" não trava o monitor.
 */
function casa(padraoBruto: string, caminhoBruto: string): boolean {
  const caminho = normalizarPercent(caminhoBruto);
  let padrao = normalizarPercent(padraoBruto).replace(/\*+/gu, "*");
  const ancorado = padrao.endsWith("$");
  if (ancorado) padrao = padrao.slice(0, -1);
  let p = 0;
  let c = 0;
  let estrela = -1;
  let marca = 0;
  while (c < caminho.length) {
    // Padrão inteiro consumido: casa por prefixo, salvo se ancorado em "$".
    if (p === padrao.length && !ancorado) return true;
    if (p < padrao.length && padrao[p] === "*") {
      estrela = p++;
      marca = c;
    } else if (p < padrao.length && padrao[p] === caminho[c]) {
      p++;
      c++;
    } else if (estrela >= 0) {
      p = estrela + 1;
      c = ++marca;
    } else {
      return false;
    }
  }
  while (p < padrao.length && padrao[p] === "*") p++;
  return p === padrao.length;
}

export type VeredictoRobots = { permitido: boolean; regra: string | null };

/** Grupos que valem para o agente: o do nosso token; sem ele, o "*". */
function gruposDoAgente(robots: Robots, token: string): GrupoRobots[] {
  const alvo = token.toLowerCase();
  const especificos = robots.grupos.filter((g) => g.agentes.includes(alvo));
  return especificos.length > 0
    ? especificos
    : robots.grupos.filter((g) => g.agentes.includes("*"));
}

/** Maior Crawl-delay (s) dos grupos do agente; 0 se não houver. */
export function atrasoDoGrupo(robots: Robots, token: string = TOKEN_AGENTE): number {
  return Math.max(0, ...gruposDoAgente(robots, token).map((g) => g.atrasoSegundos ?? 0));
}

/** `caminho` inclui a query ("/x.pdf?y"), como o RFC pede. */
export function podeColetar(
  robots: Robots,
  caminho: string,
  token: string = TOKEN_AGENTE,
): VeredictoRobots {
  const escolhidos = gruposDoAgente(robots, token);
  let melhor: RegraRobots | null = null;
  for (const regra of escolhidos.flatMap((g) => g.regras)) {
    if (!casa(regra.padrao, caminho)) continue;
    if (
      melhor === null ||
      regra.padrao.length > melhor.padrao.length ||
      // Empate de especificidade: Allow vence (RFC 9309, 2.2.2).
      (regra.padrao.length === melhor.padrao.length && regra.permitir && !melhor.permitir)
    ) {
      melhor = regra;
    }
  }
  return melhor === null
    ? { permitido: true, regra: null }
    : {
        permitido: melhor.permitir,
        regra: `${melhor.permitir ? "Allow" : "Disallow"}: ${melhor.padrao}`,
      };
}

/**
 * O que fazer conforme o status do GET /robots.txt (RFC 9309, 2.3.1):
 * 2xx lê e aplica; 404/410 e demais 4xx = não há regras (permitido); 5xx ou
 * erro de rede = indisponível, e indisponível NÃO autoriza coletar. 401 e 403
 * são tratados como BLOQUEADO (o RFC tolera "permitido", mas um 403 de WAF
 * indica que o site não quer robô; escolha conservadora). 429 é limite de
 * taxa, não "arquivo inexistente": sem ler as regras, bloqueado.
 */
export function politicaPorStatus(status: number | null): "aplicar" | "permitido" | "bloqueado" {
  if (status === null) return "bloqueado";
  if (status >= 200 && status < 300) return "aplicar";
  if (status === 401 || status === 403 || status === 429) return "bloqueado";
  if (status >= 400 && status < 500) return "permitido";
  return "bloqueado";
}

/** Saltos de redirecionamento aceitos no robots.txt (RFC 9309, 2.3.1.2). */
export const MAX_SALTOS_ROBOTS = 5;

const semWww = (host: string) => host.toLowerCase().replace(/^www\./u, "");

/**
 * Redirecionamento do robots.txt só é seguido dentro do mesmo site: o mesmo
 * host ou apex <-> www do mesmo domínio. Outro domínio = lacuna, não coleta.
 */
export function mesmoSiteRobots(origem: string, destino: string): boolean {
  try {
    return semWww(new URL(origem).hostname) === semWww(new URL(destino).hostname);
  } catch {
    return false;
  }
}

/** Motivo gravado na lacuna quando o robots.txt não pôde ser lido. */
export function motivoRobotsIndisponivel(status: number | null, erro?: string): string {
  const http =
    status === 429
      ? "HTTP 429 (limite de taxa; regras não lidas)"
      : status === 401 || status === 403
        ? `HTTP ${String(status)} (acesso negado ao robots.txt; tratado como bloqueio)`
        : status !== null
          ? `HTTP ${String(status)}`
          : null;
  const causa = [http, erro].filter((x) => x !== null && x !== undefined && x !== "").join("; ");
  return `robots.txt indisponível (${causa === "" ? "sem resposta" : causa}); não coletar`;
}
