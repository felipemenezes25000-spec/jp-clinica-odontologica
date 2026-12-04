import { createFileRoute } from "@tanstack/react-router";

import { criarLimite, ipDoPedido } from "@/lib/limite-de-taxa";

/**
 * Recebe os relatórios da CSP em modo Report-Only e registra SÓ a diretiva e a
 * origem bloqueada — nunca a URL completa da página (pode carregar UTM ou
 * slug de tratamento) nem o corpo inteiro.
 */
const permitir = criarLimite({ maximo: 30, janelaMs: 60 * 1000 });

/** Um relatório legítimo tem poucas centenas de bytes; 8 KB já é folga. */
export const LIMITE_CORPO_CSP = 8000;
/** Acima disto o Content-Length declarado já basta para descartar sem ler nada. */
const LIMITE_DECLARADO_CSP = 16 * 1024;

/** Os três tipos que um navegador envia para relatório de CSP. */
export function tipoAceito(contentType: string | null): boolean {
  const tipo = (contentType ?? "").split(";")[0]?.trim().toLowerCase() ?? "";
  return (
    tipo === "application/csp-report" ||
    tipo === "application/json" ||
    tipo === "application/reports+json"
  );
}

/**
 * Lê no máximo `max` caracteres do corpo e CANCELA o stream em seguida.
 *
 * `(await request.text()).slice(0, 8000)` materializa o corpo inteiro antes de
 * cortar, e o teto de 12 MB de server.ts só vale com Content-Length — um POST
 * em chunks passava. Aqui a memória fica limitada ao que se pretende guardar.
 */
export async function lerAte(request: Request, max: number): Promise<string> {
  if (request.body === null) return "";
  const leitor = request.body.getReader();
  const decodificador = new TextDecoder();
  let texto = "";
  try {
    while (texto.length < max) {
      const { done, value } = await leitor.read();
      if (done) break;
      texto += decodificador.decode(value, { stream: true });
    }
  } finally {
    await leitor.cancel().catch(() => undefined);
  }
  return texto.slice(0, max);
}

function resumirUm(r: Record<string, unknown>): { diretiva: string; bloqueado: string } {
  const diretiva = String(r["effective-directive"] ?? r["violated-directive"] ?? "").slice(0, 60);
  const cru = String(r["blocked-uri"] ?? "").slice(0, 300);
  let bloqueado: string;
  try {
    // Só a origem: o caminho e a query do recurso bloqueado podem trazer dados.
    bloqueado = /^https?:/u.test(cru) ? new URL(cru).origin : cru.slice(0, 40);
  } catch {
    bloqueado = cru.slice(0, 40);
  }
  return { diretiva, bloqueado };
}

const ehObjeto = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v);

/**
 * Aceita o formato legado (`{"csp-report": {...}}`, o que os navegadores
 * enviam hoje com `report-uri`) e o da Reporting API (`[{type:"csp-violation",
 * body:{...}}]`, que passa a valer se um dia entrar `report-to`). Em ambos só
 * sobram diretiva e ORIGEM bloqueada: nem a URL da página, nem a query, nem o
 * trecho de código (`sample`) saem daqui.
 */
export function resumirRelatorio(corpo: unknown): { diretiva: string; bloqueado: string } | null {
  if (Array.isArray(corpo)) {
    const item = corpo.find(
      (e): e is { type: string; body: Record<string, unknown> } =>
        ehObjeto(e) && e["type"] === "csp-violation" && ehObjeto(e["body"]),
    );
    if (item === undefined) return null;
    const b = item.body;
    return resumirUm({
      "effective-directive": b["effectiveDirective"],
      "violated-directive": b["violatedDirective"],
      "blocked-uri": b["blockedURL"],
    });
  }
  const r = ehObjeto(corpo) ? corpo["csp-report"] : undefined;
  if (!ehObjeto(r)) return null;
  return resumirUm(r);
}

export const Route = createFileRoute("/api/csp-relatorio")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Sempre 204: quem envia relatório não precisa saber o que descartamos,
        // e um erro aqui só viraria ruído no console do visitante.
        const declarado = Number(request.headers.get("content-length") ?? 0);
        if (
          tipoAceito(request.headers.get("content-type")) &&
          !(Number.isFinite(declarado) && declarado > LIMITE_DECLARADO_CSP) &&
          permitir(ipDoPedido(request))
        ) {
          const texto = await lerAte(request, LIMITE_CORPO_CSP);
          try {
            const resumo = resumirRelatorio(JSON.parse(texto));
            if (resumo !== null) console.warn(JSON.stringify({ escopo: "csp", ...resumo }));
          } catch {
            /* relatório ilegível (ou cortado no limite): ignora */
          }
        }
        return new Response(null, { status: 204 });
      },
    },
  },
});
