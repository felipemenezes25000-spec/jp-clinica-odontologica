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
 * (supabase/47). A chave vai como hash SHA-256 — o IP cru nunca chega ao banco.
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
}) {
  const local = criarLimite({ maximo: opcoes.maximo, janelaMs: opcoes.janelaMs });
  const consumir = opcoes.consumir ?? consumirNoBanco;

  return async function permitir(chave: string): Promise<boolean> {
    try {
      const hash = await sha256(`${opcoes.nome}:${chave}`);
      return await consumir(hash, opcoes.maximo, Math.max(1, Math.round(opcoes.janelaMs / 1000)));
    } catch {
      return local(chave);
    }
  };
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

/** O IP do visitante como a Vercel o entrega; "desconhecido" agrupa o resto. */
export function ipDoPedido(request: Request): string {
  const xff = request.headers.get("x-forwarded-for") ?? "";
  return xff.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "desconhecido";
}
