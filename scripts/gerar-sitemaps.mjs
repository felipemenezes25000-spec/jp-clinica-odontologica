import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createServer } from "vite";

const raiz = join(import.meta.dirname, "..");
const vite = await createServer({
  configFile: false,
  root: raiz,
  resolve: { alias: { "@": join(raiz, "src") } },
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  appType: "custom",
  logLevel: "error",
});

try {
  const { gerarSitemaps } = await vite.ssrLoadModule("/src/lib/descoberta-publica.ts");
  const { xml, texto } = gerarSitemaps();
  for (const [nome, conteudo] of [
    ["sitemap.xml", xml],
    ["sitemap.txt", texto],
  ]) {
    const destino = join(raiz, "public", nome);
    if (existsSync(destino) && readFileSync(destino, "utf8") === conteudo) continue;
    const temporario = join(raiz, `.${nome}.${process.pid}.tmp`);
    try {
      writeFileSync(temporario, conteudo, "utf8");
      renameSync(temporario, destino);
    } finally {
      rmSync(temporario, { force: true });
    }
  }
  console.log(`Sitemaps conferidos com ${texto.trimEnd().split("\n").length} URLs públicas.`);
} finally {
  await vite.close();
}
