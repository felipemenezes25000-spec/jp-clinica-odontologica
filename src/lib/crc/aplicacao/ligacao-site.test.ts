import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../servidor/banco", () => import("../testes/banco-memoria"));
vi.mock("../servidor/registro", () => ({
  registrar: vi.fn(),
  auditar: vi.fn(),
  descreverErro: String,
}));
const provedor = vi.hoisted(() => vi.fn(async () => ({ configurado: false })));
vi.mock("../integracoes/whatsapp/provedores", () => ({ criarProvedorMensageria: provedor }));

import { instalarHandlers } from "../automacao/handlers";
import { conteudo, limparBanco } from "../testes/banco-memoria";
import { processarEventos } from "./eventos";
import { lerAtribuicao, registrarLead } from "./leads";

const contato = {
  organizationId: "org1",
  clinicId: "clinica1",
  nome: "Teste",
  telefone: "11912345678",
  email: null,
  atribuicao: lerAtribuicao("/"),
};
const ligacao = {
  ...contato,
  canalPreferido: "ligacao" as const,
  mensagem: "Solicito uma ligação da recepção pelo formulário do site.",
};

describe("canal de contato do formulário do site", () => {
  beforeEach(() => {
    limparBanco();
    provedor.mockClear();
    instalarHandlers();
  });

  it("gera a tarefa de ligar sem iniciar a automação de WhatsApp", async () => {
    await registrarLead(ligacao);
    expect(conteudo("crc_leads")).toMatchObject([{ origem: "SITE", landing_page: "/" }]);
    expect(conteudo("crc_opportunities")).toMatchObject([
      { tipo: "NEW_LEAD", motivo: expect.stringContaining("ligação") },
    ]);
    expect(await processarEventos()).toMatchObject({ processados: 1, falhados: 0 });
    expect(provedor).not.toHaveBeenCalled();
  });

  it("mantém a automação sem preferência explícita, mesmo que o texto mencione ligação", async () => {
    await registrarLead({ ...contato, mensagem: ligacao.mensagem });
    expect(await processarEventos()).toMatchObject({ processados: 1, falhados: 0 });
    expect(provedor).toHaveBeenCalledWith(contato.organizationId, contato.clinicId);
  });

  it("uma repetição não reabre tarefa encerrada nem gera outro evento", async () => {
    await registrarLead(ligacao);
    const tarefa = conteudo("crc_opportunities")[0]!;
    tarefa["fechada_em"] = new Date().toISOString();
    expect(await registrarLead(ligacao)).toEqual({ criado: false, motivo: "duplicado" });
    expect(conteudo("crc_opportunities")).toEqual([tarefa]);
    expect(conteudo("crc_events").filter((e) => e["tipo"] === "lead.created")).toHaveLength(1);
  });

  it("um pedido duplicado preserva a preferência da primeira solicitação", async () => {
    await registrarLead(ligacao);
    expect(await registrarLead(contato)).toEqual({ criado: false, motivo: "duplicado" });
    expect(await processarEventos()).toMatchObject({ processados: 1, falhados: 0 });
    expect(conteudo("crc_opportunities")).toHaveLength(1);
    expect(provedor).not.toHaveBeenCalled();
  });
});
