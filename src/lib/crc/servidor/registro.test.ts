/**
 * Mascaramento por VALOR nos logs de erro.
 *
 * `mascarar` age pela chave; um erro do banco chega como texto solto e podia
 * levar telefone, e-mail ou CPF ao stdout da Vercel sem máscara.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { mascarar, mascararParaLog, mascararTexto, registrar } from "./registro";

describe("mascararTexto", () => {
  it("texto enorme sem @ não trava e corta antes de mascarar", () => {
    const inicio = performance.now();
    const saida = mascararTexto("a".repeat(50_000));
    expect(performance.now() - inicio).toBeLessThan(500);
    expect(saida).toContain("(50000 caracteres)");
    expect(saida.length).toBeLessThan(2100);
  });

  it("telefone partido no corte não sobra pela metade", () => {
    const saida = mascararTexto(`${"x".repeat(1995)}11976165117${"y".repeat(100)}`);
    expect(saida).not.toMatch(/d{4,}/u);
  });

  it.each([
    ["Key (telefone)=(11976165117) already exists", "11976165117"],
    ["ligar +55 (11) 97616-5117 hoje", "97616-5117"],
    ["cpf 123.456.789-09 duplicado", "123.456.789-09"],
    ["cnpj 12345678000190", "12345678000190"],
  ])("esconde número em %s", (entrada, trecho) => {
    const saida = mascararTexto(entrada);
    expect(saida).not.toContain(trecho);
    expect(saida).toContain("[número oculto]");
  });

  it("esconde e-mail", () => {
    const saida = mascararTexto("duplicate key maria.silva@exemplo.com.br violates unique");
    expect(saida).not.toContain("maria");
    expect(saida).toBe("duplicate key [email oculto] violates unique");
  });

  it("preserva texto comum, datas e números curtos", () => {
    const t = "HTTP 503 em 2026-12-04, 200 caracteres, tentativa 3 de 5";
    expect(mascararTexto(t)).toBe(t);
  });
});

describe("mascararParaLog", () => {
  it("olha o valor mesmo quando a chave é inocente, em qualquer profundidade", () => {
    const saida = mascararParaLog({
      detalhe: "Key (telefone)=(11976165117) already exists; maria@x.com",
      aninhado: { lista: ["fale com 11976165117"] },
    }) as { detalhe: string; aninhado: { lista: string[] } };
    expect(saida.detalhe).not.toContain("11976165117");
    expect(saida.detalhe).not.toContain("maria@x.com");
    expect(saida.aninhado.lista[0]).toBe("fale com [número oculto]");
  });

  it("mantém a máscara por chave", () => {
    const saida = mascararParaLog({
      telefone: "11976165117",
      email: "maria@x.com",
      cpf: "1",
    }) as Record<string, string>;
    expect(saida["telefone"]).not.toContain("11976165117");
    expect(saida["email"]).not.toContain("maria@");
    expect(saida["cpf"]).toBe("[documento oculto]");
  });
});

describe("mascarar (auditoria e dead letter) continua sem mexer em valores", () => {
  it("não troca ids numéricos longos dentro de texto", () => {
    expect(mascarar({ ref: "page 123456789012345" })).toEqual({ ref: "page 123456789012345" });
  });
});

describe("registrar", () => {
  afterEach(() => vi.restoreAllMocks());

  it("não imprime telefone nem e-mail, nem na mensagem nem no detalhe", () => {
    const erro = vi.spyOn(console, "error").mockImplementation(() => undefined);
    registrar("erro", "Falha para 11976165117", {
      detalhe: "Key (telefone)=(11976165117) already exists; maria@x.com",
    });
    const linha = String(erro.mock.calls[0]?.[0]);
    expect(linha).not.toContain("11976165117");
    expect(linha).not.toContain("maria@x.com");
    expect(JSON.parse(linha)).toMatchObject({ nivel: "erro" });
  });
});
