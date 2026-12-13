import { gunzipSync } from "node:zlib";
import catalogo from "../../olympus/dist/paginas.b64?raw";

let paginas: Record<string, string> | undefined;

/**
 * Só atende os caminhos pré-gerados. APIs, campanhas, RH e CRC seguem para o servidor.
 *
 * A URL com barra final (`/convenios/`) não é servida como cópia: recebe 308 para
 * a forma sem barra, que é a do canonical, do sitemap e de todos os links
 * internos. Assim cada página tem um endereço só, e a query (UTM) é preservada.
 */
export function paginaOlympus(request: Request): Response | undefined {
  if (request.method !== "GET" && request.method !== "HEAD") return;
  const { pathname, search } = new URL(request.url);
  const rota = pathname === "/" ? pathname : pathname.replace(/\/+$/u, "") || "/";
  paginas ??= JSON.parse(gunzipSync(Buffer.from(catalogo, "base64")).toString("utf8")) as Record<
    string,
    string
  >;
  if (!Object.hasOwn(paginas, rota)) return;
  if (rota !== pathname) {
    return new Response(null, {
      status: 308,
      headers: { location: rota + search, "cache-control": "public, max-age=86400" },
    });
  }
  return new Response(request.method === "HEAD" ? null : paginas[rota], {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
