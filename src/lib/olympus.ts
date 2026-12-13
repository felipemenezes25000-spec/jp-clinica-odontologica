import { gunzipSync } from "node:zlib";
import catalogo from "../../olympus/dist/paginas.b64?raw";

let paginas: Record<string, string> | undefined;

/** Só atende os caminhos pré-gerados. APIs, campanhas, RH e CRC seguem para o servidor. */
export function paginaOlympus(request: Request): Response | undefined {
  if (request.method !== "GET" && request.method !== "HEAD") return;
  const { pathname } = new URL(request.url);
  const rota = pathname === "/" ? pathname : pathname.replace(/\/$/u, "");
  paginas ??= JSON.parse(gunzipSync(Buffer.from(catalogo, "base64")).toString("utf8")) as Record<
    string,
    string
  >;
  if (!Object.hasOwn(paginas, rota)) return;
  return new Response(request.method === "HEAD" ? null : paginas[rota], {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
