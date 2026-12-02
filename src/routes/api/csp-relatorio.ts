import { createFileRoute } from "@tanstack/react-router";

import { criarLimite, ipDoPedido } from "@/lib/limite-de-taxa";

/**
 * Recebe os relatórios da CSP em modo Report-Only e registra SÓ a diretiva e a
 * origem bloqueada — nunca a URL completa da página (pode carregar UTM ou
 * slug de tratamento) nem o corpo inteiro.
 */
const permitir = criarLimite({ maximo: 30, janelaMs: 60 * 1000 });

export function resumirRelatorio(corpo: unknown): { diretiva: string; bloqueado: string } | null {
  const r = (corpo as { "csp-report"?: Record<string, unknown> } | null)?.["csp-report"];
  if (r === undefined || r === null || typeof r !== "object") return null;
  const diretiva = String(r["effective-directive"] ?? r["violated-directive"] ?? "").slice(0, 60);
  const cru = String(r["blocked-uri"] ?? "").slice(0, 300);
  let bloqueado = cru;
  try {
    bloqueado = /^https?:/u.test(cru) ? new URL(cru).origin : cru.slice(0, 40);
  } catch {
    bloqueado = cru.slice(0, 40);
  }
  return { diretiva, bloqueado };
}

export const Route = createFileRoute("/api/csp-relatorio")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (permitir(ipDoPedido(request))) {
          const texto = (await request.text()).slice(0, 8000);
          try {
            const resumo = resumirRelatorio(JSON.parse(texto));
            if (resumo !== null) console.warn(JSON.stringify({ escopo: "csp", ...resumo }));
          } catch {
            /* relatório ilegível: ignora */
          }
        }
        return new Response(null, { status: 204 });
      },
    },
  },
});
