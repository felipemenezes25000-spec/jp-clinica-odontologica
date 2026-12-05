import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { APROVACOES } from "./aprovacoes";
import {
  ARTIGOS,
  aprovacaoVigente,
  artigosPublicaveis,
  NOME_DO_INDICE,
  dadosDoArtigo,
  dadosDoIndice,
  hojeEmSaoPaulo,
  validarArtigo,
  type Artigo,
} from "./artigos";
import { EM_REVISAO } from "./em-revisao";
import { RASCUNHOS } from "./rascunhos";
import { versaoDoTexto } from "./versao";
import { EQUIPE, GESTOR, RESPONSAVEL_TECNICA } from "@/lib/jp";

/**
 * Meio-dia de 03/12/2026 em São Paulo, como instante fixo. `new Date(2026, 11, 3)`
 * dependia do fuso da máquina: no CI (UTC) caía às 21h de 02/12 em Brasília e a
 * data de 03/12 virava "publicação no futuro".
 */
const DIA_03_12 = new Date("2026-12-03T15:00:00Z");
const DIA_04_12 = new Date("2026-12-04T15:00:00Z");
const DIA_05_12 = new Date("2026-12-05T15:00:00Z");

const exemplo = (parcial: Partial<Artigo> = {}): Artigo => ({
  slug: "exemplo",
  pergunta: "Como funciona a avaliação?",
  respostaDireta:
    "A avaliação é uma consulta em que o dentista examina a boca, conversa sobre o que incomoda e indica os próximos passos.",
  secoes: [
    { titulo: "O exame", texto: "Texto." },
    { titulo: "Depois", texto: "Texto." },
  ],
  quandoProcurarAvaliacao: "Sempre que houver dor ou sangramento.",
  limitacoes: "Não substitui consulta.",
  perguntasRelacionadas: [],
  referencias: [
    { titulo: "A", url: "https://website.cfo.org.br/", fonte: "CFO" },
    { titulo: "B", url: "https://www.gov.br/saude/", fonte: "Ministério da Saúde" },
  ],
  autor: RESPONSAVEL_TECNICA.nome,
  revisor: RESPONSAVEL_TECNICA.nome,
  publicadoEm: "2026-11-01",
  revisadoEm: "2026-11-02",
  ...parcial,
});

describe("biblioteca editorial", () => {
  it("todo artigo publicado passa na validação", () => {
    for (const a of ARTIGOS) expect(validarArtigo(a), a.slug).toEqual([]);
  });

  it("um artigo completo passa", () => {
    expect(validarArtigo(exemplo(), DIA_03_12)).toEqual([]);
  });

  it("revisor precisa ser dentista da equipe — não o gestor, não a fisioterapeuta, não um nome inventado", () => {
    const fisio = EQUIPE.find((p) => p.conselho === "CREFITO")?.nome ?? "";
    for (const revisor of [GESTOR.nome, fisio, "Dr. Inventado"]) {
      expect(validarArtigo(exemplo({ revisor })).join()).toContain("revisor");
    }
  });

  it("barra promessa de resultado e falta de fontes", () => {
    const e = validarArtigo(
      exemplo({
        respostaDireta:
          "Resultado garantido e sem dor, com tudo resolvido na hora para todo paciente da clínica, sempre.",
        referencias: [],
      }),
    );
    expect(e.join()).toMatch(/linguagem vedada/u);
    expect(e.join()).toMatch(/referências/u);
  });

  it("o JSON-LD aponta autor e revisor para pessoas do grafo", () => {
    const j = dadosDoArtigo(exemplo());
    expect(j.reviewedBy["@id"]).toMatch(/#pessoa-juliana-pelisser-barbosa$/u);
    expect(j.lastReviewed).toBe("2026-11-02");
  });
});

describe("revisora externa e rascunhos", () => {
  it("aceita dentista de fora com CRO, como autora e revisora", () => {
    const a = exemplo({
      autor: "Dra. Fulana Exemplo",
      revisor: "Dra. Fulana Exemplo",
      revisorExterno: { nome: "Dra. Fulana Exemplo", registro: "CRO-SP 123456" },
    });
    expect(validarArtigo(a, DIA_03_12)).toEqual([]);
    const j = dadosDoArtigo(a);
    expect(j.reviewedBy).toMatchObject({
      "@type": "Person",
      identifier: { propertyID: "CRO-SP", value: "123456" },
    });
  });

  it("recusa registro fora do formato e nome divergente", () => {
    const e = validarArtigo(
      exemplo({ revisor: "Dra. A", revisorExterno: { nome: "Dra. B", registro: "123" } }),
    ).join();
    expect(e).toMatch(/igual a revisor/u);
    expect(e).toMatch(/registro/u);
  });

  it("os dezenove textos aprovados pela RT (5 em 03/12, 9 em 04/12 e 5 em 05/12/2026) estão publicados com a RT como revisora e data real", () => {
    const antigos = [
      "dentadura-ou-protocolo",
      "dor-na-mandibula-dtm",
      "gengiva-sangrando",
      "siso-precisa-extrair",
      "tratamento-de-canal",
    ];
    const novos = [
      "dor-de-dente-a-noite",
      "mau-halito-gengiva",
      "ranger-os-dentes-bruxismo",
      "boca-seca-carie",
      "gestante-no-dentista",
      "carie-no-dente-de-leite",
      "quanto-custa-implante-dentario",
      "como-saber-se-um-dentista-e-bom",
      // Retido até a clínica responder; publicado depois, no mesmo dia.
      "clareamento-caseiro-ou-no-consultorio",
    ];
    // Lote de 04/12 que esperava a RT em em-revisao.ts; aprovado em 05/12/2026.
    const lote05 = [
      "implante-dentario-como-funciona-e-dor",
      "cuidados-depois-do-implante-dentario",
      "dente-sensivel-ao-gelado",
      "dente-amarelado-e-clareamento",
      "retracao-gengival-tem-tratamento",
    ];
    expect(ARTIGOS.map((a) => a.slug).sort()).toEqual([...antigos, ...novos, ...lote05].sort());
    for (const a of ARTIGOS) {
      expect(a.revisor).toBe(RESPONSAVEL_TECNICA.nome);
      expect(a.autor).toBeUndefined();
      const dia = lote05.includes(a.slug)
        ? DIA_05_12
        : novos.includes(a.slug)
          ? DIA_04_12
          : DIA_03_12;
      expect(validarArtigo(a, dia)).toEqual([]);
      if (lote05.includes(a.slug))
        expect([a.publicadoEm, a.revisadoEm]).toEqual(["2026-12-05", "2026-12-05"]);
      expect(dadosDoArtigo(a).author).toMatchObject({
        "@id": "https://www.jpclinicaodontologica.com.br/#clinica",
        name: expect.any(String),
        address: expect.objectContaining({ streetAddress: expect.any(String) }),
      });
    }
  });
});

describe("aprovação por versão — rascunho não se publica sozinho", () => {
  const base = RASCUNHOS[0];
  if (base === undefined) throw new Error("sem rascunhos");

  it("todo slug que já teve aprovação continua com a versão atual aprovada", () => {
    // Se este teste falhar, alguém mudou o texto de um artigo publicado: ele
    // sai do ar até a revisora aprovar a versão nova (registre em
    // aprovacoes.ts) — ou reverta a mudança.
    for (const slug of new Set(APROVACOES.map((a) => a.slug))) {
      const r = RASCUNHOS.find((x) => x.slug === slug);
      expect(r, `aprovação para slug inexistente: ${slug}`).toBeDefined();
      if (r !== undefined)
        expect(aprovacaoVigente(r), `${slug}: texto mudou depois da aprovação`).toBeDefined();
    }
  });

  it("texto em revisão não tem aprovação vigente e não repete slug de rascunhos.ts", () => {
    // Se falhar por aprovação: MOVA o texto de em-revisao.ts para rascunhos.ts
    // (é o que o site importa). Mover não muda a versão.
    // Pode ficar vazio (desde 04/12/2026 está): a trava vale para o próximo.
    const publicaveis = new Set(RASCUNHOS.map((r) => r.slug));
    for (const r of EM_REVISAO) {
      expect(publicaveis.has(r.slug), `${r.slug} está nos dois arquivos`).toBe(false);
      expect(aprovacaoVigente(r), `${r.slug} foi aprovado: mova para rascunhos.ts`).toBeUndefined();
    }
    expect(new Set(EM_REVISAO.map((r) => r.slug)).size).toBe(EM_REVISAO.length);
  });

  it("texto em revisão passa na validação de artigo quando aprovado (estrutura pronta)", () => {
    const aprovacoes = EM_REVISAO.map((r) => ({
      slug: r.slug,
      versao: versaoDoTexto(r),
      revisor: RESPONSAVEL_TECNICA.nome,
      registro: RESPONSAVEL_TECNICA.registro,
      aprovadoEm: "2026-12-03",
      publicadoEm: "2026-12-03",
      origem: "teste",
    }));
    const simulados = artigosPublicaveis(EM_REVISAO, aprovacoes);
    expect(simulados).toHaveLength(EM_REVISAO.length);
    for (const a of simulados) expect(validarArtigo(a, DIA_03_12), a.slug).toEqual([]);
  });

  it("o código do site não importa em-revisao.ts (texto não aprovado fica fora do JS público)", () => {
    const raiz = join(import.meta.dirname, "..", "..");
    const arquivos = readdirSync(raiz, { recursive: true, encoding: "utf8" }).filter(
      (p) => /\.(?:ts|tsx)$/u.test(p) && !/\.test\.tsx?$/u.test(p),
    );
    const importam = arquivos.filter((p) =>
      /from\s+["'][^"']*em-revisao(?:\.ts)?["']/u.test(readFileSync(join(raiz, p), "utf8")),
    );
    expect(importam).toEqual([]);
  });

  it("rascunho novo, sem aprovação, fica fora da lista publicada", () => {
    const novo = { ...base, slug: "rascunho-novo-sem-revisao" };
    const pub = artigosPublicaveis([...RASCUNHOS, novo]);
    expect(pub.map((a) => a.slug)).not.toContain("rascunho-novo-sem-revisao");
    expect(pub).toHaveLength(ARTIGOS.length);
  });

  it("texto alterado depois da aprovação deixa de ser publicado", () => {
    const alterado = { ...base, respostaDireta: `${base.respostaDireta} Frase acrescentada.` };
    expect(versaoDoTexto(alterado)).not.toBe(versaoDoTexto(base));
    expect(artigosPublicaveis([alterado])).toEqual([]);
  });

  it("aprovação de outra versão não publica; a da versão atual publica com revisora e datas dela", () => {
    const novo = { ...base, slug: "texto-teste" };
    const velha = {
      slug: "texto-teste",
      versao: "00000000000000",
      revisor: RESPONSAVEL_TECNICA.nome,
      registro: RESPONSAVEL_TECNICA.registro,
      aprovadoEm: "2026-11-01",
      publicadoEm: "2026-11-01",
      origem: "teste",
    };
    expect(artigosPublicaveis([novo], [velha])).toEqual([]);
    const vigente = { ...velha, versao: versaoDoTexto(novo), aprovadoEm: "2026-11-20" };
    const [a] = artigosPublicaveis([novo], [velha, vigente]);
    expect(a?.revisadoEm).toBe("2026-11-20");
    expect(a?.publicadoEm).toBe("2026-11-01");
    expect(a?.revisor).toBe(RESPONSAVEL_TECNICA.nome);
  });

  it("reformatar espaços não muda a versão; trocar uma palavra muda", () => {
    const espacado = { ...base, limitacoes: `  ${base.limitacoes.replace(/ /gu, "   ")}  ` };
    expect(versaoDoTexto(espacado)).toBe(versaoDoTexto(base));
    const trocado = { ...base, limitacoes: base.limitacoes.replace(/\S+/u, "XYZ") };
    expect(versaoDoTexto(trocado)).not.toBe(versaoDoTexto(base));
  });

  it("revisora externa aprovada aparece como revisorExterno no artigo", () => {
    const novo = { ...base, slug: "texto-externo" };
    const [a] = artigosPublicaveis(
      [novo],
      [
        {
          slug: "texto-externo",
          versao: versaoDoTexto(novo),
          revisor: "Dra. Fulana Exemplo",
          registro: "CRO-SP 123456",
          externa: true,
          aprovadoEm: "2026-11-02",
          publicadoEm: "2026-11-02",
          origem: "teste",
        },
      ],
    );
    expect(a?.revisorExterno).toEqual({ nome: "Dra. Fulana Exemplo", registro: "CRO-SP 123456" });
    if (a !== undefined) expect(validarArtigo(a, DIA_03_12)).toEqual([]);
  });

  it("nenhuma superfície pública lê os rascunhos diretamente — só ARTIGOS", () => {
    const raiz = join(process.cwd(), "src");
    const arquivos = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
        d.isDirectory()
          ? arquivos(join(dir, d.name))
          : /\.(ts|tsx)$/u.test(d.name)
            ? [join(dir, d.name)]
            : [],
      );
    const permitidos = /conteudo[\\/](artigos|versao|aprovacoes|rascunhos)(\.test)?\.ts$/u;
    const culpados = arquivos(raiz)
      .filter((f) => !permitidos.test(f))
      .filter((f) => /from\s+["'][^"']*conteudo\/rascunhos["']/u.test(readFileSync(f, "utf8")));
    expect(culpados).toEqual([]);
  });
});

describe("JSON-LD do artigo (E-06) e validação de datas", () => {
  it("dateModified é a data da revisão; datePublished, idioma e site vêm junto", () => {
    const j = dadosDoArtigo(exemplo());
    expect(j.dateModified).toBe("2026-11-02");
    expect(j.dateModified).toBe(j.lastReviewed);
    expect(j.datePublished).toBe("2026-11-01");
    expect(j.inLanguage).toBe("pt-BR");
    expect(j.isPartOf["@id"]).toMatch(/\/#site$/u);
    // O nó JÁ é a página (MedicalWebPage com @id e url): mainEntityOfPage
    // apontando para si mesmo seria redundante e fora do Schema.org usual.
    expect(j["@id"]).toBe("https://www.jpclinicaodontologica.com.br/conteudo/exemplo#pagina");
    expect("mainEntityOfPage" in j).toBe(false);
  });

  it("o nome do 2º nível do breadcrumb é o mesmo do texto visível do índice", () => {
    const j = dadosDoArtigo(exemplo());
    expect(j.breadcrumb.itemListElement[1]?.name).toBe(NOME_DO_INDICE);
    expect(j.breadcrumb.itemListElement[2]?.name).toBe("Como funciona a avaliação?");
  });

  it("barra publicação no futuro", () => {
    const e = validarArtigo(
      exemplo({ publicadoEm: "2099-01-01", revisadoEm: "2099-01-01" }),
      DIA_03_12,
    ).join();
    expect(e).toContain("futuro");
    expect(e).toContain("publicação no futuro");
  });

  it("barra revisão anterior à publicação", () => {
    const e = validarArtigo(
      exemplo({ publicadoEm: "2026-11-10", revisadoEm: "2026-11-02" }),
      DIA_03_12,
    ).join();
    expect(e).toContain("revisão antes da publicação");
  });

  it("compara no fuso de São Paulo: 22h de 02/12 em Brasília ainda não é 03/12", () => {
    // 2026-12-03T01:00Z = 22h de 02/12 em São Paulo (UTC-3).
    const noite = new Date("2026-12-03T01:00:00Z");
    expect(hojeEmSaoPaulo(noite)).toBe("2026-12-02");
    expect(
      validarArtigo(exemplo({ publicadoEm: "2026-12-03", revisadoEm: "2026-12-03" }), noite).join(),
    ).toContain("futuro");
    // e de madrugada em UTC o dia 02 de Brasília não vira falso "futuro"
    const cedo = new Date("2026-12-03T02:30:00Z");
    expect(
      validarArtigo(exemplo({ publicadoEm: "2026-12-02", revisadoEm: "2026-12-02" }), cedo),
    ).toEqual([]);
  });

  it("tratamentoRelacionado inválido reprova; válido passa", () => {
    const hoje = DIA_03_12;
    expect(validarArtigo(exemplo({ tratamentoRelacionado: "inexistente" }), hoje).join()).toContain(
      "tratamento",
    );
    expect(validarArtigo(exemplo({ tratamentoRelacionado: "ortodontia" }), hoje)).toEqual([]);
  });
});

describe("JSON-LD do índice /conteudo (SEO-07)", () => {
  it("CollectionPage com ItemList dos artigos publicados e BreadcrumbList", () => {
    const j = JSON.parse(JSON.stringify(dadosDoIndice())) as ReturnType<typeof dadosDoIndice>;
    expect(j["@type"]).toBe("CollectionPage");
    expect(j.mainEntity.numberOfItems).toBe(ARTIGOS.length);
    expect(j.mainEntity.itemListElement.map((i) => i.url)).toEqual(
      ARTIGOS.map((a) => `https://www.jpclinicaodontologica.com.br/conteudo/${a.slug}`),
    );
    expect(j.breadcrumb.itemListElement.map((i) => i.name)).toEqual(["Início", NOME_DO_INDICE]);
    expect(j.publisher["@id"]).toMatch(/#clinica$/u);
  });

  it("as URLs do ItemList são as do sitemap", () => {
    const sitemap = readFileSync(join(process.cwd(), "public", "sitemap.xml"), "utf8");
    for (const i of dadosDoIndice().mainEntity.itemListElement)
      expect(sitemap, i.url).toContain(`<loc>${i.url}</loc>`);
  });
});
