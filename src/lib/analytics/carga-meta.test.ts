import { describe, expect, it } from "vitest";

import { cargaParaMeta } from "./eventos";

describe("carga enviada à Meta", () => {
  it("não leva tratamento, página, rótulo, origem nem atribuição", () => {
    const carga = {
      channel: "whatsapp",
      treatment: "implantes-dentarios",
      pagina: "/implante-dentario",
      rotulo: "Agendar avaliação de implante",
      origem: "hero",
      landing_page: "/implante-dentario",
      utm_term: "implante dentario freguesia",
      utm_campaign: "implantes",
      gclid: "abc",
      event_id: "x",
    };
    expect(cargaParaMeta(carga)).toEqual({ channel: "whatsapp" });
  });

  it("um campo novo fica fora por padrão", () => {
    expect(cargaParaMeta({ sintoma: "dor" })).toEqual({});
  });
});
