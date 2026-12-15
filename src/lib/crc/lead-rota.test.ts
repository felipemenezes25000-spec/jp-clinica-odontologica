/**
 * O handler de /api/crc/lead: o lead nunca mente.
 *
 * Falha ao gravar responde 503 `{ok:false}` e o corpo NÃO carrega o texto do
 * erro (que pode ecoar valor do banco); 200 só para gravado, duplicata e
 * campo-armadilha. O limite de taxa e o banco são trocados por doubles.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  permitir: vi.fn<(ip: string) => Promise<boolean>>(),
  bancoOk: vi.fn(() => ({ ok: true })),
  selecionarUm: vi.fn(),
  registrarLead: vi.fn(),
  registrar: vi.fn(),
}));

vi.mock("@/lib/limite-de-taxa", () => ({
  criarLimiteCompartilhado: () => m.permitir,
  ipDoPedido: () => "1.2.3.4",
}));
vi.mock("@/lib/crc/servidor/banco", () => ({
  bancoConfigurado: m.bancoOk,
  selecionarUm: m.selecionarUm,
}));
vi.mock("@/lib/crc/servidor/registro", () => ({
  registrar: m.registrar,
  descreverErro: (e: unknown) => (e instanceof Error ? e.message : "Erro desconhecido."),
}));
vi.mock("@/lib/crc/aplicacao/leads", () => ({
  lerAtribuicao: () => ({}),
  registrarLead: m.registrarLead,
}));

import { Route } from "@/routes/api/crc/lead";

type Handler = (c: { request: Request }) => Promise<Response>;
const POST = (Route.options as unknown as { server: { handlers: { POST: Handler } } }).server
  .handlers.POST;

const enviar = (corpo: unknown) =>
  POST({
    request: new Request("https://x/api/crc/lead", {
      method: "POST",
      body: JSON.stringify(corpo),
    }),
  });

describe("POST /api/crc/lead", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.permitir.mockResolvedValue(true);
    m.bancoOk.mockReturnValue({ ok: true });
    m.selecionarUm.mockResolvedValue({ id: "c1", organization_id: "o1" });
    m.registrarLead.mockResolvedValue({ criado: true });
  });

  it("grava e responde 200", async () => {
    const r = await enviar({ nome: "Maria", telefone: "11976165117" });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true, recebido: true });
    expect(m.registrarLead.mock.calls[0]?.[0]).not.toHaveProperty("canalPreferido");
  });

  it("só repassa a preferência explícita por ligação", async () => {
    const pedido = { nome: "Teste", telefone: "11912345678", url: "/" };
    await enviar({ ...pedido, canalPreferido: "ligacao" });
    expect(m.registrarLead).toHaveBeenCalledWith(
      expect.objectContaining({ canalPreferido: "ligacao" }),
    );
    await enviar({ ...pedido, canalPreferido: ["ligacao"], mensagem: "ligacao" });
    expect(m.registrarLead.mock.calls[1]?.[0]).not.toHaveProperty("canalPreferido");
  });

  it("falha ao gravar responde 503 e o corpo não contém o texto do erro", async () => {
    m.registrarLead.mockRejectedValue(new Error("Key (telefone)=(11976165117) already exists"));
    const r = await enviar({ nome: "Maria", telefone: "11976165117" });
    const texto = await r.text();
    expect(r.status).toBe(503);
    expect(JSON.parse(texto)).toMatchObject({ ok: false });
    expect(texto).not.toContain("11976165117");
    expect(texto).not.toContain("already exists");
    expect(m.registrar).toHaveBeenCalledWith("erro", "Falha ao registrar lead.", expect.anything());
  });

  it("banco não configurado e clínica ausente também são 503, nunca 200", async () => {
    m.bancoOk.mockReturnValue({ ok: false });
    expect((await enviar({ nome: "Maria", telefone: "1" })).status).toBe(503);
    m.bancoOk.mockReturnValue({ ok: true });
    m.selecionarUm.mockResolvedValue(null);
    expect((await enviar({ nome: "Maria", telefone: "1" })).status).toBe(503);
  });

  it("duplicata e campo-armadilha respondem 200 sem gravar de novo", async () => {
    m.registrarLead.mockResolvedValue({ criado: false, motivo: "duplicado" });
    expect((await enviar({ nome: "Maria", telefone: "1" })).status).toBe(200);
    const rLigacao = await enviar({ nome: "Teste", telefone: "1", canalPreferido: "ligacao" });
    expect(rLigacao.status).toBe(200);
    expect(await rLigacao.json()).toEqual({ ok: true, recebido: true });
    m.registrarLead.mockClear();
    const r = await enviar({ nome: "Bot", empresa: "ACME" });
    expect(r.status).toBe(200);
    expect(m.registrarLead).not.toHaveBeenCalled();
  });

  it("limite de taxa responde 429; corpo inválido 400", async () => {
    m.permitir.mockResolvedValue(false);
    expect((await enviar({ nome: "Maria" })).status).toBe(429);
    m.permitir.mockResolvedValue(true);
    const r = await POST({
      request: new Request("https://x/", { method: "POST", body: "{nao-json" }),
    });
    expect(r.status).toBe(400);
  });
});
