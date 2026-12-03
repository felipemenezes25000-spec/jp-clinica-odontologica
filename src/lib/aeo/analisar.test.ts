import { describe, expect, it } from "vitest";

import { analisarResposta } from "./analisar";

describe("análise de resposta de IA", () => {
  it("separa menção, citação do site e concorrentes", () => {
    const a = analisarResposta(
      "Na Freguesia do Ó há a JP Clínica Integrada Odontológica e a OdontoCompany.",
      [
        "https://www.jpclinicaodontologica.com.br/tratamentos/ortodontia",
        "https://odontocompany.com/x",
        "lixo",
      ],
      ["OdontoCompany Freguesia do Ó", "Sorridents Freguesia do Ó"],
    );
    expect(a.marcaMencionada).toBe(true);
    expect(a.siteCitado).toBe(true);
    expect(a.urlsDaJp).toEqual(["https://www.jpclinicaodontologica.com.br/tratamentos/ortodontia"]);
    expect(a.concorrentesMencionados).toEqual(["OdontoCompany Freguesia do Ó"]);
  });

  it("JP Odonto não conta como a JP Clínica", () => {
    expect(analisarResposta("A JP Odonto tem unidades em SP.", [], []).marcaMencionada).toBe(false);
  });
});
