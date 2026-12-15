import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { RESUMOS } from "@/components/site/tratamento/resumos";
import { RELACIONADOS } from "@/components/site/tratamento/midia";

import { ARTIGOS } from "./conteudo/artigos";
import { DESTINOS_PUBLICADOS as DESTINOS_COMPLEMENTARES_PUBLICADOS } from "./conteudo/destinos-publicados";
import { gerarSitemaps, LANDINGS_DE_ANUNCIO } from "./descoberta-publica";
import { bibliotecaPublicada } from "./biblioteca-descoberta";
import { artigosDoTratamento } from "./conteudo/relacionados";
import { impressaoDigital } from "./conteudo/versao";
import { GUIAS_DE_TRATAMENTOS_PUBLICADOS } from "./conteudo/indice-de-guias-de-tratamentos";
import { GUIAS_CLINICOS_PUBLICADOS } from "./conteudo/indice-de-guias-clinicos";
import { metaDeIndexacao, paginaIndexavel } from "./conteudo/indexacao";
import {
  ATENDIMENTO,
  AVALIACOES,
  CLINICA,
  COMO_CHEGAR,
  CONVENIOS_SITE,
  CUIDADOS_COMPLEMENTARES,
  DEPOIMENTOS,
  DESAMBIGUACAO,
  EQUIPE,
  FAQ_SITE,
  FUNDADORA,
  GESTOR,
  HISTORIA,
  HISTORIA_EM_FRASES,
  MISSAO,
  PAGAMENTO,
  PERFIL_GOOGLE,
  RESPONSAVEL_TECNICA,
  SITE_URL,
  TRATAMENTOS,
  URGENCIA,
} from "./jp";
import { URGENCIA_TEXTO } from "./conteudo/urgencia";
import {
  ATUALIZACAO_VISUAL_DOS_GUIAS,
  ATUALIZACOES_DO_OLYMPUS,
  DATAS_DO_SITEMAP,
} from "./sitemap-datas";

/**
 * O sitemap é estático (public/sitemap.xml). Este teste é o que o mantém
 * honesto: tudo o que está nele precisa existir, ser público e canônico, e
 * todo tratamento com página precisa estar nele.
 */
const xml = readFileSync(join(process.cwd(), "public/sitemap.xml"), "utf8");
const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/gu)].map((m) => m[1] ?? "");
const caminhos = locs.map((l) => l.slice(SITE_URL.length) || "/");

/** Rotas com página própria indexável fora de /tratamentos/$slug. */
const FIXAS = [
  "/",
  "/tratamentos",
  "/sobre",
  "/urgencia-odontologica",
  "/como-chegar",
  "/convenios",
  "/duvidas",
  "/politica-de-privacidade",
  "/carreiras",
];

/** `<url>` por loc, para ler o lastmod de cada uma. */
const lastmodDe = (loc: string): string | undefined => {
  const bloco = xml.split("<url>").find((b) => b.includes(`<loc>${loc}</loc>`));
  return bloco?.match(/<lastmod>([^<]+)<\/lastmod>/u)?.[1];
};

describe("public/sitemap.xml", () => {
  it("os dois arquivos servidos refletem o catálogo publicado, linha por linha", () => {
    const texto = readFileSync(join(process.cwd(), "public/sitemap.txt"), "utf8");
    const gerados = gerarSitemaps();
    expect(xml.replaceAll("\r\n", "\n")).toBe(gerados.xml);
    expect(texto.replaceAll("\r\n", "\n")).toBe(gerados.texto);
    expect(texto.trimEnd().split(/\r?\n/u)).toEqual(locs);
  });

  it("retirar todos os artigos publicados remove também o índice editorial dos sitemaps", () => {
    const semArtigos = gerarSitemaps([], []);
    expect(semArtigos.xml).not.toContain(`${SITE_URL}/conteudo`);
    expect(semArtigos.texto).not.toContain(`${SITE_URL}/conteudo`);
  });

  it("um guia indexável atualiza o índice mesmo sem artigos anteriores", () => {
    const guia = {
      caminho: "/conteudo/comparar-alinhadores-e-aparelhos",
      titulo: "Guia de exemplo",
      revisadoEm: "2099-01-01",
    };
    const { xml, texto } = gerarSitemaps([], [guia]);
    expect(texto.split("\n")).toContain(SITE_URL + guia.caminho);
    expect(xml).toContain(`<loc>${SITE_URL}/conteudo</loc><lastmod>${guia.revisadoEm}</lastmod>`);
    expect(xml).toContain(
      `<loc>${SITE_URL}${guia.caminho}</loc><lastmod>${guia.revisadoEm}</lastmod>`,
    );
  });

  it("a revisão de um guia noindex não cria um índice nem altera datas dos tratamentos", () => {
    const guia = {
      ...GUIAS_DE_TRATAMENTOS_PUBLICADOS.find((g) => !paginaIndexavel(g.caminho))!,
      revisadoEm: "2099-01-01",
    };
    expect(gerarSitemaps([], [guia])).toEqual(gerarSitemaps([], []));
    expect(gerarSitemaps(ARTIGOS, [guia])).toEqual(gerarSitemaps(ARTIGOS, []));
  });

  it("só usa o domínio canônico, sem repetir URL", () => {
    for (const l of locs) expect(l.startsWith(SITE_URL)).toBe(true);
    expect(new Set(locs).size).toBe(locs.length);
  });

  it("recusa rascunho, área interna e anúncio mesmo se cadastrados como complemento por engano", () => {
    for (const caminho of [
      "/docs/content-review/item",
      "/rh",
      "/crc/clientes",
      "/api/contato",
      "/trabalhe-conosco",
      "/ortodontia",
    ]) {
      const destino = {
        caminho,
        titulo: "Exemplo",
        revisadoEm: "2026-12-12",
        resumo: "Teste de escopo",
      };
      expect(() => gerarSitemaps([], [destino])).toThrow("fora do catálogo público");
    }
  });

  it("tem exatamente a home, as páginas fixas e cada tratamento", () => {
    const esperado = [
      ...FIXAS,
      ...DESTINOS_COMPLEMENTARES_PUBLICADOS.map((d) => d.caminho),
      ...TRATAMENTOS.map((t) => `/tratamentos/${t.slug}`),
      ...(ARTIGOS.length > 0 ||
      DESTINOS_COMPLEMENTARES_PUBLICADOS.some((d) => d.caminho.startsWith("/conteudo/"))
        ? ["/conteudo"]
        : []),
      ...ARTIGOS.map((a) => `/conteudo/${a.slug}`),
    ]
      .filter(paginaIndexavel)
      .sort();
    expect([...caminhos].sort()).toEqual(esperado);
  });

  it("de /conteudo só entram os artigos originais e o comparativo de alinhadores", () => {
    const artigos = caminhos.filter((c) => c.startsWith("/conteudo/"));
    expect(artigos).toHaveLength(20);
    for (const a of ARTIGOS) expect(artigos).toContain(`/conteudo/${a.slug}`);
    const fora = DESTINOS_COMPLEMENTARES_PUBLICADOS.map((d) => d.caminho).filter(
      (c) => !paginaIndexavel(c),
    );
    expect(fora.length).toBeGreaterThan(0);
    for (const c of fora) {
      expect(metaDeIndexacao(c)).toEqual([{ name: "robots", content: "noindex, follow" }]);
    }
  });

  it("não lista rota interna, noindex ou landing com canonical para outra URL", () => {
    const fora = /^\/(crc|rh|api|trabalhe-conosco|crc-vitrine|crc-institucional)\b/u;
    for (const c of caminhos) expect(c).not.toMatch(fora);
    const rotas = readdirSync(join(process.cwd(), "src/routes"))
      .filter((f) => f.endsWith(".tsx") && !f.startsWith("__") && f !== "index.tsx")
      .map((f) => `/${f.replace(/\.tsx$/u, "")}`);
    for (const r of rotas) {
      if (FIXAS.includes(r) || DESTINOS_COMPLEMENTARES_PUBLICADOS.some((d) => d.caminho === r))
        continue;
      expect(caminhos, `${r} é landing/interna e não deveria estar no sitemap`).not.toContain(r);
    }
  });
});

describe("lastmod do sitemap (SEOL-07, SEO-09)", () => {
  it("inclui a data editorial das páginas alteradas no Olympus, inclusive complementares", () => {
    for (const [caminho, data] of Object.entries(ATUALIZACOES_DO_OLYMPUS)) {
      if (!paginaIndexavel(caminho)) continue;
      const publicada = lastmodDe(SITE_URL + caminho);
      expect(publicada && publicada >= data, caminho).toBe(true);
    }
  });

  it("o lastmod considera a revisão clínica e as mudanças editoriais do artigo", () => {
    for (const a of ARTIGOS) {
      const caminho = `/conteudo/${a.slug}`;
      const datas = [
        a.revisadoEm,
        bibliotecaPublicada[caminho]?.revisadoEm ?? "",
        ATUALIZACOES_DO_OLYMPUS[caminho] ?? "",
      ];
      expect(lastmodDe(SITE_URL + caminho)).toBe(datas.sort().at(-1));
    }
  });

  it("/conteudo considera as revisões de artigos, guias e material publicado no índice", () => {
    const maior = [
      ...ARTIGOS.filter((a) => paginaIndexavel(`/conteudo/${a.slug}`)).map((a) => a.revisadoEm),
      ...DESTINOS_COMPLEMENTARES_PUBLICADOS.filter(
        (d) => d.caminho.startsWith("/conteudo/") && paginaIndexavel(d.caminho),
      ).map((d) => d.revisadoEm),
      bibliotecaPublicada["/conteudo"]?.revisadoEm ?? "",
      ATUALIZACOES_DO_OLYMPUS["/conteudo"] ?? "",
      ...Object.entries(ATUALIZACAO_VISUAL_DOS_GUIAS)
        .filter(([caminho]) => caminho.startsWith("/conteudo/") && paginaIndexavel(caminho))
        .map(([, data]) => data),
    ]
      .sort()
      .at(-1);
    expect(lastmodDe(`${SITE_URL}/conteudo`)).toBe(maior);
  });

  it("registra a data de uma mídia nova sem alterar a data da revisão clínica", () => {
    for (const [caminho, data] of Object.entries(ATUALIZACAO_VISUAL_DOS_GUIAS)) {
      if (!paginaIndexavel(caminho)) continue; // fora do sitemap, sem lastmod
      expect(lastmodDe(SITE_URL + caminho)).toBe(
        [
          data,
          bibliotecaPublicada[caminho]?.revisadoEm ?? "",
          ATUALIZACOES_DO_OLYMPUS[caminho] ?? "",
        ]
          .sort()
          .at(-1),
      );
    }
  });

  it("só /carreiras fica sem lastmod (vagas dinâmicas, ver sitemap-datas.ts)", () => {
    const semLastmod = locs
      .filter((l) => lastmodDe(l) === undefined)
      .map((l) => l.slice(SITE_URL.length));
    expect(semLastmod).toEqual(["/carreiras"]);
  });

  it("a data é ISO válida e não está no futuro", () => {
    for (const l of locs) {
      const d = lastmodDe(l);
      if (d === undefined) continue;
      expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/u);
      expect(new Date(`${d}T00:00:00Z`).getTime()).toBeLessThanOrEqual(Date.now() + 864e5);
    }
  });
});

/**
 * A TRAVA DO LASTMOD. Cada página fixa declara de onde vem o que ela mostra:
 * os dados de jp.ts e os arquivos com texto fixo. Cabeçalho e rodapé ficam de
 * fora (são moldura, não conteúdo da página). Do código sai só o que muda a
 * leitura: imports, comentários e classes CSS não entram, então trocar uma
 * cor não "atualiza" a página para o Google.
 */
const textoDaFonte = (caminho: string): string =>
  readFileSync(join(process.cwd(), caminho), "utf8")
    .replace(/\/\*[\s\S]*?\*\//gu, "")
    .replace(/(^|\s)\/\/.*$/gmu, "$1")
    .replace(/^import[\s\S]*?;$/gmu, "")
    .replace(/className=(?:"[^"]*"|\{`[^`]*`\})/gu, "")
    .replace(/\s+/gu, " ")
    .trim();

const assinar = (dados: unknown, arquivos: readonly string[]): string =>
  impressaoDigital(JSON.stringify([dados, arquivos.map(textoDaFonte)]));

/** As páginas estáticas vêm do HTML publicado. Só o texto do conteúdo principal conta. */
function assinarPaginaEstatica(slug: string): string {
  const html = readFileSync(join(process.cwd(), "olympus/dist", slug, "index.html"), "utf8");
  const corpo = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/u)?.[1];
  if (!corpo) throw new Error("Conteúdo principal ausente em /" + slug);
  return impressaoDigital(
    corpo
      .replace(/<[^>]+>/gu, " ")
      .replace(/\s+/gu, " ")
      .trim(),
  );
}

const SECOES_DA_HOME = [
  "src/routes/index.tsx",
  "src/components/site/home/TopoHome.tsx",
  "src/components/site/home/clinica.tsx",
  "src/components/site/home/estrutura.tsx",
  "src/components/site/home/contato.tsx",
  "src/components/site/home/ComoFunciona.tsx",
  "src/components/site/SpecialtiesSection.tsx",
  "src/components/site/ConveniosSection.tsx",
  "src/components/site/TeamSection.tsx",
  "src/components/site/HistorySection.tsx",
  "src/components/site/ReviewsSection.tsx",
  "src/components/site/AtendimentoSection.tsx",
  "src/components/site/FaqSection.tsx",
  "src/components/site/tratamento/resumos.ts",
];
const CORPO_DO_TRATAMENTO = [
  "src/components/site/PaginaDeTratamento.tsx",
  "src/components/site/tratamento/Topo.tsx",
  "src/components/site/tratamento/Secoes.tsx",
  "src/components/site/tratamento/Organico.tsx",
  "src/components/site/tratamento/partes-organicas.tsx",
];
/** As duas páginas orgânicas que usam o corpo das landings (rota $slug). */
const CORPO_LP: Record<string, readonly string[]> = {
  "clareamento-dental": ["src/components/site/PaginaClareamentoAds.tsx"],
  "implantes-dentarios": ["src/components/site/PaginaImplanteAds.tsx"],
};

const FONTES: Record<string, () => string> = {
  "/": () =>
    assinar(
      [
        CLINICA,
        AVALIACOES,
        HISTORIA,
        MISSAO,
        GESTOR,
        FUNDADORA,
        DEPOIMENTOS,
        RESPONSAVEL_TECNICA,
        EQUIPE,
        TRATAMENTOS,
        CONVENIOS_SITE,
        PAGAMENTO,
        ATENDIMENTO,
        CUIDADOS_COMPLEMENTARES,
        FAQ_SITE,
        PERFIL_GOOGLE,
      ],
      SECOES_DA_HOME,
    ),
  "/tratamentos": () =>
    assinar(
      [CLINICA, TRATAMENTOS.map((t) => [t.slug, t.titulo, t.desc]), CUIDADOS_COMPLEMENTARES],
      ["src/routes/tratamentos/index.tsx", "src/components/site/tratamento/resumos.ts"],
    ),
  ...Object.fromEntries(
    TRATAMENTOS.map((t) => [
      `/tratamentos/${t.slug}`,
      () =>
        assinar(
          [
            CLINICA,
            t,
            RELACIONADOS[t.slug],
            RESUMOS[t.slug],
            DEPOIMENTOS,
            artigosDoTratamento(t.slug).map((a) => [a.slug, a.pergunta]),
          ],
          [
            ...CORPO_DO_TRATAMENTO,
            ...(CORPO_LP[t.slug] ?? []),
            ...(CORPO_LP[t.slug]
              ? ["src/components/site/lp/Topo.tsx", "src/components/site/lp/Secoes.tsx"]
              : []),
          ],
        ),
    ]),
  ),
  "/como-chegar": () =>
    assinar(
      [CLINICA, COMO_CHEGAR],
      [
        "src/routes/como-chegar.tsx",
        "src/components/site/comoChegar/ComoChegar.tsx",
        "src/components/site/comoChegar/dados.ts",
      ],
    ),
  "/politica-de-privacidade": () => assinar([CLINICA], ["src/routes/politica-de-privacidade.tsx"]),
  "/convenios": () => assinarPaginaEstatica("convenios"),
  "/duvidas": () => assinarPaginaEstatica("duvidas"),
  "/sobre": () =>
    assinar(
      [CLINICA, DESAMBIGUACAO, HISTORIA_EM_FRASES, MISSAO, RESPONSAVEL_TECNICA, EQUIPE],
      ["src/routes/sobre.tsx"],
    ),
  // Só os artigos que a página mostra (SLUGS_RELACIONADOS, no corpo da rota): publicar
  // um artigo que ela não cita não muda a página e não pode mudar o lastmod dela.
  "/urgencia-odontologica": () => {
    const rota = "src/routes/urgencia-odontologica.tsx";
    const fonte = textoDaFonte(rota);
    return assinar(
      [
        CLINICA,
        URGENCIA,
        URGENCIA_TEXTO,
        RESPONSAVEL_TECNICA,
        ARTIGOS.filter((a) => fonte.includes(`"${a.slug}"`)).map((a) => [a.slug, a.pergunta]),
      ],
      [rota],
    );
  },
};

describe("lastmod das páginas fixas: trava por assinatura (sitemap-datas.ts)", () => {
  it("toda URL do sitemap fora dos artigos e de /carreiras tem data e fonte registradas", () => {
    const complementares = new Set(DESTINOS_COMPLEMENTARES_PUBLICADOS.map((d) => d.caminho));
    const fixas = caminhos.filter(
      (c) => c !== "/carreiras" && !c.startsWith("/conteudo") && !complementares.has(c),
    );
    expect(Object.keys(DATAS_DO_SITEMAP).sort()).toEqual([...fixas].sort());
    expect(Object.keys(FONTES).sort()).toEqual([...fixas].sort());
  });

  it("o lastmod do XML considera a página fixa e o material publicado nela", () => {
    for (const [c, { lastmod }] of Object.entries(DATAS_DO_SITEMAP)) {
      const revisoesDosGuias = GUIAS_DE_TRATAMENTOS_PUBLICADOS.filter(
        (guia) => paginaIndexavel(guia.caminho) && `/tratamentos/${guia.tratamento}` === c,
      ).map((guia) => guia.revisadoEm);
      const revisoesClinicas = GUIAS_CLINICOS_PUBLICADOS.filter(
        ({ caminho, tema }) => paginaIndexavel(caminho) && tema.caminho === c,
      ).map(({ revisadoEm }) => revisadoEm);
      expect(lastmodDe(SITE_URL + c), c).toBe(
        [
          lastmod,
          bibliotecaPublicada[c]?.revisadoEm ?? "",
          ATUALIZACOES_DO_OLYMPUS[c] ?? "",
          ...revisoesDosGuias,
          ...revisoesClinicas,
        ]
          .sort()
          .at(-1),
      );
    }
  });

  it("conteúdo mudou ⇒ data e assinatura mudam juntas", () => {
    const novas = Object.entries(FONTES)
      .map(([c, f]) => [c, f()] as const)
      .filter(([c, a]) => DATAS_DO_SITEMAP[c]?.assinatura !== a);
    expect(
      novas,
      "O conteúdo destas páginas mudou. Atualize lastmod e assinatura em sitemap-datas.ts " +
        "e execute npm run descoberta:gerar. Assinatura nova:\n" +
        novas.map(([c, a]) => `  "${c}": assinatura "${a}"`).join("\n"),
    ).toEqual([]);
  });
});

describe("canonical das landings pagas (SEO-08)", () => {
  it("cada landing aponta o canonical para o tratamento orgânico, que está no sitemap", () => {
    for (const rota of LANDINGS_DE_ANUNCIO) {
      const fonte = readFileSync(join(process.cwd(), `src/routes/${rota}.tsx`), "utf8");
      const slug = /const SLUG = "([a-z-]+)"/u.exec(fonte)?.[1];
      expect(slug, rota).toBeDefined();
      // Algumas landings escrevem o canonical por extenso, outras com ${SLUG}.
      const bruto = /const CANONICO = `([^`]+)`/u.exec(fonte)?.[1] ?? "";
      expect(bruto.replace("${SITE_URL}", SITE_URL).replace("${SLUG}", slug ?? ""), rota).toBe(
        `${SITE_URL}/tratamentos/${slug ?? ""}`,
      );
      expect(fonte, rota).toContain('links: [{ rel: "canonical", href: CANONICO }]');
      expect(locs, rota).toContain(`${SITE_URL}/tratamentos/${slug ?? ""}`);
      expect(locs, rota).not.toContain(`${SITE_URL}/${rota}`);
    }
  });
});

describe("escopo do sitemap (SEO-02, OPS-01)", () => {
  it("só URLs absolutas https no domínio canônico, sem host de preview", () => {
    expect(locs.length).toBeGreaterThan(0);
    for (const l of locs) {
      const u = new URL(l);
      expect(u.protocol, l).toBe("https:");
      expect(u.origin, l).toBe(SITE_URL);
      expect(u.hostname, l).not.toMatch(/(^|\.)vercel\.app$/u);
      expect(u.search + u.hash, l).toBe("");
    }
  });

  it("nada de área privada, API, CRC, RH, candidatura nem landing de anúncio", () => {
    const privado = /^\/(rh|crc[\w-]*|api|admin|login|trabalhe-conosco)(\/|$)/u;
    // As landings de anúncio têm canonical para o tratamento orgânico (teste
    // acima) e por isso não entram: só o canônico entra no sitemap.
    const anuncio = ["/implante-dentario", "/clareamento-dental"];
    for (const c of caminhos) {
      expect(c, c).not.toMatch(privado);
      expect(anuncio, c).not.toContain(c);
    }
  });
});
