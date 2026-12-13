import { describe, expect, it } from "vitest";
import { paginaOlympus } from "./olympus";

const requisicao = (caminho: string, method = "GET") =>
  paginaOlympus(new Request("https://www.jpclinicaodontologica.com.br" + caminho, { method }));

describe("Rotas do site da JP", () => {
  it("abre a página de contato com o formulário da CRC, sem incorporar os parâmetros", async () => {
    const html = await requisicao("/?utm_source=canal-de-teste")?.text();
    expect(html).toContain('id="form-retorno"');
    expect(html).toContain('action="/api/crc/lead"');
    expect(html).not.toContain("canal-de-teste");
    expect(html).toContain('src="/retorno.js"');
  });
  it("aceita barra final e responde HEAD sem transferir o HTML", async () => {
    const response = requisicao("/convenios/", "HEAD");
    expect(response?.headers.get("content-type")).toContain("text/html");
    expect(response?.body).toBeNull();
    expect(await requisicao("/tratamentos/alinhadores-transparentes/")?.text()).toContain(
      "/invisalign.js",
    );
  });
  it("mantém a aplicação responsável pelas rotas dinâmicas, POST e páginas desconhecidas", () => {
    for (const rota of [
      "/carreiras",
      "/trabalhe-conosco",
      "/politica-de-privacidade",
      "/rh",
      "/api/crc/lead",
      "/crc",
      "/implante-dentario",
      "/conteudo/inexistente",
      "/constructor",
    ]) {
      expect(requisicao(rota), rota).toBeUndefined();
    }
    expect(requisicao("/", "POST")).toBeUndefined();
  });
});
