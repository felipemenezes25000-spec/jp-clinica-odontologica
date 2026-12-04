import { createFileRoute } from "@tanstack/react-router";

import { gerarLlmsFullTxt } from "@/lib/llms";

export const Route = createFileRoute("/llms-full.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(gerarLlmsFullTxt(), {
          headers: {
            "content-type": "text/markdown; charset=utf-8",
            "cache-control": "public, max-age=3600",
            // O mesmo texto já está nas páginas HTML: o arquivo serve a agentes,
            // e não deve virar uma segunda cópia do conteúdo no índice do Google.
            "x-robots-tag": "noindex",
          },
        }),
    },
  },
});
