import { describe, expect, it } from "vitest";

import {
  CABECALHOS_DE_SEGURANCA,
  CACHE_DE_PAGINA_PUBLICA,
  comCabecalhosDeSeguranca,
  comCacheDePaginaPublica,
} from "./server";

describe("cabeçalhos de segurança", () => {
  it("acrescenta os que faltam sem mudar status nem corpo", async () => {
    const r = comCabecalhosDeSeguranca(new Response("ok", { status: 201 }));
    for (const [nome, valor] of Object.entries(CABECALHOS_DE_SEGURANCA)) {
      expect(r.headers.get(nome)).toBe(valor);
    }
    expect(r.status).toBe(201);
    expect(await r.text()).toBe("ok");
  });

  it("não sobrescreve o que a rota já definiu", () => {
    const r = comCabecalhosDeSeguranca(
      new Response("", { headers: { "X-Frame-Options": "DENY" } }),
    );
    expect(r.headers.get("X-Frame-Options")).toBe("DENY");
  });

  it("funciona com headers imutáveis", () => {
    const imutavel = Response.redirect("https://example.com/", 302);
    const r = comCabecalhosDeSeguranca(imutavel);
    expect(r.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(r.status).toBe(302);
  });
});

describe("CSP report-only", () => {
  it("cobre as origens que a navegação real em produção usou", () => {
    const csp = CABECALHOS_DE_SEGURANCA["Content-Security-Policy-Report-Only"] ?? "";
    for (const origem of [
      "https://www.googletagmanager.com",
      "https://analytics.google.com",
      "https://pagead2.googlesyndication.com",
    ]) {
      expect(csp).toContain(origem);
    }
    expect(csp).toContain("report-uri /api/csp-relatorio");
  });
});

describe("cache de CDN das páginas públicas", () => {
  const html = (extra: Record<string, string> = {}, status = 200) =>
    new Response("<html></html>", {
      status,
      headers: { "content-type": "text/html; charset=utf-8", ...extra },
    });
  const pedir = (p: string, method = "GET") => new Request(`https://x${p}`, { method });

  it.each([
    "/",
    "/tratamentos/ortodontia",
    "/implante-dentario",
    "/politica-de-privacidade",
    "/conteudo",
    "/conteudo/tratamento-de-canal",
  ])("%s vai para a borda", (p) => {
    expect(comCacheDePaginaPublica(pedir(p), html()).headers.get("Cache-Control")).toBe(
      CACHE_DE_PAGINA_PUBLICA,
    );
  });

  it.each([
    "/crc",
    "/rh",
    "/carreiras",
    "/carreiras/vaga-x",
    "/trabalhe-conosco",
    "/api/crc/lead",
    "/crc-vitrine",
    "/conteudo/../crc",
    "/conteudo/a/b",
  ])("%s nunca", (p) => {
    expect(comCacheDePaginaPublica(pedir(p), html()).headers.get("Cache-Control")).toBeNull();
  });

  it("nem 404, nem POST, nem resposta com cookie, nem JSON", () => {
    expect(
      comCacheDePaginaPublica(pedir("/"), html({}, 404)).headers.get("Cache-Control"),
    ).toBeNull();
    expect(
      comCacheDePaginaPublica(pedir("/", "POST"), html()).headers.get("Cache-Control"),
    ).toBeNull();
    expect(
      comCacheDePaginaPublica(pedir("/"), html({ "set-cookie": "a=b" })).headers.get(
        "Cache-Control",
      ),
    ).toBeNull();
    const json = new Response("{}", { headers: { "content-type": "application/json" } });
    expect(comCacheDePaginaPublica(pedir("/"), json).headers.get("Cache-Control")).toBeNull();
  });

  it("não sobrescreve Cache-Control privado nem resposta que varia por cookie/credencial", () => {
    const privado = comCacheDePaginaPublica(
      pedir("/"),
      html({ "cache-control": "private, no-store" }),
    );
    expect(privado.headers.get("Cache-Control")).toBe("private, no-store");
    expect(
      comCacheDePaginaPublica(pedir("/"), html({ "cache-control": "no-cache" })).headers.get(
        "Cache-Control",
      ),
    ).toBe("no-cache");
    expect(
      comCacheDePaginaPublica(pedir("/"), html({ vary: "Cookie" })).headers.get("Cache-Control"),
    ).toBeNull();
    const comAuth = new Request("https://x.test/", { headers: { authorization: "Bearer x" } });
    expect(comCacheDePaginaPublica(comAuth, html()).headers.get("Cache-Control")).toBeNull();
  });

  it("mantém o Vary que a rota já definiu (ex.: Accept-Encoding)", () => {
    const r = comCacheDePaginaPublica(pedir("/"), html({ vary: "Accept-Encoding" }));
    expect(r.headers.get("Cache-Control")).toBe(CACHE_DE_PAGINA_PUBLICA);
    expect(r.headers.get("Vary")).toBe("Accept-Encoding");
  });
});
