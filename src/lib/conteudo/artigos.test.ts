import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { APROVACOES } from "./aprovacoes";
import {
  ARTIGOS,
  aprovacaoVigente,
  artigosPublicaveis,
  dadosDoArtigo,
  validarArtigo,
  type Artigo,
} from "./artigos";
import { RASCUNHOS } from "./rascunhos";
import { versaoDoTexto } from "./versao";
import { EQUIPE, GESTOR, RESPONSAVEL_TECNICA } from "@/lib/jp";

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
    expect(validarArtigo(exemplo(), new Date(2026, 11, 3))).toEqual([]);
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
    expect(validarArtigo(a, new Date(2026, 11, 3))).toEqual([]);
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

  it("os cinco textos aprovados em 03/12/2026 estão publicados com a RT como revisora e data real", () => {
    expect(ARTIGOS.map((a) => a.slug).sort()).toEqual(
      [
        "dentadura-ou-protocolo",
        "dor-na-mandibula-dtm",
        "gengiva-sangrando",
        "siso-precisa-extrair",
        "tratamento-de-canal",
      ].sort(),
    );
    for (const a of ARTIGOS) {
      expect(a.revisor).toBe(RESPONSAVEL_TECNICA.nome);
      expect(a.autor).toBeUndefined();
      expect(validarArtigo(a, new Date(2026, 11, 3))).toEqual([]);
      expect(dadosDoArtigo(a).author).toEqual({
        "@id": "https://www.jpclinicaodontologica.com.br/#clinica",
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
    if (a !== undefined) expect(validarArtigo(a, new Date(2026, 11, 3))).toEqual([]);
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
