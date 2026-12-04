import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CLINICA, COMO_CHEGAR, TRATAMENTOS } from "@/lib/jp";

import { ComoChegar } from "./ComoChegar";
import { LINK_DA_ROTA, listaNatural, textoDasRegioes } from "./dados";

const html = renderToStaticMarkup(createElement(ComoChegar));
/** Texto visível, sem marcação e sem o escape de entidades. */
const texto = html
  .replace(/<[^>]+>/gu, " ")
  .replace(/&amp;/gu, "&")
  .replace(/\s+/gu, " ");

describe("/como-chegar — conteúdo visível", () => {
  it("traz endereço, horário, WhatsApp (principal) e fixo de jp.ts, com links reais", () => {
    for (const v of [CLINICA.endereco, CLINICA.horario, CLINICA.telefoneFixo, CLINICA.whatsapp]) {
      expect(texto).toContain(v);
    }
    expect(html).toContain(`href="${CLINICA.telefoneFixoHref}"`);
    expect(html).toContain(`href="${CLINICA.whatsappHref}"`);
  });

  it("lista todas as referências de COMO_CHEGAR", () => {
    for (const r of COMO_CHEGAR) expect(texto).toContain(r.referencia);
  });

  it("cada região de CLINICA.regioes está no texto visível (SEOL-02: espelha o areaServed)", () => {
    for (const regiao of CLINICA.regioes) expect(texto).toContain(regiao);
    expect(texto).toContain(textoDasRegioes());
  });

  it("botão de rota e de mapa, sem iframe carregado no início", () => {
    expect(html).toContain(`href="${LINK_DA_ROTA.replace(/&/gu, "&amp;")}"`);
    expect(html).toContain(`href="${CLINICA.mapsHref.replace(/&/gu, "&amp;")}"`);
    expect(html).not.toContain("<iframe");
    expect(texto).toContain("Ver o mapa aqui na página");
  });

  it("linka os tratamentos e tem um único H1", () => {
    for (const t of TRATAMENTOS) expect(html).toContain(`href="/tratamentos/${t.slug}"`);
    expect(html.match(/<h1[ >]/gu)).toHaveLength(1);
  });

  it("não afirma o que a clínica não confirmou", () => {
    expect(texto).not.toMatch(/estacionamento|ônibus|vaga de carro|linha \d|acessibilidade/iu);
    expect(texto).not.toMatch(/\bmelhor\b|garant|R\$\s?\d/iu);
  });
});

describe("auxiliares", () => {
  it("listaNatural usa vírgula e 'e' final", () => {
    expect(listaNatural(["A", "B", "C"])).toBe("A, B e C");
    expect(listaNatural(["A", "B"])).toBe("A e B");
    expect(listaNatural(["A"])).toBe("A");
  });

  it("a rota codifica o endereço completo", () => {
    expect(LINK_DA_ROTA).toContain("destination=");
    expect(decodeURIComponent(LINK_DA_ROTA)).toContain(CLINICA.endereco);
  });
});
