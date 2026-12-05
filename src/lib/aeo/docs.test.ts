import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { tabelaCobertura, type PerguntaAeo } from "./cobertura";
import { FLAGS_AEO, LIMITE_RIGIDO } from "./plano";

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
