import { describe, expect, it } from "vitest";

import { HISTORIA } from "./jp";

/**
 * `HISTORIA.anos` é literal de propósito (servidor e
 * navegador não podem divergir na virada do ano). O custo é alguém lembrar de
 * mudar em 17/08. Este teste é o lembrete: no dia do aniversário o CI fica
 * vermelho até o número ser atualizado — em vez de o site passar um ano
 * dizendo a idade errada para o Google, para as IAs e para o paciente.
 */
function anosCompletos(fundacaoBR: string, hoje: Date): number {
  const [d, m, a] = fundacaoBR.split("/").map(Number) as [number, number, number];
  let anos = hoje.getFullYear() - a;
  if (hoje.getMonth() + 1 < m || (hoje.getMonth() + 1 === m && hoje.getDate() < d)) anos -= 1;
  return anos;
}

describe("idade da clínica", () => {
  it("HISTORIA.anos bate com a data de fundação", () => {
    expect(
      HISTORIA.anos,
      `Hoje a clínica tem ${String(anosCompletos(HISTORIA.fundacaoData, new Date()))} anos: atualize HISTORIA.anos em src/lib/jp.ts e regere as peças sociais.`,
    ).toBe(anosCompletos(HISTORIA.fundacaoData, new Date()));
  });

  it("a conta está certa nas bordas", () => {
    expect(anosCompletos("17/08/2002", new Date(2026, 7, 16))).toBe(23);
    expect(anosCompletos("17/08/2002", new Date(2026, 7, 17))).toBe(24);
  });
});
