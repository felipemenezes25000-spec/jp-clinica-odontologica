import { describe, expect, it, vi } from "vitest";

import { Route, lerAte, resumirRelatorio, tipoAceito } from "@/routes/api/csp-relatorio";

describe("relatório de CSP", () => {
  it("guarda só diretiva e origem, sem caminho nem query", () => {
    const r = resumirRelatorio({
      "csp-report": {
        "document-uri": "https://www.jpclinicaodontologica.com.br/implante-dentario?utm_term=x",
        "effective-directive": "script-src-elem",
        "blocked-uri": "https://exemplo.com/a.js?id=1",
      },
    });
    expect(r).toEqual({ diretiva: "script-src-elem", bloqueado: "https://exemplo.com" });
    expect(JSON.stringify(r)).not.toContain("implante");
  });

  it("ignora o que não é relatório", () => {
    expect(resumirRelatorio({})).toBeNull();
  });
});

describe("relatório de CSP: formato da Reporting API", () => {
  it("resume array [{type:'csp-violation', body}] só com diretiva e origem", () => {
    const r = resumirRelatorio([
      { type: "deprecation", body: {} },
      {
        type: "csp-violation",
        url: "https://www.jpclinicaodontologica.com.br/?utm_term=x",
        body: {
          documentURL: "https://www.jpclinicaodontologica.com.br/?utm_term=x",
          effectiveDirective: "img-src",
          blockedURL: "https://cdn.exemplo.com/a.png?id=1",
          sample: "trecho de código",
        },
      },
    ]);
    expect(r).toEqual({ diretiva: "img-src", bloqueado: "https://cdn.exemplo.com" });
    expect(JSON.stringify(r)).not.toMatch(/utm|trecho|a\.png/u);
  });

  it("array sem csp-violation e valores estranhos viram null", () => {
    expect(resumirRelatorio([])).toBeNull();
    expect(resumirRelatorio([{ type: "x", body: {} }])).toBeNull();
    expect(resumirRelatorio("texto")).toBeNull();
    expect(resumirRelatorio({ "csp-report": "texto" })).toBeNull();
  });
});

describe("tipoAceito", () => {
  it("só os três content-types de relatório, com ou sem charset", () => {
    expect(tipoAceito("application/csp-report")).toBe(true);
    expect(tipoAceito("application/json; charset=utf-8")).toBe(true);
    expect(tipoAceito("Application/Reports+JSON")).toBe(true);
    expect(tipoAceito("text/plain")).toBe(false);
    expect(tipoAceito("multipart/form-data; boundary=x")).toBe(false);
    expect(tipoAceito(null)).toBe(false);
  });
});

describe("lerAte", () => {
  it("lê no máximo o limite de um stream de 1 MB e cancela o resto", async () => {
    let enviados = 0;
    let cancelado = false;
    const stream = new ReadableStream<Uint8Array>({
      pull(c) {
        if (enviados >= 1024) {
          c.close();
          return;
        }
        enviados++;
        c.enqueue(new TextEncoder().encode("a".repeat(1024)));
      },
      cancel() {
        cancelado = true;
      },
    });
    const req = new Request("https://x.test/", {
      method: "POST",
      body: stream,
      duplex: "half",
    } as RequestInit);
    const texto = await lerAte(req, 8000);
    expect(texto).toHaveLength(8000);
    expect(cancelado).toBe(true);
    // não materializou o 1 MB inteiro (o runtime pode ter pré-lido alguns chunks)
    expect(enviados).toBeLessThan(1024);
  });

  it("corpo pequeno volta inteiro; sem corpo volta vazio", async () => {
    const pequeno = new Request("https://x.test/", { method: "POST", body: '{"a":1}' });
    expect(await lerAte(pequeno, 8000)).toBe('{"a":1}');
    expect(await lerAte(new Request("https://x.test/"), 8000)).toBe("");
  });
});

describe("POST /api/csp-relatorio", () => {
  type Handler = (a: { request: Request }) => Promise<Response>;
  const post = (Route as unknown as { options: { server: { handlers: { POST: Handler } } } })
    .options.server.handlers.POST;
  const corpoValido = JSON.stringify({
    "csp-report": {
      "document-uri": "https://www.jpclinicaodontologica.com.br/?utm_term=x",
      "effective-directive": "script-src-elem",
      "blocked-uri": "https://exemplo.com/a.js?id=1",
    },
  });
  const pedido = (ip: string, headers: Record<string, string>, body: string) =>
    new Request("https://x.test/api/csp-relatorio", {
      method: "POST",
      headers: { "x-forwarded-for": ip, ...headers },
      body,
    });

  it("responde 204 e registra só diretiva e origem", async () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const r = await post({
      request: pedido("10.0.0.1", { "content-type": "application/csp-report" }, corpoValido),
    });
    expect(r.status).toBe(204);
    expect(aviso).toHaveBeenCalledTimes(1);
    const registro = String(aviso.mock.calls[0]?.[0]);
    expect(JSON.parse(registro)).toEqual({
      escopo: "csp",
      diretiva: "script-src-elem",
      bloqueado: "https://exemplo.com",
    });
    expect(registro).not.toMatch(/utm_term|jpclinica/u);
    aviso.mockRestore();
  });

  it("204 sem ler o corpo quando o Content-Length declarado passa de 16 KB", async () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const request = pedido(
      "10.0.0.2",
      { "content-type": "application/json", "content-length": String(1024 * 1024) },
      corpoValido,
    );
    const texto = vi.spyOn(request, "text");
    const r = await post({ request });
    expect(r.status).toBe(204);
    expect(texto).not.toHaveBeenCalled();
    expect(request.bodyUsed).toBe(false);
    expect(aviso).not.toHaveBeenCalled();
    aviso.mockRestore();
  });

  it("204 e nenhum log com content-type inválido", async () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const r = await post({
      request: pedido("10.0.0.3", { "content-type": "text/plain" }, corpoValido),
    });
    expect(r.status).toBe(204);
    expect(aviso).not.toHaveBeenCalled();
    aviso.mockRestore();
  });

  it("204 com JSON ilegível ou cortado no limite", async () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const r = await post({
      request: pedido("10.0.0.4", { "content-type": "application/json" }, "x".repeat(20000)),
    });
    expect(r.status).toBe(204);
    expect(aviso).not.toHaveBeenCalled();
    aviso.mockRestore();
  });
});
