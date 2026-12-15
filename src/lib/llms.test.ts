import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { ARTIGOS } from "./conteudo/artigos";
import { paginaIndexavel } from "./conteudo/indexacao";
import {
  AVALIACOES,
  CLINICA,
  CONVENIOS_SITE,
  EQUIPE,
  RESPONSAVEL_TECNICA,
  SITE_URL,
  TRATAMENTOS,
} from "./jp";
import { gerarLlmsFullTxt, gerarLlmsTxt } from "./llms";
import { bibliotecaPublicada } from "./biblioteca-descoberta";
import { paginasCanonicas } from "./descoberta-publica";
import { metaDoHtml } from "./monitor-producao/pagina";

const txt = gerarLlmsTxt();
const completo = gerarLlmsFullTxt();

describe("/llms.txt", () => {
  it("não lista formas de pagamento, só a frase da recepção (item 2.4)", () => {
    const txt = gerarLlmsTxt();
    expect(txt).not.toMatch(/Cartão de crédito|Boleto|Parcelamento|24x|6x/u);
    expect(txt).toContain("Informações sobre pagamento na recepção.");
  });

  it("traz NAP e horário exatamente como jp.ts", () => {
    for (const v of [CLINICA.endereco, CLINICA.telefone, CLINICA.whatsapp, CLINICA.horario]) {
      expect(txt).toContain(v);
    }
  });

  it("inclui a apresentação de cada tratamento publicada na página, inclusive a oferta da ortodontia", () => {
    for (const tratamento of TRATAMENTOS) {
      expect(txt.includes(tratamento.manifesto), tratamento.slug).toBe(true);
      expect(completo.includes(tratamento.manifesto), tratamento.slug).toBe(true);
    }
  });

  it("lista a equipe atual e a responsável técnica", () => {
    expect(txt).toContain(RESPONSAVEL_TECNICA.registro);
    for (const p of EQUIPE) expect(txt).toContain(p.nome);
  });

  it("diz o que a clínica é, onde fica e como contatar, em texto factual", () => {
    expect(txt).toContain("Clínica odontológica na");
    expect(txt).toContain(CLINICA.local.bairro);
    expect(txt).toContain(CLINICA.telefone);
    expect(txt).toContain(CLINICA.whatsappHref);
    expect(txt).toContain(`${SITE_URL}/como-chegar`);
    expect(txt).toContain(`${SITE_URL}/conteudo`);
  });

  it("lista cada artigo indexável com URL e resposta direta (SEOL-06)", () => {
    expect(ARTIGOS.length).toBeGreaterThan(0);
    for (const a of ARTIGOS) {
      if (!paginaIndexavel(`/conteudo/${a.slug}`)) continue;
      expect(txt).toContain(`${SITE_URL}/conteudo/${a.slug}`);
      expect(txt).toContain(a.respostaDireta);
    }
  });

  it("liga endodontia, periodontia e DTM aos artigos que as respondem (E-04)", () => {
    for (const [area, slug] of [
      ["Endodontia", "tratamento-de-canal"],
      ["Periodontia", "gengiva-sangrando"],
      ["DTM", "dor-na-mandibula-dtm"],
    ] as const) {
      const linha = txt.split("\n").find((l) => l.startsWith(`- ${area}`));
      expect(linha, area).toContain(`${SITE_URL}/conteudo/${slug}`);
    }
  });

  it("não publica preço nem nota de avaliação", () => {
    expect(txt).not.toMatch(/R\$\s?\d/u);
    expect(txt).not.toContain(String(AVALIACOES.total));
  });
});

/** Todo link do próprio domínio no texto, sem pontuação final. */
const urlsDoTexto = (t: string) => {
  // Busca por indexOf, sem montar regex a partir do domínio (o CodeQL não
  // reconhece o escape e acusa js/incomplete-hostname-regexp).
  const achadas: string[] = [];
  for (let i = t.indexOf(SITE_URL); i !== -1; i = t.indexOf(SITE_URL, i + 1)) {
    const resto = t.slice(i);
    const fim = resto.search(/[\s)>\]]/u);
    achadas.push((fim === -1 ? resto : resto.slice(0, fim)).replace(/[.,;]+$/u, ""));
  }
  return achadas;
};

describe("paridade /llms.txt x sitemap (SEO-08)", () => {
  const xml = readFileSync(join(process.cwd(), "public/sitemap.xml"), "utf8");
  const noSitemap = [...xml.matchAll(/<loc>([^<]+)<\/loc>/gu)].map((m) => m[1] ?? "");
  /** URLs do llms.txt que não são página indexável, com o motivo. */
  const JUSTIFICADAS = new Set([
    `${SITE_URL}/sitemap.xml`, // o próprio índice
    `${SITE_URL}/sitemap.txt`, // espelho em texto do índice canônico
    `${SITE_URL}/llms-full.txt`, // arquivo para agentes, noindex
    `${SITE_URL}/politica-de-privacidade`, // está no sitemap, listada por clareza
  ]);

  it("toda URL do site citada no llms.txt está no sitemap ou é justificada", () => {
    // A home aparece como `${SITE_URL}/` e também sem barra (domínio solto).
    const normaliza = (u: string) => (u === SITE_URL ? `${SITE_URL}/` : u);
    for (const u of urlsDoTexto(txt).map(normaliza)) {
      expect(noSitemap.includes(u) || JUSTIFICADAS.has(u), u).toBe(true);
    }
  });

  it("cada destino canônico aparece como URL inteira nas duas versões para agentes", () => {
    for (const arquivo of [txt, completo]) {
      const urls = new Set(urlsDoTexto(arquivo));
      for (const u of noSitemap) expect(urls, u).toContain(u);
      for (const url of urls) expect(paginaIndexavel(new URL(url).pathname), url).toBe(true);
      expect(urls).toContain(`${SITE_URL}/sitemap.txt`);
    }
  });

  it("agrupa todos os tratamentos e liga o Invisalign à página de alinhadores", () => {
    const secao = txt.split("## Tratamentos com página própria\n")[1]?.split("\n## ")[0] ?? "";
    const tratamentos = noSitemap.filter((url) => url.startsWith(`${SITE_URL}/tratamentos/`));
    expect(urlsDoTexto(secao).sort()).toEqual(tratamentos.sort());
    expect(secao).toMatch(/Invisalign®.*\/tratamentos\/alinhadores-transparentes/u);
  });

  it("o arquivo completo tem exatamente um bloco para cada página do sitemap", () => {
    const blocos = [...completo.matchAll(/^URL: (\S+)$/gmu)].map((m) => m[1]);
    expect(blocos.sort()).toEqual([...noSitemap].sort());
  });

  it("distingue a fundação, a mudança para a Vila Bruna e a área de atendimento", () => {
    for (const arquivo of [txt, completo]) {
      expect(arquivo).toContain("2002, em Pirituba");
      expect(arquivo).toContain("janeiro de 2024 está na Vila Bruna");
      expect(arquivo).toContain("toda a cidade de São Paulo");
    }
  });

  it("omite a URL e o texto de um artigo novo ainda fora do índice", () => {
    const artigo = {
      ...ARTIGOS[0]!,
      slug: "artigo-ainda-fora-do-indice",
      respostaDireta: "Resposta exclusiva do artigo de teste.",
    };
    for (const gerar of [gerarLlmsTxt, gerarLlmsFullTxt]) {
      const arquivo = gerar([artigo]);
      expect(arquivo).not.toContain(artigo.slug);
      expect(arquivo).not.toContain(artigo.respostaDireta);
    }
  });
});

describe("/llms-full.txt", () => {
  const secoes = new Map(
    completo
      .split(/^## /mu)
      .slice(1)
      .map((bloco) => [/^URL: (\S+)$/mu.exec(bloco)?.[1], bloco] as const),
  );

  it("a seção de convênios lista as operadoras e orienta a confirmar a cobertura", () => {
    const secao = secoes.get(`${SITE_URL}/convenios`);
    for (const c of CONVENIOS_SITE) expect(secao).toContain(c.nome);
    expect(secao).toContain("cobertura");
  });

  it("traz o texto integral dos artigos indexáveis e o resumo de cada tratamento", () => {
    for (const a of ARTIGOS) {
      if (!paginaIndexavel(`/conteudo/${a.slug}`)) continue;
      const caminho = `/conteudo/${a.slug}`;
      const secao = secoes.get(SITE_URL + caminho);
      expect(secao).toContain(a.respostaDireta);
      expect(secao).toContain(a.quandoProcurarAvaliacao);
      for (const ref of a.referencias) expect(secao).toContain(ref.url);
      for (const faq of bibliotecaPublicada[caminho]?.perguntas ?? []) {
        expect(completo.includes(`### ${faq.pergunta}\n`), caminho).toBe(false);
      }
    }
    for (const t of TRATAMENTOS) expect(completo).toContain(`${SITE_URL}/tratamentos/${t.slug}`);
  });

  it("não publica preço", () => {
    expect(completo).not.toMatch(/R\$\s?\d/u);
  });

  it("reproduz os materiais complementares em suas páginas, inclusive as respostas em /duvidas", () => {
    const caminhos = new Set(paginasCanonicas().map((p) => p.caminho));
    const artigos = new Set(ARTIGOS.map((a) => `/conteudo/${a.slug}`));
    for (const [caminho, pagina] of Object.entries(bibliotecaPublicada)) {
      expect(caminhos, caminho).toContain(caminho);
      if (!paginaIndexavel(caminho) || artigos.has(caminho)) continue;
      const url = SITE_URL + (caminho === "/" ? "/duvidas" : caminho);
      const bloco = secoes.get(url) ?? "";
      for (const faq of pagina.perguntas) {
        if (caminho === "/" && /cookie/iu.test(faq.pergunta)) {
          expect(bloco).not.toContain(faq.pergunta);
          continue;
        }
        expect(bloco.includes(`### ${faq.pergunta}\n${faq.resposta}`), faq.pergunta).toBe(true);
        for (const fonte of faq.fontes) expect(bloco.includes(fonte), fonte).toBe(true);
      }
      for (const texto of pagina.textos) {
        expect(bloco.includes(texto.introducao), texto.titulo).toBe(true);
        for (const secao of texto.secoes)
          expect(bloco.includes(secao.texto), secao.titulo).toBe(true);
      }
    }
  });
});

it("mantém o tour do CRC fora da busca mesmo quando aberto diretamente", () => {
  for (const caminho of ["apresentacao/index.html", "public/crc-tour/index.html"]) {
    const html = readFileSync(join(process.cwd(), caminho), "utf8");
    expect(metaDoHtml(html, "robots"), caminho).toMatch(/\bnoindex\b/iu);
  }
});

describe("robots.txt", () => {
  const robots = readFileSync(join(process.cwd(), "public/robots.txt"), "utf8");

  it("bloqueia áreas internas para todos", () => {
    const blocos = robots.split(/\n\s*\n/u).filter((b) => /User-agent:/iu.test(b));
    for (const b of blocos) {
      expect(b, b).toMatch(/Disallow: \/rh/u);
      expect(b, b).toMatch(/Disallow: \/api\//u);
    }
  });

  const blocos = robots.split(/\n\s*\n/u).filter((b) => /User-agent:/iu.test(b));
  const blocoDe = (bot: string) =>
    blocos.find((b) => new RegExp(`^User-agent:\\s*${bot}\\s*$`, "imu").test(b));

  it("buscadores e acessos a pedido de IA têm grupo explícito, com /rh e /api/ fechados (SEOL-13)", () => {
    for (const bot of [
      "OAI-SearchBot",
      "ChatGPT-User",
      "PerplexityBot",
      "Perplexity-User",
      "Claude-SearchBot",
      "Claude-User",
      "Applebot",
      "DuckAssistBot",
      "MistralAI-User",
      "Bingbot",
      "Googlebot",
    ]) {
      const b = blocoDe(bot);
      expect(b, bot).toBeDefined();
      expect(b, bot).toMatch(/^Allow: \/$/mu);
      expect(b, bot).toMatch(/Disallow: \/rh/u);
      expect(b, bot).toMatch(/Disallow: \/api\//u);
    }
  });

  it("os de treinamento seguem com grupo explícito (decisão da clínica: liberados)", () => {
    for (const bot of ["GPTBot", "ClaudeBot", "Google-Extended", "Applebot-Extended", "CCBot"]) {
      const b = blocoDe(bot);
      expect(b, bot).toBeDefined();
      expect(b, bot).toMatch(/^Allow: \/$/mu);
    }
  });

  it("aponta o sitemap canônico", () => {
    expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
  });
});
