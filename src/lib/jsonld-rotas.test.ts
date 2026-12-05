import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { APROVACOES } from "./conteudo/aprovacoes";
import { ARTIGOS, dadosDoArtigo, dadosDoIndice } from "./conteudo/artigos";
import {
  DADOS_ESTRUTURADOS,
  ID_SITE,
  dadosDaUrgencia,
  dadosDoComoChegar,
  dadosDoHubDeTratamentos,
  dadosDoSobre,
  dadosDoTratamento,
  idPessoa,
  noMinimoDoSite,
  organizacaoContratante,
} from "./dadosEstruturados";
import { CLINICA, PERFIL_GOOGLE, RESPONSAVEL_TECNICA, SITE_URL, TRATAMENTOS } from "./jp";
import { idsSoltos } from "./monitor-producao/pagina";

/**
 * Regressão do JSON-LD de TODAS as rotas que o sitemap publica: home, hubs,
 * tratamentos, artigos e institucionais.
 *
 * - nunca `aggregateRating`, `review` ou `ratingValue` (a nota da ficha do
 *   Google é só texto visível; ver dadosEstruturados.ts);
 * - nenhum `@id` referenciado sem definição na própria página (#site);
 * - datas dos artigos iguais às da aprovação clínica registrada, e a
 *   modificação nunca antes da publicação.
 */
const home = JSON.parse(DADOS_ESTRUTURADOS) as unknown[];

/** Todos os documentos JSON-LD por rota, exatamente como cada rota os publica. */
const POR_ROTA: [string, unknown[]][] = [
  ["/", home],
  ["/tratamentos", [dadosDoHubDeTratamentos()]],
  ["/sobre", [dadosDoSobre()]],
  ["/como-chegar", [dadosDoComoChegar()]],
  ["/urgencia-odontologica", [dadosDaUrgencia()]],
  ...TRATAMENTOS.map((t): [string, unknown[]] => [
    `/tratamentos/${t.slug}`,
    [dadosDoTratamento(t)],
  ]),
  ["/conteudo", [dadosDoIndice()]],
  ...ARTIGOS.map((a): [string, unknown[]] => [`/conteudo/${a.slug}`, [dadosDoArtigo(a)]]),
];

describe("JSON-LD de todas as rotas", () => {
  it("cobre home, hubs, institucionais, todo tratamento e todo artigo", () => {
    expect(POR_ROTA.length).toBe(5 + TRATAMENTOS.length + 1 + ARTIGOS.length);
  });

  it("nenhuma rota publica aggregateRating, review, reviewRating ou ratingValue", () => {
    for (const [rota, docs] of POR_ROTA) {
      const json = JSON.stringify(docs);
      expect(json, rota).not.toMatch(
        /aggregateRating|"review"|"reviewRating"|ratingValue|reviewCount/u,
      );
    }
  });

  it("nenhum arquivo-fonte de rota ou de dados estruturados escreve avaliação em JSON-LD", () => {
    // As rotas (onde o JSON-LD é montado) e os módulos que o constroem.
    const raizes = ["src/routes"];
    const arquivos: string[] = [
      "src/lib/dadosEstruturados.ts",
      "src/lib/conteudo/artigos.ts",
      "src/components/site/tratamento/organico-dados.ts",
    ].map((f) => join(process.cwd(), f));
    const varrer = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const caminho = join(dir, e.name);
        if (e.isDirectory()) varrer(caminho);
        else if (/\.(ts|tsx)$/u.test(e.name) && !/\.test\.tsx?$/u.test(e.name))
          arquivos.push(caminho);
      }
    };
    for (const r of raizes) varrer(join(process.cwd(), r));
    expect(arquivos.length).toBeGreaterThan(20);
    const semComentarios = (t: string) =>
      t.replace(/\/\*[\s\S]*?\*\//gu, "").replace(/(^|[^:])\/\/.*$/gmu, "$1");
    const suspeitos = arquivos.filter((f) =>
      /aggregateRating|ratingValue|reviewCount|bestRating|["']@type["']\s*:\s*["']Review["']/u.test(
        semComentarios(readFileSync(f, "utf8")),
      ),
    );
    expect(suspeitos).toEqual([]);
  });

  it("todo @id referenciado numa página é definido nela", () => {
    for (const [rota, docs] of POR_ROTA) {
      const soltos = idsSoltos(docs);
      expect(soltos, rota).toEqual([]);
    }
  });

  it("toda página que referencia #site também o define (nó mínimo)", () => {
    for (const [rota, docs] of POR_ROTA) {
      const json = JSON.stringify(docs);
      if (!json.includes(ID_SITE)) continue;
      expect(idsSoltos(docs).includes(ID_SITE), rota).toBe(false);
    }
  });

  it("todo artigo define o revisor (Person) com o @id e o registro da home", () => {
    const rt = home.find(
      (n) => (n as { "@id"?: string })["@id"] === idPessoa(RESPONSAVEL_TECNICA.nome),
    ) as { identifier: unknown; jobTitle: unknown };
    for (const a of ARTIGOS) {
      const j = dadosDoArtigo(a) as { reviewedBy: Record<string, unknown> };
      expect(j.reviewedBy["@type"], a.slug).toBe("Person");
      expect(j.reviewedBy["@id"], a.slug).toBe(idPessoa(a.revisor));
      expect(j.reviewedBy["name"], a.slug).toBe(a.revisor);
      expect(j.reviewedBy["identifier"], a.slug).toBeDefined();
      if (a.revisor === RESPONSAVEL_TECNICA.nome) {
        expect(j.reviewedBy["identifier"]).toEqual(rt.identifier);
        expect(j.reviewedBy["jobTitle"]).toEqual(rt.jobTitle);
      }
    }
  });

  it("o nó mínimo do WebSite tem o mesmo @id do nó completo da home", () => {
    const completo = home.find((n) => (n as { "@id"?: string })["@id"] === ID_SITE) as Record<
      string,
      unknown
    >;
    const minimo = noMinimoDoSite() as Record<string, unknown>;
    expect(minimo["@id"]).toBe(`${SITE_URL}/#site`);
    for (const [k, v] of Object.entries(minimo)) expect(completo[k], k).toEqual(v);
  });

  it("datas dos artigos: bate com a aprovação registrada e dateModified >= datePublished", () => {
    expect(ARTIGOS.length).toBeGreaterThan(0);
    for (const a of ARTIGOS) {
      const j = dadosDoArtigo(a) as {
        datePublished: string;
        dateModified: string;
        lastReviewed: string;
      };
      expect(j.dateModified >= j.datePublished, a.slug).toBe(true);
      expect(j.lastReviewed, a.slug).toBe(j.dateModified);
      const aprovacao = APROVACOES.find(
        (ap) =>
          ap.slug === a.slug &&
          ap.aprovadoEm === j.dateModified &&
          ap.publicadoEm === j.datePublished,
      );
      expect(aprovacao, `${a.slug}: data sem aprovação registrada`).toBeDefined();
      // nunca no futuro
      expect(j.dateModified <= new Date().toISOString().slice(0, 10), a.slug).toBe(true);
    }
  });
});

describe("hiringOrganization de /carreiras/<vaga>", () => {
  const org = organizacaoContratante() as Record<string, unknown>;

  it("sameAs são os perfis oficiais, e não o próprio site", () => {
    expect(org["sameAs"]).toEqual([CLINICA.instagram, CLINICA.facebook, PERFIL_GOOGLE.ficha]);
    expect(org["sameAs"]).not.toContain(SITE_URL);
    expect(org["url"]).toBe(SITE_URL);
  });

  it("sem avaliação, nota nem review", () => {
    expect(JSON.stringify(org)).not.toMatch(/aggregateRating|review|ratingValue/u);
  });

  it("a rota usa o construtor (e não volta a escrever sameAs: SITE_URL)", () => {
    const fonte = readFileSync(join(process.cwd(), "src/routes/carreiras/$slug.tsx"), "utf8");
    expect(fonte).toContain("organizacaoContratante()");
    expect(fonte).not.toMatch(/sameAs:\s*SITE_URL/u);
    expect(fonte).not.toMatch(/aggregateRating|ratingValue|"review"/u);
  });
});
