import { describe, expect, it } from "vitest";

import { JANELA_DIAS } from "./atribuicao";
import {
  compararJanelas,
  DEFINICOES_PROVISORIAS,
  ETAPAS_DO_FUNIL,
  etapasVisiveis,
  janelaAnterior,
  janelaDosUltimosDias,
  JANELA_DE_ATRIBUICAO_DIAS,
  medidaDisponivel,
  medidaIndisponivel,
  mesFechadoAnterior,
  ORIGEM_DESCONHECIDA,
  rotuloDaCampanha,
  validarPeriodo,
} from "./growth-funil";

// 04/12/2026 15:00 em São Paulo (UTC-3).
const AGORA = new Date("2026-12-04T18:00:00.000Z");

describe("período", () => {
  it("só aceita 7, 30 e 90", () => {
    expect(validarPeriodo(7)).toBe(7);
    expect(validarPeriodo("30")).toBe(30);
    expect(validarPeriodo(90)).toBe(90);
    expect(validarPeriodo(9000)).toBeNull();
    expect(validarPeriodo("abc")).toBeNull();
    expect(validarPeriodo(null)).toBeNull();
    expect(validarPeriodo(undefined)).toBeNull();
  });
});

describe("janelas, no fuso de São Paulo", () => {
  it("os últimos 7 dias incluem hoje e começam à meia-noite local", () => {
    const j = janelaDosUltimosDias(7, AGORA);
    expect(j.fuso).toBe("America/Sao_Paulo");
    expect(j.ultimoDia).toBe("2026-12-04");
    expect(j.primeiroDia).toBe("2026-11-28");
    // meia-noite local de 28/11 = 03:00 UTC
    expect(j.de).toBe("2026-11-28T03:00:00.000Z");
    // fim exclusivo: a virada para 05/12 local
    expect(j.ate).toBe("2026-12-05T03:00:00.000Z");
  });

  it("às 22h locais o dia local ainda é o mesmo (e não o dia UTC)", () => {
    const tarde = new Date("2026-12-05T01:30:00.000Z"); // 22:30 de 04/12 em SP
    expect(janelaDosUltimosDias(7, tarde).ultimoDia).toBe("2026-12-04");
  });

  it("a janela anterior tem a mesma duração e termina onde a atual começa", () => {
    const atual = janelaDosUltimosDias(30, AGORA);
    const ant = janelaAnterior(atual);
    expect(ant.dias).toBe(30);
    expect(ant.ate).toBe(atual.de);
    expect(ant.ultimoDia).toBe("2026-11-04");
    expect(ant.primeiroDia).toBe("2026-10-06");
  });

  it("o mês fechado é o anterior ao corrente, inteiro", () => {
    const m = mesFechadoAnterior(AGORA);
    expect(m.mes).toBe("2026-11-01");
    expect(m.dias).toBe(30);
    expect(m.de).toBe("2026-11-01T03:00:00.000Z");
    expect(m.ate).toBe("2026-12-01T03:00:00.000Z");
  });

  it("em janeiro, o mês fechado é dezembro do ano anterior", () => {
    const m = mesFechadoAnterior(new Date("2027-01-10T12:00:00.000Z"));
    expect(m.mes).toBe("2026-12-01");
    expect(m.dias).toBe(31);
  });

  it("não lê o relógio: a mesma entrada dá a mesma saída", () => {
    expect(janelaDosUltimosDias(90, AGORA)).toEqual(janelaDosUltimosDias(90, AGORA));
  });
});

describe("comparação entre períodos", () => {
  const j = janelaDosUltimosDias(30, AGORA);
  const cob = { escopo: "teste", limite: null };
  const m = (n: number) => medidaDisponivel(n, j, cob);

  it("recusa durações diferentes, dizendo por quê", () => {
    const c = compararJanelas(m(10), m(8), 30, 7);
    expect(c.estado).toBe("indisponivel");
    if (c.estado === "indisponivel") expect(c.motivo).toMatch(/durações diferentes/u);
  });

  it("recusa base anterior zero (variação sobre zero não existe)", () => {
    expect(compararJanelas(m(10), m(0), 30, 30).estado).toBe("indisponivel");
  });

  it("recusa quando falta um dos números", () => {
    const sem = medidaIndisponivel("sem fonte", j, cob);
    expect(compararJanelas(m(10), sem, 30, 30).estado).toBe("indisponivel");
  });

  it("calcula a variação quando as durações batem", () => {
    const c = compararJanelas(m(15), m(10), 30, 30);
    expect(c).toEqual({ estado: "disponivel", variacaoPct: 50, anterior: 10 });
  });
});

describe("o contrato do funil", () => {
  it("reusa a janela de atribuição do CRC (90 dias)", () => {
    expect(JANELA_DE_ATRIBUICAO_DIAS).toBe(JANELA_DIAS);
    expect(JANELA_DE_ATRIBUICAO_DIAS).toBe(90);
  });

  it("as etapas sem emissor ficam escondidas", () => {
    expect(ETAPAS_DO_FUNIL.some((e) => e.situacao === "sem_emissor")).toBe(true);
    expect(etapasVisiveis().every((e) => e.situacao !== "sem_emissor")).toBe(true);
  });

  it("agendamento e comparecimento estão marcados como provisórios", () => {
    const prov = ETAPAS_DO_FUNIL.filter((e) => e.situacao === "provisoria").map((e) => e.id);
    expect(prov).toEqual(["agendamento", "comparecimento"]);
    expect(DEFINICOES_PROVISORIAS.map((d) => d.termo)).toEqual(["Agendamento", "Paciente novo"]);
  });

  it("toda etapa de pessoa tem chave de deduplicação, e clique nunca é pessoa", () => {
    for (const e of ETAPAS_DO_FUNIL) expect(e.chaveDeDeduplicacao.length).toBeGreaterThan(0);
    const cliques = ETAPAS_DO_FUNIL.filter((e) => e.fonte === "ga4");
    for (const e of cliques) expect(e.chaveDeDeduplicacao).toMatch(/GA4|navegador/u);
  });

  it("origem sem campanha vira o balde explícito", () => {
    expect(rotuloDaCampanha("geral")).toBe(ORIGEM_DESCONHECIDA);
    expect(rotuloDaCampanha("  ")).toBe(ORIGEM_DESCONHECIDA);
    expect(rotuloDaCampanha("implantes")).toBe("implantes");
  });
});
