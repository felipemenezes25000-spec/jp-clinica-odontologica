import { describe, expect, it } from "vitest";

import { DADOS_ESTRUTURADOS, dadosDoTratamento } from "./dadosEstruturados";
import { idPessoa, slugPessoa } from "./dadosEstruturados";
import {
  CLINICA,
  EQUIPE,
  FAQ_SITE,
  GESTOR,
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
  });

  it("não fabrica avaliação nem revisor", () => {
    expect(DADOS_ESTRUTURADOS).not.toMatch(/aggregateRating|"review"|reviewedBy|lastReviewed/u);
  });

  it("sameAs só com os perfis oficiais de jp.ts", () => {
    expect(porId(`${SITE_URL}/#clinica`)?.["sameAs"]).toEqual([
      CLINICA.instagram,
      CLINICA.facebook,
    ]);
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
      expect(p["provider"]).toEqual({ "@id": `${SITE_URL}/#clinica` });
      expect(p["isPartOf"]).toEqual({ "@id": `${SITE_URL}/#site` });
      const trilha = (p["breadcrumb"] as { itemListElement: No[] }).itemListElement;
      expect(trilha.at(-1)?.["item"]).toBe(p["url"]);
    },
  );
});
