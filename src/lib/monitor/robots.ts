/**
 * robots.txt conforme o RFC 9309, para o monitor de concorrentes ler com
 * educação. Sem imports com "@/": o script carrega este arquivo pelo Node.
 *
 * Por que não o parser antigo (só "User-agent: *" e startsWith): ele ignorava
 * Allow, curingas e o grupo do nosso próprio agente, e tratava robots.txt
 * fora do ar como "tudo permitido". Aqui a dúvida resolve para NÃO coletar.
 */
export type RegraRobots = { permitir: boolean; padrao: string };
export type GrupoRobots = { agentes: string[]; regras: RegraRobots[] };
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
    } else if (chave === "allow" || chave === "disallow") {
      lendoAgentes = false;
      // Disallow vazio = nada proibido; Allow vazio não diz nada.
      if (atual !== null && valor !== "") {
        atual.regras.push({ permitir: chave === "allow", padrao: valor });
      }
    }
  }
  return { grupos, sitemaps };
}

function casa(padrao: string, caminho: string): boolean {
  const ancorado = padrao.endsWith("$");
  const base = ancorado ? padrao.slice(0, -1) : padrao;
  const re = base
    .split("*")
    .map((p) => p.replace(/[.+?^${}()|[\]\\]/gu, "\\$&"))
    .join(".*");
  return new RegExp(`^${re}${ancorado ? "$" : ""}`, "u").test(caminho);
}

export type VeredictoRobots = { permitido: boolean; regra: string | null };

/** `caminho` inclui a query ("/x.pdf?y"), como o RFC pede. */
export function podeColetar(
  robots: Robots,
  caminho: string,
  token: string = TOKEN_AGENTE,
): VeredictoRobots {
  const alvo = token.toLowerCase();
  const especificos = robots.grupos.filter((g) => g.agentes.includes(alvo));
  const escolhidos =
    especificos.length > 0 ? especificos : robots.grupos.filter((g) => g.agentes.includes("*"));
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
 * 2xx lê e aplica; 4xx = não há regras (permitido); 5xx ou erro de rede =
 * indisponível, e indisponível NÃO autoriza coletar.
 */
export function politicaPorStatus(status: number | null): "aplicar" | "permitido" | "bloqueado" {
  if (status === null) return "bloqueado";
  if (status >= 200 && status < 300) return "aplicar";
  if (status >= 400 && status < 500) return "permitido";
  return "bloqueado";
}
