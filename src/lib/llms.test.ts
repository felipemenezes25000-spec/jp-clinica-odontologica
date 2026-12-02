import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { gerarLlmsTxt } from "./llms";
import { AVALIACOES, CLINICA, EQUIPE, RESPONSAVEL_TECNICA, SITE_URL, TRATAMENTOS } from "./jp";

const txt = gerarLlmsTxt();

describe("/llms.txt", () => {
  it("traz NAP e horário exatamente como jp.ts", () => {
    for (const v of [CLINICA.endereco, CLINICA.telefone, CLINICA.whatsapp, CLINICA.horario]) {
      expect(txt).toContain(v);
    }
  });

  it("lista cada tratamento com a URL canônica", () => {
    for (const t of TRATAMENTOS) expect(txt).toContain(`${SITE_URL}/tratamentos/${t.slug}`);
  });

  it("lista a equipe atual e a responsável técnica", () => {
    expect(txt).toContain(RESPONSAVEL_TECNICA.registro);
    for (const p of EQUIPE) expect(txt).toContain(p.nome);
  });

  it("não publica preço nem nota de avaliação", () => {
    expect(txt).not.toMatch(/R\$\s?\d/u);
    expect(txt).not.toContain(String(AVALIACOES.total));
  });
});

describe("robots.txt", () => {
  const robots = readFileSync(join(process.cwd(), "public/robots.txt"), "utf8");

  it("bloqueia áreas internas para todos", () => {
    const blocos = robots.split(/\n\s*\n/u).filter((b) => /User-agent:/iu.test(b));
    for (const b of blocos) {
      if (/User-agent:\s*(Twitterbot|facebookexternalhit)/iu.test(b)) continue;
      expect(b, b).toMatch(/Disallow: \/rh/u);
      expect(b, b).toMatch(/Disallow: \/api\//u);
    }
  });

  it("buscadores de IA têm regra explícita", () => {
    for (const bot of ["OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Claude-SearchBot"]) {
      expect(robots).toContain(`User-agent: ${bot}`);
    }
  });

  it("aponta o sitemap canônico", () => {
    expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
  });
});
