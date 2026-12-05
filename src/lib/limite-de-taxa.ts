/**
 * Limite de pedidos por chave (IP), em janela deslizante, EM MEMÓRIA.
 *
 * O QUE ISTO É E O QUE NÃO É: cada instância serverless tem a própria memória,
 * então o teto real é "N por instância". Não para um ataque distribuído; para
 * o caso comum — um script repetindo o formulário do mesmo IP contra a mesma
 * instância quente — e não exige banco nem serviço novo. Um limite
 * compartilhado (KV/Postgres) está registrado como pendência.
 */
export function criarLimite(opcoes: { maximo: number; janelaMs: number; agora?: () => number }) {
  const { maximo, janelaMs } = opcoes;
  const agora = opcoes.agora ?? (() => Date.now());
  const vistos = new Map<string, number[]>();

  return function permitir(chave: string): boolean {
    const t = agora();
    const recentes = (vistos.get(chave) ?? []).filter((x) => t - x < janelaMs);
    if (recentes.length >= maximo) {
      vistos.set(chave, recentes);
      return false;
    }
    recentes.push(t);
    vistos.set(chave, recentes);
    // Sem isto o mapa cresce para sempre numa instância de vida longa.
    if (vistos.size > 5000) {
      for (const [k, v] of vistos) if (v.every((x) => t - x >= janelaMs)) vistos.delete(k);
    }
    return true;
  };
}

/**
 * Limite COMPARTILHADO entre instâncias, via `crc_consumir_limite`
 * (supabase/47). A chave vai como HMAC-SHA256 com segredo de servidor
 * (`LIMITE_DE_TAXA_SEGREDO`) — o IP cru nunca chega ao banco e, com o segredo,
 * a tabela não pode ser revertida por força bruta.
 *
 * SEM O SEGREDO o comportamento é o anterior: SHA-256 simples de
 * `nome:chave`. Isso é só pseudonimização fraca (o espaço IPv4 tem 2^32
 * valores e o `nome` é público), por isso um aviso sai UMA vez por instância.
 * Trocar o segredo zera os contadores — aceitável, a janela é de minutos.
 *
 * Se o banco não estiver configurado, a função não existir ainda (migração não
 * aplicada) ou a chamada falhar, cai no limite em memória: um formulário de
 * paciente não pode parar porque o contador ficou fora do ar.
 */
export function criarLimiteCompartilhado(opcoes: {
  nome: string;
  maximo: number;
  janelaMs: number;
  consumir?: (chave: string, maximo: number, janelaSegundos: number) => Promise<boolean>;
  /** Para teste; por padrão lê `LIMITE_DE_TAXA_SEGREDO` do ambiente do servidor. */
  segredo?: string | undefined;
}) {
  const local = criarLimite({ maximo: opcoes.maximo, janelaMs: opcoes.janelaMs });
  const consumir = opcoes.consumir ?? consumirNoBanco;

  return async function permitir(chave: string): Promise<boolean> {
    try {
      const segredo = (
        "segredo" in opcoes ? opcoes.segredo : process.env["LIMITE_DE_TAXA_SEGREDO"]
      )?.trim();
      if (!segredo) avisarSemSegredoUmaVez();
      const texto = `${opcoes.nome}:${chave}`;
      const hash = segredo ? await hmacSha256(segredo, texto) : await sha256(texto);
      return await consumir(hash, opcoes.maximo, Math.max(1, Math.round(opcoes.janelaMs / 1000)));
    } catch {
      // Falha aberta, mas NÃO muda: o formulário continua valendo. Só que agora
      // alguém que opera consegue saber que o limite compartilhado caiu.
      avisarFallbackEmMemoriaUmaVez(opcoes.nome);
      return local(chave);
    }
  };
}

let avisouSemSegredo = false;
const nomesComFallbackAvisado = new Set<string>();

/**
 * Uma linha agregada por instância E por limite (`nome` é um rótulo fixo do
 * código, como "lead"). NUNCA entram aqui a chave, o IP, o hash, o segredo nem
 * a mensagem do erro: ela pode citar valores. Só o rótulo do limite.
 */
function avisarFallbackEmMemoriaUmaVez(nome: string): void {
  if (nomesComFallbackAvisado.has(nome)) return;
  nomesComFallbackAvisado.add(nome);
  console.warn(
    JSON.stringify({
      nivel: "aviso",
      escopo: "limite-de-taxa",
      limite: nome,
      msg: "limite compartilhado indisponível: usando o limite em memória desta instância (falha aberta).",
    }),
  );
}

/** Uma linha só, sem dado pessoal, para quem opera saber que falta configurar. */
function avisarSemSegredoUmaVez(): void {
  if (avisouSemSegredo) return;
  avisouSemSegredo = true;
  console.warn(
    JSON.stringify({
      nivel: "aviso",
      escopo: "limite-de-taxa",
      msg: "LIMITE_DE_TAXA_SEGREDO ausente: a chave do limite de taxa usa SHA-256 sem segredo (pseudonimização fraca do IP).",
    }),
  );
}

/** Só para teste: permite verificar o aviso único em mais de um caso. */
export function reiniciarAvisoDeSegredoParaTeste(): void {
  avisouSemSegredo = false;
  nomesComFallbackAvisado.clear();
}

async function hmacSha256(segredo: string, texto: string): Promise<string> {
  const chave = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(segredo),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const bytes = await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256(texto: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function consumirNoBanco(chave: string, maximo: number, janelaSegundos: number) {
  const { bancoConfigurado, rpc } = await import("@/lib/crc/servidor/banco");
  if (!bancoConfigurado().ok) throw new Error("banco não configurado");
  const r = await rpc<unknown>("crc_consumir_limite", {
    p_chave: chave,
    p_maximo: maximo,
    p_janela_segundos: janelaSegundos,
  });
  const v = Array.isArray(r) ? r[0] : r;
  if (typeof v !== "boolean") throw new Error("resposta inesperada");
  return v;
}

/**
 * O IP do visitante, pela fonte mais confiável que a plataforma oferece.
 *
 * ORDEM, da mais para a menos confiável:
 *   1. `x-vercel-forwarded-for` — escrito pelo proxy da Vercel; o cliente não
 *      consegue forjá-lo.
 *   2. `x-real-ip` — também definido pelo proxy.
 *   3. a 1ª entrada de `x-forwarded-for` — quando não há nenhum dos dois (dev,
 *      outro host). Atrás de um proxy que apenas ACRESCENTA ao cabeçalho, essa
 *      posição é escrita pelo cliente e é falsificável; por isso é o último
 *      recurso, e não o primeiro como era.
 * "desconhecido" agrupa o resto.
 */
export function ipDoPedido(request: Request): string {
  const h = request.headers;
  const vercel = h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (vercel) return vercel;
  const real = h.get("x-real-ip")?.trim();
  if (real) return real;
  return (h.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "desconhecido";
}
