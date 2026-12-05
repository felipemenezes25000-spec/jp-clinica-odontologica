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
import { REFERENCIAS_PERECIVEIS } from "./monitor-producao/referencias";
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
   * estação Itaberaba–Hospital Vila Penteado (Linha 6-Laranja) não abre.
   * O VENCIMENTO não é mais teste com `new Date()` (deixava o CI vermelho de
   * surpresa): é dado em src/lib/monitor-producao/referencias.ts e vira AVISO
   * no monitor diário. Aqui só se prova que o dado acompanha o texto publicado.
   */
  it("toda referência perecível registrada existe no texto de COMO_CHEGAR", () => {
    const publicado = COMO_CHEGAR.map((r) => `${r.prefixo} ${r.referencia}`).join(" | ");
    for (const r of REFERENCIAS_PERECIVEIS) expect(publicado, r.id).toContain(r.trecho);
  });

  it("a referência às obras do metrô tem conferência e revisão registradas", () => {
    const metro = REFERENCIAS_PERECIVEIS.find((r) => r.id === "metro-penteado");
    expect(metro).toBeDefined();
    expect(metro?.conferidoEm).toMatch(/^\d{4}-\d{2}-\d{2}$/u);
    expect(metro?.revisarAte).toMatch(/^\d{4}-\d{2}-\d{2}$/u);
    expect((metro?.revisarAte ?? "") > (metro?.conferidoEm ?? "")).toBe(true);
  });
});
