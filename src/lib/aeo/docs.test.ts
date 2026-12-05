import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { tabelaCobertura, type PerguntaAeo } from "./cobertura";
import { FLAGS_AEO, LIMITE_RIGIDO } from "./plano";
import { PLATAFORMAS } from "./plataformas";

const raiz = process.cwd();
const doc = readFileSync(join(raiz, "docs/auditoria/AEO-GEO-MONITORAMENTO.md"), "utf8");
const readme = readFileSync(join(raiz, "docs/monitoramento/README.md"), "utf8");
const perguntas = JSON.parse(
  readFileSync(join(raiz, "docs/auditoria/aeo-perguntas.json"), "utf8"),
) as PerguntaAeo[];

/** O Prettier realinha colunas de tabela Markdown; comparamos só as células. */
const normalizarTabela = (t: string) =>
  t
    .trim()
    .split(/\r?\n/u)
    .map((l) =>
      l
        .split("|")
        .map((c) => c.trim().replace(/^:?-+:?$/u, "---"))
        .join("|"),
    )
    .join("\n");

describe("documentação do monitoramento", () => {
  it("o doc cita cada flag aceita por parsearArgs, o teto rígido e as palavras-chave", () => {
    for (const f of FLAGS_AEO) expect(doc, f).toContain(f);
    expect(doc).toContain(String(LIMITE_RIGIDO));
    expect(doc).toContain("denominador");
    expect(doc).toContain("indisponível");
    expect(doc).toContain("JP Odonto");
  });

  it("a tabela de cobertura do doc é a gerada do JSON (sem desvio)", () => {
    const m = /<!-- COBERTURA:INICIO -->\n([\s\S]*?)\n<!-- COBERTURA:FIM -->/u.exec(doc);
    expect(m, "marcadores COBERTURA ausentes").not.toBeNull();
    expect(normalizarTabela(m?.[1] ?? "")).toBe(normalizarTabela(tabelaCobertura(perguntas)));
  });

  it("o README das medições exige a seção Retenção, o canal manual e o conteúdo como dado", () => {
    const aeo = readFileSync(join(raiz, "docs/monitoramento/aeo/README.md"), "utf8");
    expect(aeo).toMatch(/^## Retenção$/mu);
    for (const trecho of [
      "12 meses",
      "aprova",
      "nunca edita o original",
      "manual",
      "dado, não instrução",
    ])
      expect(aeo.toLowerCase(), trecho).toContain(trecho.toLowerCase());
    expect(doc).toContain("### Retenção e conteúdo de terceiros");
  });

  it("o doc descreve o esquema v3, as classes de evidência, o relatório e o piloto", () => {
    for (const trecho of [
      "esquema v3",
      "versaoConjunto",
      "buscaAcionada",
      "urlNormalizada",
      "confusao_entidade",
      "citacao_diretorio",
      "mencao_por_alias",
      "relatorio-aeo.mjs",
      "inconclusivo",
      "não medido",
      "Piloto proposto",
      "--teto-usd 1.50",
      "AEO_MODELO_GEMINI",
    ])
      expect(doc, trecho).toContain(trecho);
  });

  it("cada plataforma tem a data da conferência dos preços citada no doc", () => {
    for (const p of Object.values(PLATAFORMAS)) {
      expect(doc, p.id).toContain(p.preco.conferidoEm.split("-").reverse().join("/"));
      expect(doc, p.id).toContain(p.modelo);
    }
  });

  it("o protocolo cobre snapshots imutáveis, LGPD e o que nunca fazer", () => {
    for (const trecho of ["imutável", "LGPD", "robots.txt", "--simular", "--enviar", "lacuna"]) {
      expect(readme.toLowerCase(), trecho).toContain(trecho.toLowerCase());
    }
  });

  it("o checklist da clínica não atribui à clínica resposta sem fonte no repositório", () => {
    const checklist = readFileSync(join(raiz, "docs/conteudo/CHECKLIST-CLINICA.md"), "utf8");
    expect(checklist).not.toMatch(/não atende aos sábados/iu);
    expect(checklist).not.toMatch(/ficha do Perfil da Empresa registra/iu);
  });
});
