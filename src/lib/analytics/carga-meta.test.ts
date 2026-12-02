import { describe, expect, it } from "vitest";

import { cargaParaMeta, decidirEventoDeClique } from "./eventos";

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

describe("clique não é lead recebido", () => {
  it("o generate_lead do WhatsApp vem marcado como intenção", () => {
    const msg = encodeURIComponent("Olá! Gostaria de agendar uma avaliação.");
    const r = decidirEventoDeClique({
      href: `https://wa.me/5511976165117?text=${msg}`,
      rotulo: "Agendar",
      origem: "hero",
      pathname: "/",
    });
    expect(r?.evento).toBe("generate_lead");
    expect(r?.dados["lead_stage"]).toBe("intencao");
    expect(cargaParaMeta(r?.dados ?? {})).not.toHaveProperty("lead_stage");
  });
});
