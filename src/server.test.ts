import { describe, expect, it } from "vitest";

import { CABECALHOS_DE_SEGURANCA, comCabecalhosDeSeguranca } from "./server";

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
