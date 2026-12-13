import { execFile } from "node:child_process";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { promisify } from "node:util";
import { expect, it } from "vitest";

const dominio = "https://clinica.example";
const caminhos = [
  "/",
  "/conteudo",
  "/tratamentos/avaliacao",
  ...Array.from({ length: 97 }, (_, i) => `/conteudo/guia-${String(i + 1)}`),
];
const executar = promisify(execFile);

function html(caminho: string) {
  const url = dominio + caminho;
  const titulo = `Guia de orientação ${caminho}`;
  const descricao = `Consulte as orientações da equipe sobre o atendimento, as perguntas para a primeira consulta e as etapas de acompanhamento em ${caminho}.`;
  const imagem = dominio + "/capa.png";
  const metadados = {
    description: descricao,
    "og:title": titulo,
    "og:description": descricao,
    "og:url": url,
    "og:image": imagem,
    "og:image:width": "1200",
    "og:image:height": "630",
    "og:image:alt": "Recepção da clínica",
    "twitter:card": "summary_large_image",
    "twitter:image": imagem,
  };
  const breadcrumb = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { position: 1, item: dominio + "/" },
      { position: 2, item: url },
    ],
  };
  const links =
    caminho === "/"
      ? [...caminhos, "/fora"].map((p) => `<a href='${dominio}${p}'>${p}</a>`).join(" ")
      : "";
  return `<html lang="pt-BR"><head><title>${titulo}</title><link href="${url}" rel="canonical">
    ${Object.entries(metadados)
      .map(([chave, valor]) => `<meta content="${valor}" name="${chave}">`)
      .join("")}
    <script type="application/ld+json">${JSON.stringify(breadcrumb)}</script></head>
    <body><h1>${titulo}</h1><p>${descricao} ${descricao}</p>${links}</body></html>`;
}

it("audita as 100 canônicas antes dos links adicionais e reprova uma falha na última", async () => {
  let ultimaRotaComFalha = false;
  let imagensSolicitadas = 0;
  const servidor = createServer((req, res) => {
    const caminho = new URL(req.url ?? "/", dominio).pathname;
    if (caminho === "/sitemap.xml") {
      res.setHeader("content-type", "application/xml");
      res.end(
        `<urlset>${caminhos.map((p) => `<url><loc>${dominio}${p}</loc></url>`).join("")}</urlset>`,
      );
    } else if (caminho === "/robots.txt") {
      res.end(`User-agent: *\nAllow: /\nSitemap: ${dominio}/sitemap.xml\n`);
    } else if (caminho === "/capa.png") {
      imagensSolicitadas++;
      res.writeHead(200, { "content-type": "image/png" }).end();
    } else if (ultimaRotaComFalha && caminho === caminhos.at(-1)) {
      res.writeHead(200, { "content-type": "application/json" }).end("{}");
    } else if (caminhos.includes(caminho) || caminho === "/fora") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html(caminho));
    } else {
      res.writeHead(404).end();
    }
  });
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const { port } = servidor.address() as AddressInfo;
  const argumentos = ["scripts/auditar-seo.mjs", `http://127.0.0.1:${String(port)}`, "--json"];
  try {
    const { stdout } = await executar(process.execPath, argumentos);
    expect(JSON.parse(stdout)).toMatchObject({
      urlsNoSitemap: 100,
      paginasHtml: 101,
      canonicasHtmlAuditadas: caminhos,
      imagensSociaisVerificadas: 1,
      problemas: [],
      avisos: [],
    });
    expect(imagensSolicitadas).toBe(1);
    ultimaRotaComFalha = true;
    await expect(executar(process.execPath, argumentos)).rejects.toMatchObject({
      code: 1,
      stdout: expect.stringContaining("/conteudo/guia-97: URL do sitemap não retornou HTML"),
    });
  } finally {
    await new Promise<void>((resolve, reject) =>
      servidor.close((erro) => (erro ? reject(erro) : resolve())),
    );
  }
}, 15_000);
