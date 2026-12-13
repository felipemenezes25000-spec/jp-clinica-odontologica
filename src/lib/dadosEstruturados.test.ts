import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  DADOS_ESTRUTURADOS,
  dadosDoComoChegar,
  dadosDoHubDeTratamentos,
  dadosDoTratamento,
  noMinimoDaClinica,
  noMinimoDoSite,
} from "./dadosEstruturados";
import { idPessoa, slugPessoa } from "./dadosEstruturados";
import {
  CLINICA,
  EQUIPE,
  HORARIO_ESTRUTURADO,
  FAQ_SITE,
  GESTOR,
  PERFIL_GOOGLE,
  RESPONSAVEL_TECNICA,
  SITE_URL,
  TRATAMENTOS,
} from "./jp";

type No = Record<string, unknown>;
const home = JSON.parse(DADOS_ESTRUTURADOS) as No[];
const porId = (id: string) => home.find((n) => n["@id"] === id);

describe("JSON-LD da home", () => {
  it("tem uma única entidade da clínica, com @id estável", () => {
    const clinicas = home.filter((n) => {
      const t = n["@type"];
      return Array.isArray(t) ? t.includes("Dentist") : t === "Dentist";
    });
    expect(clinicas).toHaveLength(1);
    expect(clinicas[0]?.["@id"]).toBe(`${SITE_URL}/#clinica`);
  });

  it("declara um tipo em que availableService é válido", () => {
    expect(porId(`${SITE_URL}/#clinica`)?.["@type"]).toContain("MedicalClinic");
    expect(porId(`${SITE_URL}/#clinica`)?.["@type"]).toContain("MedicalBusiness");
  });

  it("não publica formas de pagamento (item 2.4, CFO)", () => {
    expect(DADOS_ESTRUTURADOS).not.toMatch(
      /paymentAccepted|currenciesAccepted|Cartão de crédito|Boleto|Parcelamento/u,
    );
    expect(JSON.stringify(FAQ_SITE)).not.toMatch(/Cartão de crédito|Boleto|Parcelamento/u);
  });

  it("não fabrica avaliação nem revisor", () => {
    expect(DADOS_ESTRUTURADOS).not.toMatch(/aggregateRating|"review"|reviewedBy|lastReviewed/u);
  });

  it("sameAs só com os perfis oficiais de jp.ts, incluindo a ficha do Google por CID", () => {
    expect(porId(`${SITE_URL}/#clinica`)?.["sameAs"]).toEqual([
      CLINICA.instagram,
      CLINICA.facebook,
      PERFIL_GOOGLE.ficha,
    ]);
    expect(porId(`${SITE_URL}/#clinica`)?.["hasMap"]).toBe(
      "https://maps.google.com/?cid=6648580948861687252",
    );
  });

  it("WebSite publicado pela clínica", () => {
    expect(porId(`${SITE_URL}/#site`)?.["publisher"]).toEqual({ "@id": `${SITE_URL}/#clinica` });
  });

  it("FAQ espelha FAQ_SITE, o conteúdo visível", () => {
    const faq = porId(`${SITE_URL}/#faq`)?.["mainEntity"] as No[];
    expect(faq.map((q) => q["name"])).toEqual(FAQ_SITE.map((f) => f.q));
  });

  it("todas as URLs são absolutas e no domínio canônico", () => {
    for (const m of DADOS_ESTRUTURADOS.matchAll(/"(?:url|item|@id)":"([^"]+)"/gu)) {
      expect(m[1]?.startsWith(SITE_URL)).toBe(true);
    }
  });
});

describe("pessoas no grafo", () => {
  const visiveis = [RESPONSAVEL_TECNICA, GESTOR, ...EQUIPE];

  it("uma Person por pessoa exibida no site, e nenhuma a mais", () => {
    const pessoas = home.filter((n) => n["@type"] === "Person");
    expect(pessoas.map((p) => p["name"]).sort()).toEqual(visiveis.map((p) => p.nome).sort());
  });

  it("cada Person trabalha na clínica e a clínica a lista como employee", () => {
    const clinica = porId(`${SITE_URL}/#clinica`);
    const empregados = (clinica?.["employee"] as { "@id": string }[]).map((e) => e["@id"]);
    for (const p of visiveis) {
      const no = porId(idPessoa(p.nome));
      expect(no?.["worksFor"]).toEqual({ "@id": `${SITE_URL}/#clinica` });
      expect(empregados).toContain(idPessoa(p.nome));
    }
  });

  it("registro só quando existe, e com o número exato de jp.ts", () => {
    for (const p of visiveis) {
      const no = porId(idPessoa(p.nome));
      const id = no?.["identifier"] as { propertyID: string; value: string } | undefined;
      if (!("registro" in p) || !p.registro) expect(id).toBeUndefined();
      else expect(`${id?.propertyID ?? ""} ${id?.value ?? ""}`).toBe(p.registro);
    }
  });

  it("slug estável e sem título", () => {
    expect(slugPessoa("Dra. Natália Lopes")).toBe("natalia-lopes");
    expect(new Set(visiveis.map((p) => slugPessoa(p.nome))).size).toBe(visiveis.length);
  });
});

describe("JSON-LD de tratamento", () => {
  it.each(TRATAMENTOS.map((t) => [t.slug, t] as const))(
    "%s liga página, site e clínica",
    (slug, t) => {
      const p = dadosDoTratamento(t) as unknown as No;
      expect(p["@type"]).toBe("MedicalWebPage");
      expect(p["url"]).toBe(`${SITE_URL}/tratamentos/${slug}`);
      // O provider agora define o nó mínimo da clínica (SEOL-03), com o mesmo @id.
      expect((p["provider"] as No)["@id"]).toBe(`${SITE_URL}/#clinica`);
      // o nó mínimo do WebSite (mesmo @id da home), e não um @id solto
      expect(p["isPartOf"]).toEqual(noMinimoDoSite());
      expect((p["isPartOf"] as No)["@id"]).toBe(`${SITE_URL}/#site`);
      const trilha = (p["breadcrumb"] as { itemListElement: No[] }).itemListElement;
      expect(trilha.at(-1)?.["item"]).toBe(p["url"]);
    },
  );
});

describe("nó mínimo da clínica (SEOL-03)", () => {
  const E164 = CLINICA.telefoneHref.replace("tel:", "");

  it("tem @id idêntico ao da home, nome, url, telefone e endereço de jp.ts", () => {
    const no = noMinimoDaClinica() as unknown as No;
    expect(no["@id"]).toBe(`${SITE_URL}/#clinica`);
    expect(no["name"]).toBe(CLINICA.nome);
    expect(no["url"]).toBe(SITE_URL);
    expect(no["telephone"]).toBe(E164);
    const end = no["address"] as No;
    expect(end["postalCode"]).toBe(CLINICA.local.cep);
    expect(end["streetAddress"]).toBe(CLINICA.local.logradouro);
  });

  it("cada tratamento define a clínica no próprio documento, e não só por @id", () => {
    for (const t of TRATAMENTOS) {
      const provider = dadosDoTratamento(t).provider as unknown as No;
      expect(provider["@id"]).toBe(`${SITE_URL}/#clinica`);
      expect(provider["telephone"]).toBe(E164);
      expect((provider["address"] as No)["postalCode"]).toBe(CLINICA.local.cep);
    }
  });

  it("/como-chegar define a clínica e referencia o mesmo @id na página", () => {
    const [pagina, clinica] = dadosDoComoChegar() as unknown as No[];
    expect(pagina?.["@type"]).toBe("WebPage");
    expect(pagina?.["mainEntity"]).toEqual({ "@id": `${SITE_URL}/#clinica` });
    expect(clinica?.["@id"]).toBe(`${SITE_URL}/#clinica`);
    expect(clinica?.["telephone"]).toBe(E164);
    const trilha = (pagina?.["breadcrumb"] as No)["itemListElement"] as No[];
    expect(trilha.map((i) => i["item"])).toEqual([`${SITE_URL}/`, `${SITE_URL}/como-chegar`]);
  });
});

describe("índice /tratamentos (item 1.1, 04/12/2026)", () => {
  it("lista os tratamentos e seus guias na mesma ordem das páginas visíveis", () => {
    const guias = [
      { caminho: "/tratamentos/endodontia", titulo: "Endodontia e tratamento de canal" },
      { caminho: "/tratamentos/alinhadores-transparentes", titulo: "Alinhadores transparentes" },
    ];
    const hub = dadosDoHubDeTratamentos(guias);
    expect(hub["@type"]).toBe("CollectionPage");
    expect(hub.url).toBe(`${SITE_URL}/tratamentos`);
    const lista = hub.mainEntity.itemListElement;
    expect(hub.mainEntity.numberOfItems).toBe(TRATAMENTOS.length + guias.length);
    expect(lista.map((item) => item.url)).toEqual([
      ...TRATAMENTOS.map((t) => `${SITE_URL}/tratamentos/${t.slug}`),
      ...guias.map((g) => `${SITE_URL}${g.caminho}`),
    ]);
    expect(lista.map((item) => item.position)).toEqual(lista.map((_, i) => i + 1));
    expect(lista.slice(TRATAMENTOS.length).map((item) => item.name)).toEqual(
      guias.map((g) => g.titulo),
    );
  });

  it("a trilha de cada tratamento passa pelo índice", () => {
    for (const t of TRATAMENTOS) {
      const trilha = (dadosDoTratamento(t).breadcrumb as No)["itemListElement"] as No[];
      expect(trilha.map((i) => i["item"])).toEqual([
        `${SITE_URL}/`,
        `${SITE_URL}/tratamentos`,
        `${SITE_URL}/tratamentos/${t.slug}`,
      ]);
    }
  });
});

describe("horário estruturado (SEOL-04)", () => {
  it("o JSON-LD da clínica usa HORARIO_ESTRUTURADO, sem literal próprio", () => {
    const [spec] = porId(`${SITE_URL}/#clinica`)?.["openingHoursSpecification"] as No[];
    expect(spec?.["dayOfWeek"]).toEqual([...HORARIO_ESTRUTURADO.dias]);
    expect(spec?.["opens"]).toBe(HORARIO_ESTRUTURADO.abre);
    expect(spec?.["closes"]).toBe(HORARIO_ESTRUTURADO.fecha);
  });

  it("é igual ao texto exibido em CLINICA.horario", () => {
    const dias = HORARIO_ESTRUTURADO.dias;
    expect(CLINICA.horario).toBe(
      `Segunda a sexta, ${HORARIO_ESTRUTURADO.abre} às ${HORARIO_ESTRUTURADO.fecha}`,
    );
    // Segunda a sexta == cinco dias úteis consecutivos, de Monday a Friday.
    expect([dias[0], dias[dias.length - 1], dias.length]).toEqual(["Monday", "Friday", 5]);
  });
});

describe("logo e imagem (SEOL-05)", () => {
  const clinica = () => porId(`${SITE_URL}/#clinica`) as No;

  it("o logo é o ícone quadrado existente em public/, e não o og.png", () => {
    const logo = clinica()["logo"] as No;
    expect(logo["url"]).toBe(`${SITE_URL}/icon-512.png`);
    expect(logo["width"]).toBe(logo["height"]);
    expect(existsSync(join(process.cwd(), "public/icon-512.png"))).toBe(true);
  });

  it("image traz a fachada real e deixa o og.png só como cartão social", () => {
    const imagens = clinica()["image"] as string[];
    expect(imagens).toHaveLength(2);
    expect(imagens[0]?.startsWith(`${SITE_URL}/`)).toBe(true);
    expect(imagens[0]).toContain("fachada-2026-previa");
    expect(imagens).toContain(`${SITE_URL}/og.png`);
    expect(clinica()["logo"]).not.toContain("og.png");
  });
});
