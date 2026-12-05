import { describe, expect, it } from "vitest";

import { CABECALHO_DE_BUILD, comMarcadorDeBuild, shaCurtoDoBuild } from "./server";

const SHA = "3783ed0f521c03029b4a44f0a10866178fd2cb12";

describe("marcador de versão no ar (X-JP-Build)", () => {
  it("normaliza para o SHA curto e rejeita qualquer coisa que não seja hex", () => {
    expect(shaCurtoDoBuild(SHA)).toBe("3783ed0f521c");
    expect(shaCurtoDoBuild(` ${SHA.toUpperCase()}\n`)).toBe("3783ed0f521c");
    expect(shaCurtoDoBuild("3783ed0")).toBe("3783ed0");
    for (const ruim of ["", "  ", "abc", "main", "<script>", "3783ed0; x", undefined, null, 42]) {
      expect(shaCurtoDoBuild(ruim), String(ruim)).toBeNull();
    }
  });

  it("com a variável: o cabeçalho tem o SHA curto (e só ele)", () => {
    const r = comMarcadorDeBuild(new Response("ok"), shaCurtoDoBuild(SHA));
    expect(r.headers.get(CABECALHO_DE_BUILD)).toBe("3783ed0f521c");
    expect(r.headers.get(CABECALHO_DE_BUILD)).toMatch(/^[0-9a-f]{7,12}$/u);
  });

  it("sem a variável: o cabeçalho não existe", () => {
    const r = comMarcadorDeBuild(new Response("ok"), shaCurtoDoBuild(undefined));
    expect(r.headers.has(CABECALHO_DE_BUILD)).toBe(false);
  });

  it("não mexe no corpo, no status nem nos outros cabeçalhos", async () => {
    const original = new Response("<html></html>", {
      status: 404,
      headers: { "content-type": "text/html", "cache-control": "public, max-age=0" },
    });
    const r = comMarcadorDeBuild(original, "3783ed0f521c");
    expect(r.status).toBe(404);
    expect(r.headers.get("cache-control")).toBe("public, max-age=0");
    expect(await r.text()).toBe("<html></html>");
  });

  it("resposta de fetch (cabeçalhos imutáveis) também recebe o marcador", async () => {
    const imutavel = Response.redirect("https://exemplo.test/", 302);
    const r = comMarcadorDeBuild(imutavel, "3783ed0f521c");
    expect(r.status).toBe(302);
    expect(r.headers.get(CABECALHO_DE_BUILD)).toBe("3783ed0f521c");
  });
});
