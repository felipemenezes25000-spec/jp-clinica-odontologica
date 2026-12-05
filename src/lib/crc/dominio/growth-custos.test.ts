import { describe, expect, it } from "vitest";

import {
  custoPorAcao,
  custoPorLead,
  custoPorPacienteNovo,
  exibirMedida,
  formatarBrl,
  retornoSobreGasto,
  type EntradaDeCusto,
} from "./growth-custos";
import { mesFechadoAnterior } from "./growth-funil";

const janela = mesFechadoAnterior(new Date("2026-12-04T18:00:00.000Z"));
const cobertura = { escopo: "teste", limite: null };
const com = (gasto: number | null): EntradaDeCusto => ({ gasto, janela, cobertura });

describe("custo por contato (CPL)", () => {
  it("divide o gasto pelos contatos, em reais, com a janela e a cobertura", () => {
    const m = custoPorLead(com(1000), 40);
    expect(m.estado).toBe("disponivel");
    if (m.estado === "disponivel") {
      expect(m.valor).toBe(25);
      expect(m.moeda).toBe("BRL");
      expect(m.janela.dias).toBe(30);
      expect(m.cobertura.escopo).toBe("teste");
    }
  });

  it("arredonda em centavos", () => {
    const m = custoPorLead(com(100), 3);
    expect(m.valor).toBe(33.33);
  });

  it("sem gasto lançado é indisponível, e não R$ 0,00", () => {
    for (const gasto of [null, 0]) {
      const m = custoPorLead(com(gasto), 40);
      expect(m.estado).toBe("indisponivel");
      expect(m.valor).toBeNull();
      expect(m.motivo).toMatch(/gasto/iu);
    }
  });

  it("sem contatos é indisponível (divisão por zero não tem resposta)", () => {
    const m = custoPorLead(com(1000), 0);
    expect(m.estado).toBe("indisponivel");
    expect(m.motivo).toMatch(/zero/u);
    expect(custoPorLead(com(1000), null).estado).toBe("indisponivel");
  });

  it("recusa número negativo, infinito ou NaN", () => {
    expect(custoPorLead(com(-5), 10).estado).toBe("indisponivel");
    expect(custoPorLead(com(Number.NaN), 10).estado).toBe("indisponivel");
    expect(custoPorLead(com(1000), -1).estado).toBe("indisponivel");
    expect(custoPorLead(com(Number.POSITIVE_INFINITY), 10).estado).toBe("indisponivel");
  });
});

describe("CPA só para ação nomeada", () => {
  it("sem o nome da ação, a conta é recusada", () => {
    const m = custoPorAcao(com(1000), { nome: "  ", quantidade: 10 });
    expect(m.estado).toBe("indisponivel");
    expect(m.motivo).toMatch(/nomeada/u);
  });

  it("com nome e quantidade, calcula", () => {
    const m = custoPorAcao(com(900), { nome: "Avaliação agendada", quantidade: 9 });
    expect(m.valor).toBe(100);
  });

  it("com nome mas sem contagem, diz qual contagem falta", () => {
    const m = custoPorAcao(com(900), { nome: "Avaliação agendada", quantidade: null });
    expect(m.estado).toBe("indisponivel");
    expect(m.motivo).toMatch(/Avaliação agendada/u);
  });
});

describe("custo por paciente novo", () => {
  it("sem a ligação contato→paciente→consulta, é indisponível e explica", () => {
    const m = custoPorPacienteNovo(com(1000), null);
    expect(m.estado).toBe("indisponivel");
    expect(m.motivo).toMatch(/coorte/u);
  });

  it("com pacientes novos medidos, divide", () => {
    expect(custoPorPacienteNovo(com(1000), 8).valor).toBe(125);
  });
});

describe("ROAS", () => {
  it("receita confirmada atribuída ÷ gasto", () => {
    expect(retornoSobreGasto(com(1000), 4500).valor).toBe(4.5);
  });

  it("sem gasto, sem receita ou com receita zero é indisponível", () => {
    expect(retornoSobreGasto(com(null), 4500).estado).toBe("indisponivel");
    expect(retornoSobreGasto(com(0), 4500).estado).toBe("indisponivel");
    expect(retornoSobreGasto(com(1000), null).estado).toBe("indisponivel");
    expect(retornoSobreGasto(com(1000), 0).estado).toBe("indisponivel");
  });

  it("o ROAS não tem moeda: é uma razão", () => {
    expect(retornoSobreGasto(com(1000), 2000).moeda).toBeNull();
  });
});

describe("apresentação", () => {
  it("formata em BRL", () => {
    expect(formatarBrl(1234.5).replace(/\s/gu, " ")).toBe("R$ 1.234,50");
  });

  it("indisponível nunca vira número", () => {
    expect(exibirMedida(custoPorLead(com(null), 10), "brl")).toBe("Indisponível");
    expect(exibirMedida(retornoSobreGasto(com(1000), 2500), "razao")).toBe("2,50×");
  });
});
