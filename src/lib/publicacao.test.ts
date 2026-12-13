import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { ARTIGOS, artigoPorSlug, artigosPublicaveis } from "./conteudo/artigos";
import { dadosDoTratamento } from "./dadosEstruturados";
import { jsonLdSeguro } from "./jsonLd";
import { gerarSitemaps } from "./descoberta-publica";
import { SITE_URL, TRATAMENTOS } from "./jp";
import { gerarLlmsFullTxt, gerarLlmsTxt } from "./llms";

/**
 * E-02 / SEOL-07: um rascunho SEM aprovação da versão atual não pode aparecer
 * em rota, llms.txt, llms-full.txt nem JSON-LD. O contrato é `artigosPublicaveis`;
 * aqui um rascunho fictício prova que ele fica de fora de cada superfície que
 * recebe a lista de publicados.
 */
const SLUG_FALSO = "rascunho-nao-aprovado-teste";
// Os rascunhos só podem ser lidos por conteudo/ (artigos.test.ts vigia isso):
// o fictício nasce de um artigo publicado, com slug novo e sem aprovação.
type Rascunho = Parameters<typeof artigosPublicaveis>[0][number];
const falso: Rascunho = {
  ...(ARTIGOS[0] as Rascunho),
  slug: SLUG_FALSO,
  pergunta: "Pergunta do rascunho que não foi aprovado?",
  respostaDireta: "Resposta do rascunho sem aprovação, que não pode ir ao ar.",
};

describe("rascunho não aprovado", () => {
  const publicados = artigosPublicaveis([...ARTIGOS, falso]);

  it("não vira artigo publicável, e os já aprovados continuam", () => {
    expect(publicados.some((a) => a.slug === SLUG_FALSO)).toBe(false);
    expect(publicados.map((a) => a.slug)).toEqual(ARTIGOS.map((a) => a.slug));
  });

  it("não tem rota: artigoPorSlug (o loader de /conteudo/$slug) não o encontra", () => {
    expect(artigoPorSlug(SLUG_FALSO)).toBeUndefined();
  });

  it("não aparece no llms.txt nem no llms-full.txt gerados a partir dos publicados", () => {
    for (const txt of [gerarLlmsTxt(publicados), gerarLlmsFullTxt(publicados)]) {
      expect(txt).not.toContain(SLUG_FALSO);
      expect(txt).not.toContain(falso.pergunta);
      expect(txt).not.toContain(falso.respostaDireta);
    }
  });

  it("não aparece no JSON-LD de tratamento nem nos dois formatos de sitemap", () => {
    for (const t of TRATAMENTOS) {
      expect(jsonLdSeguro(dadosDoTratamento(t))).not.toContain(SLUG_FALSO);
    }
    for (const [extensao, gerado] of Object.entries(gerarSitemaps(publicados))) {
      const arquivo = extensao === "xml" ? "sitemap.xml" : "sitemap.txt";
      const publicado = readFileSync(join(process.cwd(), "public", arquivo), "utf8");
      expect(publicado.replaceAll("\r\n", "\n")).toBe(gerado);
      expect(gerado).not.toContain(`${SITE_URL}/conteudo/${SLUG_FALSO}`);
    }
  });
});
