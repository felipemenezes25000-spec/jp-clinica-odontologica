import { describe, expect, it } from "vitest";

import { resumirRelatorio } from "@/routes/api/csp-relatorio";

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
