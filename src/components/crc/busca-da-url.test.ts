import { describe, expect, it } from "vitest";
import { validarBuscaDoCrc } from "./busca-da-url";

/** O que a tela recebe: o roteador espalha a busca bruta por baixo da validada. */
const comoORoteadorMescla = (bruta: Record<string, unknown>) => ({
  ...bruta,
  ...validarBuscaDoCrc(bruta),
});

describe("busca da URL do CRC", () => {
  it("período fora de 7/30/90 não chega à tela (cai no padrão)", () => {
    const busca = comoORoteadorMescla({ periodo: 9000 });
    expect(busca.periodo).toBeUndefined();
    expect(busca.periodo ?? 30).toBe(30);
  });

  it("janela fora de 7/14/30 não chega à agenda", () => {
    expect(comoORoteadorMescla({ janela: 9000 }).janela).toBeUndefined();
    expect(comoORoteadorMescla({ janela: "14" }).janela).toBe(14);
  });

  it("valores válidos passam", () => {
    const busca = comoORoteadorMescla({ periodo: 90, janela: 7, paciente: " abc ", minhas: true });
    expect(busca).toMatchObject({ periodo: 90, janela: 7, paciente: "abc", minhas: true });
  });

  it("toda chave conhecida volta presente, mesmo inválida (para sobrescrever a bruta)", () => {
    const v = validarBuscaDoCrc({});
    for (const chave of [
      "paciente",
      "conversa",
      "janela",
      "q",
      "ficha",
      "tipo",
      "etapa",
      "minhas",
      "periodo",
      "clinica",
    ]) {
      expect(Object.hasOwn(v, chave)).toBe(true);
    }
  });

  it("texto que o roteador converteu em número continua texto", () => {
    expect(comoORoteadorMescla({ q: 123 }).q).toBe("123");
    expect(comoORoteadorMescla({ q: "   " }).q).toBeUndefined();
  });

  it("minhas: 1, '1', true e 'true' ligam; qualquer outra coisa desliga", () => {
    for (const v of [1, "1", true, "true"])
      expect(comoORoteadorMescla({ minhas: v }).minhas).toBe(true);
    for (const v of [0, "0", false, "sim"])
      expect(comoORoteadorMescla({ minhas: v }).minhas).toBeUndefined();
  });

  it("unidade com mais de 64 caracteres é recusada", () => {
    expect(comoORoteadorMescla({ clinica: "x".repeat(65) }).clinica).toBeUndefined();
    expect(comoORoteadorMescla({ clinica: "unidade-1" }).clinica).toBe("unidade-1");
  });
});
