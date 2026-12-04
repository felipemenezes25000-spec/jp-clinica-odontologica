import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { EXPEDIENTE } from "@/components/site/sistema/horario";

import {
  CLINICA,
  COMO_CHEGAR,
  DESCRICAO_REGIAO,
  HISTORIA,
  HORARIO_ESTRUTURADO,
  NAV_RODAPE,
} from "./jp";
import { descricaoLocal, tituloLocal } from "./seo";

const ler = (caminho: string) => readFileSync(join(process.cwd(), caminho), "utf8");

describe("horário estruturado x expediente exibido (SEOL-04)", () => {
  it("abre e fecha nas mesmas horas que o 'aberto agora' e o texto", () => {
    const hora = (hhmm: string) => Number(hhmm.slice(0, 2));
    expect(hora(HORARIO_ESTRUTURADO.abre)).toBe(EXPEDIENTE.abre);
    expect(hora(HORARIO_ESTRUTURADO.fecha)).toBe(EXPEDIENTE.fecha);
    expect(HORARIO_ESTRUTURADO.dias).toHaveLength(EXPEDIENTE.dias.length);
    expect(CLINICA.horario).toContain(HORARIO_ESTRUTURADO.abre);
    expect(CLINICA.horario).toContain(HORARIO_ESTRUTURADO.fecha);
  });
});

describe("texto de região numa fonte só (SEOL-10)", () => {
  it("manifest.webmanifest repete a descrição de jp.ts, e cita bairro e região", () => {
    const manifesto = JSON.parse(ler("public/manifest.webmanifest")) as { description: string };
    expect(manifesto.description).toBe(DESCRICAO_REGIAO);
    expect(manifesto.description).toContain(HISTORIA.regiaoAtual);
    expect(manifesto.description).toContain(CLINICA.local.bairro);
  });

  it("__root.tsx monta título e descrição de seo.ts/jp.ts, sem a região em literal", () => {
    const root = ler("src/routes/__root.tsx");
    expect(root).not.toMatch(/Dentista na Freguesia/u);
    expect(root).not.toMatch(/região da Freguesia/u);
    expect(root).toContain("tituloLocal(");
    expect(root).toContain("DESCRICAO_REGIAO");
  });

  it("o título e a descrição de reserva cabem no que o Google exibe", () => {
    expect(tituloLocal("Dentista").length).toBeLessThanOrEqual(60);
    expect(
      descricaoLocal(DESCRICAO_REGIAO, "Agende sua avaliação pelo WhatsApp.").length,
    ).toBeLessThanOrEqual(155);
  });
});

describe("rodapé e home (SEOL-01, SEOL-09)", () => {
  it("NAV_RODAPE leva a /como-chegar", () => {
    expect(NAV_RODAPE.some((i) => i.href === "/como-chegar")).toBe(true);
  });

  it("index.tsx não instrui a adicionar aggregateRating", () => {
    const index = ler("src/routes/index.tsx");
    expect(index).not.toMatch(/faltava o que mais rende/u);
    expect(index).toMatch(/aggregateRating[^\n]*NÃO entra/u);
  });
});

describe("referência perecível de COMO_CHEGAR (SEOL-08)", () => {
  /*
   * "Próximo às obras da futura estação Penteado do metrô" vale enquanto a
   * estação Itaberaba–Hospital Vila Penteado (Linha 6-Laranja) não abre:
   * conferido em 04/12/2026 (87,7% das obras em 02/11/2026, entrega prevista
   * para o fim de 2026). Quando abrir, "obras da futura estação" vira
   * informação falsa na home, na FAQ, no JSON-LD, no llms.txt e em
   * /como-chegar de uma vez. Este teste vence de propósito: reprova a partir
   * de 01/02/2027 para alguém reconferir com a clínica e trocar o texto (por
   * exemplo, "Perto da estação Itaberaba–Hospital Vila Penteado") ou empurrar
   * a data com uma nova conferência.
   */
  const REVISAR_ATE = "2027-02-01";
  it(`a referência às obras do metrô foi reconferida antes de ${REVISAR_ATE}`, () => {
    const temObra = COMO_CHEGAR.some((r) =>
      /futura estação|obras/iu.test(`${r.prefixo} ${r.referencia}`),
    );
    if (!temObra) return;
    const hoje = new Date().toISOString().slice(0, 10);
    expect(
      hoje < REVISAR_ATE,
      "Reconferir com a clínica se a estação Itaberaba–Hospital Vila Penteado já abriu (COMO_CHEGAR em src/lib/jp.ts).",
    ).toBe(true);
  });
});
