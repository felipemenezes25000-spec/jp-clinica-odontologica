import { describe, expect, it } from "vitest";

import { ARTIGOS, dadosDoArtigo, dadosDoIndice } from "./conteudo/artigos";
import {
  DADOS_ESTRUTURADOS,
  dadosDoComoChegar,
  dadosDoHubDeTratamentos,
  dadosDaUrgencia,
  dadosDoSobre,
  dadosDoTratamento,
  noMinimoDaClinica,
} from "./dadosEstruturados";
import { TRATAMENTOS } from "./jp";

/**
 * SEOL-11 — validação do JSON-LD contra uma lista permitida de @type e
 * propriedades do Schema.org USADOS pelo site.
 *
 * Não é um validador completo do vocabulário: é a trava que faz uma
 * propriedade nova, digitada errada ou sem sentido para o tipo (ex.:
 * `aggregateRating` no nó da clínica, `oppeningHours`) reprovar o teste em vez
 * de ir ao ar. Ao usar uma propriedade nova de verdade, confirme-a em
 * schema.org para aquele tipo, acrescente-a aqui e valide no Teste de
 * Resultados Enriquecidos do Google depois do deploy. Revisar a cada versão
 * do vocabulário.
 */
const CLINICA = [
  "@context",
  "@type",
  "@id",
  "name",
  "legalName",
  "alternateName",
  "disambiguatingDescription",
  "slogan",
  "medicalSpecialty",
  "taxID",
  "identifier",
  "url",
  "image",
  "logo",
  "telephone",
  "contactPoint",
  "address",
  "geo",
  "hasMap",
  "foundingDate",
  "sameAs",
  "openingHoursSpecification",
  "founder",
  "employee",
  "areaServed",
  "amenityFeature",
  "availableService",
];

const PERMITIDO: Record<string, readonly string[]> = {
  "Dentist,MedicalClinic,MedicalBusiness": CLINICA,
  PostalAddress: [
    "@type",
    "streetAddress",
    "addressLocality",
    "addressRegion",
    "postalCode",
    "addressCountry",
  ],
  PropertyValue: ["@type", "propertyID", "value"],
  // `name` (de Thing) separa o principal (WhatsApp) do fixo, desde 04/12/2026.
  ContactPoint: ["@type", "name", "contactType", "telephone", "availableLanguage", "areaServed"],
  GeoCoordinates: ["@type", "latitude", "longitude"],
  OpeningHoursSpecification: ["@type", "dayOfWeek", "opens", "closes"],
  Place: ["@type", "name"],
  City: ["@type", "name"],
  LocationFeatureSpecification: ["@type", "name", "value"],
  MedicalProcedure: ["@type", "name", "description", "url"],
  ImageObject: ["@type", "url", "width", "height"],
  WebSite: ["@context", "@type", "@id", "url", "name", "inLanguage", "publisher"],
  WebPage: [
    "@context",
    "@type",
    "@id",
    "url",
    "name",
    "inLanguage",
    "isPartOf",
    "about",
    "mainEntity",
    "breadcrumb",
  ],
  // /sobre (04/12/2026): mesmas propriedades da WebPage.
  AboutPage: [
    "@context",
    "@type",
    "@id",
    "url",
    "name",
    "inLanguage",
    "isPartOf",
    "about",
    "mainEntity",
    "breadcrumb",
  ],
  MedicalWebPage: [
    "@context",
    "@type",
    "@id",
    "url",
    "name",
    "description",
    "inLanguage",
    "isPartOf",
    "about",
    "provider",
    "publisher",
    "author",
    "reviewedBy",
    "datePublished",
    "dateModified",
    "lastReviewed",
    "breadcrumb",
    "citation",
    "mainEntity",
  ],
  Person: [
    "@context",
    "@type",
    "@id",
    "name",
    "jobTitle",
    "identifier",
    "hasCredential",
    "worksFor",
  ],
  EducationalOccupationalCredential: ["@type", "credentialCategory", "name"],
  FAQPage: ["@context", "@type", "@id", "mainEntity"],
  Question: ["@type", "name", "acceptedAnswer"],
  Answer: ["@type", "text"],
  BreadcrumbList: ["@type", "itemListElement"],
  // `url` em ListItem: herdada de Thing; é como o ItemList dos índices aponta
  // para cada página (schema.org/ListItem, Google "Carrossel"/ItemList).
  ListItem: ["@type", "position", "name", "item", "url"],
  // Índices /tratamentos e /conteudo (schema.org/CollectionPage e ItemList).
  CollectionPage: [
    "@context",
    "@type",
    "@id",
    "url",
    "name",
    "inLanguage",
    "isPartOf",
    "about",
    "publisher",
    "breadcrumb",
    "mainEntity",
  ],
  ItemList: ["@type", "numberOfItems", "itemListElement"],
  CreativeWork: ["@type", "name", "url"],
};

const vazio = (v: unknown) =>
  v === null ||
  v === undefined ||
  (typeof v === "string" && v.trim() === "") ||
  (Array.isArray(v) && v.length === 0) ||
  (typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0);

/** Devolve a lista de violações (vazia = válido). */
function validar(no: unknown, caminho = "$"): string[] {
  if (Array.isArray(no)) return no.flatMap((n, i) => validar(n, `${caminho}[${String(i)}]`));
  if (typeof no !== "object" || no === null) return [];
  const obj = no as Record<string, unknown>;
  const erros: string[] = [];
  const tipo = obj["@type"];
  const chave = Array.isArray(tipo) ? tipo.join(",") : typeof tipo === "string" ? tipo : undefined;
  if (chave === undefined) {
    // Sem @type só vale a referência pura por @id.
    if (Object.keys(obj).join() !== "@id") erros.push(`${caminho}: objeto sem @type`);
  } else {
    const permitidas = PERMITIDO[chave];
    if (!permitidas) erros.push(`${caminho}: @type "${chave}" fora da lista permitida`);
    else
      for (const k of Object.keys(obj))
        if (!permitidas.includes(k)) erros.push(`${caminho}: "${k}" não é permitida em ${chave}`);
  }
  for (const [k, v] of Object.entries(obj)) {
    if (vazio(v)) erros.push(`${caminho}.${k}: valor vazio`);
    erros.push(...validar(v, `${caminho}.${k}`));
  }
  return erros;
}

describe("JSON-LD contra a lista permitida do Schema.org (SEOL-11)", () => {
  it("home", () => {
    expect(validar(JSON.parse(DADOS_ESTRUTURADOS))).toEqual([]);
  });

  it("cada tratamento", () => {
    for (const t of TRATAMENTOS) expect(validar(dadosDoTratamento(t)), t.slug).toEqual([]);
  });

  it("cada artigo publicado, via dadosDoArtigo", () => {
    expect(ARTIGOS.length).toBeGreaterThan(0);
    for (const a of ARTIGOS) expect(validar(dadosDoArtigo(a)), a.slug).toEqual([]);
  });

  it("/como-chegar", () => {
    expect(validar(dadosDoComoChegar())).toEqual([]);
  });

  it("/conteudo (índice)", () => {
    expect(validar(dadosDoIndice())).toEqual([]);
  });

  it("/tratamentos (índice)", () => {
    expect(validar(dadosDoHubDeTratamentos())).toEqual([]);
  });

  it("/sobre", () => {
    expect(validar(dadosDoSobre())).toEqual([]);
  });

  it("/urgencia-odontologica", () => {
    expect(validar(dadosDaUrgencia())).toEqual([]);
  });

  it("o validador recusa propriedade desconhecida, tipo fora da lista e valor vazio", () => {
    const clinica = noMinimoDaClinica();
    expect(validar({ ...clinica, aggregateRating: { "@type": "AggregateRating" } })).not.toEqual(
      [],
    );
    expect(validar({ ...clinica, oppeningHours: "Mo-Fr 08:00-18:00" })).not.toEqual([]);
    expect(validar({ "@type": "Product", name: "x" })).not.toEqual([]);
    expect(validar({ ...clinica, telephone: "" })).not.toEqual([]);
    expect(validar({ ...clinica, sameAs: [] })).not.toEqual([]);
  });
});
