import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { contatoWhatsApp } from "@/lib/contato";
import { CLINICA, COMO_CHEGAR, TRATAMENTOS } from "@/lib/jp";

import { ComoChegar } from "./ComoChegar";
import {
  BAIRROS_PROXIMOS,
  LINK_DA_ROTA,
  MEDICAO_DISTANCIAS,
  ROTA_DE_TRANSPORTE_PUBLICO,
  SITE_DA_SPTRANS,
  listaNatural,
  textoDasRegioes,
} from "./dados";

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
    expect(html).toContain(`href="${CLINICA.telefoneHref}"`);
    expect(html).toContain(`href="${CLINICA.telefoneFixoHref}"`);
    const linksWhatsApp = [...html.matchAll(/<a [^>]*href="([^"]+)"/gu)]
      .map(([, href]) => href)
      .filter((href) => href?.startsWith(CLINICA.whatsappHref));
    const orientacao = contatoWhatsApp("orientacao");
    expect(linksWhatsApp).toEqual([orientacao, orientacao]);
    expect(texto).toContain("Pedir orientação no WhatsApp");
    expect(texto).toContain("Falar com a JP no WhatsApp");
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

  it("bairros próximos com a distância medida no mapa, sem tempo de viagem", () => {
    for (const b of BAIRROS_PROXIMOS) expect(texto).toContain(`${b.nome}: cerca de ${b.km} km`);
    expect(texto).toContain("OpenStreetMap");
    expect(texto).toContain(`em ${MEDICAO_DISTANCIAS.medidoEmTexto}`);
    expect(MEDICAO_DISTANCIAS.medidoEm).toMatch(/^\d{4}-\d{2}-\d{2}$/u);
    expect(MEDICAO_DISTANCIAS.metodo).toContain("OpenStreetMap");
    expect(texto).not.toMatch(/\d+\s?min/iu);
  });

  it("transporte público: aponta Google Maps e SPTrans, sem afirmar linha", () => {
    expect(html).toContain(`href="${ROTA_DE_TRANSPORTE_PUBLICO.replace(/&/gu, "&amp;")}"`);
    expect(ROTA_DE_TRANSPORTE_PUBLICO).toContain("travelmode=transit");
    expect(html).toContain(`href="${SITE_DA_SPTRANS}"`);
  });

  it("foto da fachada com dimensões, alt e carga adiada; link para a urgência", () => {
    expect(html).toMatch(/<img[^>]+width="1086"[^>]+height="814"[^>]+loading="lazy"/u);
    expect(html).toContain(`alt="Fachada verde da ${CLINICA.nome}, na Rua Rio Verde"`);
    expect(html).toContain('href="/urgencia-odontologica"');
  });

  it("não afirma o que a clínica não confirmou", () => {
    expect(texto).not.toMatch(
      /estacionamento|vaga de carro|linha \d|\blinhas? \d|acessibilidade|ponto de ônibus/iu,
    );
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
