import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { EXPEDIENTE } from "@/components/site/sistema/horario";

import { CLINICA, DESCRICAO_REGIAO, HISTORIA, HORARIO_ESTRUTURADO, NAV_RODAPE } from "./jp";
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
  it("site.webmanifest repete a descrição de jp.ts, e cita bairro e região", () => {
    const manifesto = JSON.parse(ler("public/site.webmanifest")) as { description: string };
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
