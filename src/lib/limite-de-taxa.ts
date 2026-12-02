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

/** O IP do visitante como a Vercel o entrega; "desconhecido" agrupa o resto. */
export function ipDoPedido(request: Request): string {
  const xff = request.headers.get("x-forwarded-for") ?? "";
  return xff.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "desconhecido";
}
