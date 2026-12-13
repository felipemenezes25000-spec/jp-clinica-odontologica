import { beforeAll, describe, expect, it, vi } from "vitest";

import { ARTIGOS } from "@/lib/conteudo/artigos";
import { CLINICA, FAQ_SITE, SITE_URL, TRATAMENTOS, URGENCIA } from "@/lib/jp";
import { gerarLlmsTxt } from "@/lib/llms";
import { Route as RotaArtigo } from "@/routes/conteudo/$slug";
import { Route as RotaIndice } from "@/routes/conteudo/index";
import { Route as RotaComoChegar } from "@/routes/como-chegar";
import { Route as RotaHome } from "@/routes/index";
import { Route as RotaPolitica } from "@/routes/politica-de-privacidade";
import { Route as RotaSobre } from "@/routes/sobre";
import { Route as RotaHubTratamentos } from "@/routes/tratamentos/index";
import { Route as RotaUrgencia } from "@/routes/urgencia-odontologica";
import { Route as RotaTratamento } from "@/routes/tratamentos/$slug";

import { DESCRICAO_FAIXA, TITULO_MAX } from "./monitor-producao/pagina";
import {
  DESCRICAO_MAX,
  DESCRICAO_MIN,
  cortarNaPalavra,
  descricaoEntre,
  descricaoLocal,
  metaImagemSocial,
  tituloDeArtigo,
  tituloLocal,
} from "./seo";

// O teste dos metadados chama os loaders sem iniciar um servidor Start.
// Lê a mesma biblioteca local no lugar do transporte HTTP.
vi.mock("@/lib/conteudo/obter-conteudo", async (original) => {
  const modulo = await original<typeof import("@/lib/conteudo/obter-conteudo")>();
  const { bibliotecaPublicada } = await import("./biblioteca-descoberta");
  return {
    ...modulo,
    obterConteudo: async ({ data }: { data: string }) => bibliotecaPublicada[data] ?? null,
  };
});
type Meta = Record<string, string>;
type Cabecalho = { meta?: Meta[] };

/*
 * A rota do artigo monta o head a partir do que o loader devolve (o corpo dos
 * artigos só entra por import() no loader). Roda-se o loader de cada artigo uma
 * vez, como o TanStack faz no servidor, e o head recebe o loaderData.
 */
const DADOS_DO_ARTIGO = new Map<string, unknown>();
beforeAll(async () => {
  const loader = (
    RotaArtigo as unknown as {
      options: { loader: (c: { params: { slug: string } }) => Promise<unknown> };
    }
  ).options.loader;
  for (const a of ARTIGOS) DADOS_DO_ARTIGO.set(a.slug, await loader({ params: { slug: a.slug } }));
});

/** O `head()` da rota, como o TanStack o chama no servidor. */
const cabecalho = (rota: unknown, params: Record<string, string>): Meta[] =>
  (
    rota as {
      options: {
        head: (c: { params: Record<string, string>; loaderData?: unknown }) => Cabecalho;
      };
    }
  ).options.head({
    params,
    loaderData: rota === RotaArtigo ? DADOS_DO_ARTIGO.get(params["slug"] ?? "") : undefined,
  }).meta ?? [];

const meta = (lista: Meta[], chave: string) =>
  lista.find((m) => m["property"] === chave || m["name"] === chave)?.["content"];
const titulo = (lista: Meta[]) => lista.find((m) => "title" in m)?.["title"];

describe("títulos", () => {
  it("tituloDeArtigo: nunca passa de 60 e a pergunta aparece inteira quando cabe", () => {
    for (const a of ARTIGOS) {
      const t = tituloDeArtigo(a.pergunta);
      expect(t.length, t).toBeLessThanOrEqual(60);
      if (a.pergunta.length <= 60) {
        expect(t.startsWith(a.pergunta), t).toBe(true);
      } else {
        // Pergunta aprovada mais longa que o limite (desde 05/12/2026, a do dente
        // amarelado): corta numa palavra, sem reescrever o texto aprovado.
        expect(t.endsWith("…"), t).toBe(true);
        expect(a.pergunta.startsWith(t.slice(0, -1)), t).toBe(true);
      }
    }
  });

  it("tituloDeArtigo: pergunta longa não termina em artigo ou preposição solta", () => {
    expect(
      tituloDeArtigo("Por que o dente fica amarelado e o clareamento enfraquece o dente?"),
    ).toBe("Por que o dente fica amarelado e o clareamento enfraquece…");
    // Várias palavras soltas seguidas e vírgula exposta depois de tirá-las.
    expect(
      tituloDeArtigo(
        "Por que a gengiva sangra quando eu escovo os dentes, e o que fazer quando isso acontece?",
      ),
    ).toBe("Por que a gengiva sangra quando eu escovo os dentes…");
    expect(
      tituloDeArtigo("Como fica a boca depois de tratar a acidez da saliva e o pH dela em casa?"),
    ).toBe("Como fica a boca depois de tratar a acidez da saliva e o pH…");
  });

  it("tituloDeArtigo: a marca encolhe antes de a pergunta ser mexida", () => {
    // 53 + " | JP Clínica" = 66 passava do limite; com " | JP" cabe.
    expect(tituloDeArtigo("Qual a diferença entre dentadura e prótese protocolo?")).toBe(
      "Qual a diferença entre dentadura e prótese protocolo? | JP",
    );
    expect(tituloDeArtigo("Sangra?")).toBe("Sangra? | JP Clínica, Freguesia do Ó");
  });

  it("tituloDeArtigo: pergunta sozinha maior que 60 é cortada numa palavra, com reticências", () => {
    const longa =
      "Por que a gengiva sangra quando eu escovo os dentes de manhã e o que isso significa?";
    const t = tituloDeArtigo(longa);
    expect(t.length).toBeLessThanOrEqual(60);
    expect(t.endsWith("…")).toBe(true);
    // o corte cai num espaço da frase original, não no meio de uma palavra
    expect(longa[t.length - 1]).toBe(" ");
  });

  it("tituloLocal: todo tratamento fica em até 60 caracteres e traz a região quando cabe", () => {
    for (const t of TRATAMENTOS) {
      const tl = tituloLocal(t.titulo);
      expect(tl.length, tl).toBeLessThanOrEqual(60);
    }
    expect(tituloLocal("Limpeza e profilaxia")).toContain("Freguesia do Ó");
  });
});

describe("descrições", () => {
  it("cortarNaPalavra não parte palavra", () => {
    const t = cortarNaPalavra("uma frase comprida demais para o limite pedido aqui", 20);
    expect(t.length).toBeLessThanOrEqual(20);
    expect(t).toBe("uma frase comprida…");
  });

  it("descricaoEntre soma frases inteiras até o máximo", () => {
    const d = descricaoEntre([`${"A".repeat(100)}.`, `${"B".repeat(50)}.`, `${"C".repeat(30)}.`]);
    expect(d).toBe(`${"A".repeat(100)}. ${"B".repeat(50)}.`);
  });

  it("descricaoEntre: primeira frase maior que o máximo é cortada numa palavra", () => {
    const frase = `${"palavra ".repeat(40)}fim.`;
    const d = descricaoEntre([frase]);
    expect(d.length).toBeLessThanOrEqual(DESCRICAO_MAX);
    expect(d.endsWith("palavra…")).toBe(true);
  });

  it("toda página de tratamento e todo artigo têm descrição entre 120 e 160 caracteres", () => {
    const slugs: [unknown, string][] = [
      ...TRATAMENTOS.map((t): [unknown, string] => [RotaTratamento, t.slug]),
      ...ARTIGOS.map((a): [unknown, string] => [RotaArtigo, a.slug]),
    ];
    for (const [rota, slug] of slugs) {
      const d = meta(cabecalho(rota, { slug }), "description") ?? "";
      expect(d.length, `${slug}: ${d}`).toBeGreaterThanOrEqual(DESCRICAO_MIN);
      expect(d.length, `${slug}: ${d}`).toBeLessThanOrEqual(DESCRICAO_MAX);
    }
  });

  it("a home cita bairro, Freguesia do Ó e Zona Norte, inteira no limite (item 9)", () => {
    const d = meta(cabecalho(RotaHome, {}), "description") ?? "";
    expect(d).toContain("Vila Bruna");
    expect(d).toContain("Freguesia do Ó");
    expect(d).toContain("Zona Norte");
    expect(d.length, d).toBeGreaterThanOrEqual(DESCRICAO_MIN);
    expect(d.length, d).toBeLessThanOrEqual(DESCRICAO_MAX);
  });

  it("/urgencia-odontologica: horário de urgência e os dois números na descrição, título até 60", () => {
    const m = cabecalho(RotaUrgencia, {});
    const d = meta(m, "description") ?? "";
    expect(d).toContain(URGENCIA.horario.toLowerCase());
    expect(d).toContain(CLINICA.whatsapp);
    expect(d.length, d).toBeLessThanOrEqual(DESCRICAO_MAX);
    expect(titulo(m)?.length).toBeLessThanOrEqual(60);
  });

  it("a urgência está na FAQ e no llms.txt, com o horário de URGENCIA", () => {
    const faq = FAQ_SITE.find((f) => f.q === "Em que horário a JP atende urgência odontológica?");
    const horarioNoTexto = faq?.a
      .replace(/\bdas (?=\d)/gu, "")
      .replace(/\b(\d{1,2})h\b/gu, (_, hora: string) => `${hora.padStart(2, "0")}:00`);
    expect(horarioNoTexto).toContain(URGENCIA.horario.toLowerCase());
    expect(faq?.a).toContain(CLINICA.telefoneFixo);
    expect(gerarLlmsTxt()).toContain(`${SITE_URL}/urgencia-odontologica`);
  });

  it("descricaoLocal nunca devolve vazio: frase única longa é cortada numa palavra", () => {
    const longa = `${"palavra ".repeat(30)}fim.`;
    const d = descricaoLocal(longa, "Vila Bruna.");
    expect(d.length).toBeGreaterThan(100);
    expect(d.length).toBeLessThanOrEqual(DESCRICAO_MAX);
    expect(d.endsWith("…")).toBe(true);
  });

  it("toda rota fixa sai com title e description não vazios, dentro dos limites", () => {
    const rotas: [string, unknown][] = [
      ["/", RotaHome],
      ["/tratamentos", RotaHubTratamentos],
      ["/sobre", RotaSobre],
      ["/como-chegar", RotaComoChegar],
      ["/urgencia-odontologica", RotaUrgencia],
      ["/politica-de-privacidade", RotaPolitica],
      ["/conteudo", RotaIndice],
    ];
    for (const [caminho, rota] of rotas) {
      const m = cabecalho(rota, {});
      const d = meta(m, "description") ?? "";
      expect(d.length, `${caminho}: ${d}`).toBeGreaterThan(0);
      expect(d.length, `${caminho}: ${d}`).toBeLessThanOrEqual(DESCRICAO_MAX);
      expect(titulo(m)?.length ?? 0, caminho).toBeGreaterThan(0);
      expect(titulo(m)?.length ?? 99, caminho).toBeLessThanOrEqual(60);
    }
  });

  it("os títulos das rotas de tratamento e de artigo respeitam 60 caracteres", () => {
    for (const t of TRATAMENTOS)
      expect(
        titulo(cabecalho(RotaTratamento, { slug: t.slug }))?.length,
        t.slug,
      ).toBeLessThanOrEqual(60);
    for (const a of ARTIGOS)
      expect(titulo(cabecalho(RotaArtigo, { slug: a.slug }))?.length, a.slug).toBeLessThanOrEqual(
        60,
      );
  });
});

describe("imagem social", () => {
  it("metaImagemSocial devolve imagem, largura, altura, alt e twitter:image juntos", () => {
    const m = metaImagemSocial({ url: `${SITE_URL}/x.jpg`, largura: 10, altura: 5, alt: "Alt" });
    const lista = m as Meta[];
    expect(meta(lista, "og:image")).toBe(`${SITE_URL}/x.jpg`);
    expect(meta(lista, "og:image:width")).toBe("10");
    expect(meta(lista, "og:image:height")).toBe("5");
    expect(meta(lista, "og:image:alt")).toBe("Alt");
    expect(meta(lista, "twitter:image")).toBe(`${SITE_URL}/x.jpg`);
    expect(meta(lista, "twitter:image:alt")).toBe("Alt");
  });

  it("quem troca og:image troca também width, height, alt e twitter:image (rotas desta área)", () => {
    const rotas: [string, Meta[]][] = [
      ["/conteudo", cabecalho(RotaIndice, {})],
      ...ARTIGOS.map((a): [string, Meta[]] => [a.slug, cabecalho(RotaArtigo, { slug: a.slug })]),
      ...TRATAMENTOS.map((t): [string, Meta[]] => [
        t.slug,
        cabecalho(RotaTratamento, { slug: t.slug }),
      ]),
    ];
    for (const [nome, m] of rotas) {
      const imagem = meta(m, "og:image");
      expect(imagem, nome).toBeTruthy();
      expect(meta(m, "og:image:width"), nome).toMatch(/^\d+$/u);
      expect(meta(m, "og:image:height"), nome).toMatch(/^\d+$/u);
      expect(meta(m, "og:image:alt"), nome).toBeTruthy();
      expect(meta(m, "twitter:image"), nome).toBe(imagem);
    }
  });

  it("página de tratamento é og:type website, não article", () => {
    for (const t of TRATAMENTOS)
      expect(meta(cabecalho(RotaTratamento, { slug: t.slug }), "og:type"), t.slug).toBe("website");
  });
});

describe("limites que o auditor de produção cobra (scripts/auditar-seo.mjs)", () => {
  it("o teto de description é o de seo.ts e o piso do auditor não é mais rígido que o do código", () => {
    expect(DESCRICAO_FAIXA.max).toBe(DESCRICAO_MAX);
    expect(DESCRICAO_FAIXA.min).toBeLessThanOrEqual(DESCRICAO_MIN);
  });

  it("o teto de title do auditor é o que tituloLocal e tituloDeArtigo respeitam", () => {
    expect(TITULO_MAX).toBe(60);
    for (const a of ARTIGOS)
      expect(tituloDeArtigo(a.pergunta).length, a.slug).toBeLessThanOrEqual(TITULO_MAX);
    expect(tituloLocal("Dentista", true).length).toBeLessThanOrEqual(TITULO_MAX);
  });
});
