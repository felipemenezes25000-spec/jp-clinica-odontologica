import fachada from "@/assets/fachada-2026-previa.jpg";
import type { DestinoComplementarPublicado } from "@/lib/conteudo/destinos-complementares";
import {
  CLINICA,
  DESAMBIGUACAO,
  CUIDADOS_COMPLEMENTARES,
  EQUIPE,
  FAQ_SITE,
  FUNDADORA,
  GESTOR,
  HISTORIA,
  HORARIO_ESTRUTURADO,
  PERFIL_GOOGLE,
  RESPONSAVEL_TECNICA,
  SITE_URL,
  TRATAMENTOS,
  type Tratamento,
} from "@/lib/jp";
import { jsonLdSeguro } from "@/lib/jsonLd";

/**
 * Dados estruturados da clínica.
 *
 * A página pode e deve exibir a nota da ficha do Google para o visitante, mas
 * ela não entra como `aggregateRating` do próprio `Dentist`: as diretrizes do
 * Google para LocalBusiness/Organization não recomendam agregar avaliações de
 * outro site e não tornam avaliações self-serving elegíveis ao rich result de
 * estrelas. O schema fica restrito ao que a própria clínica pode declarar de
 * forma factual e verificável.
 */

/**
 * As coordenadas do pino do Perfil de Empresa no Google (conferidas em
 * 04/12/2026; antes eram as da geocodificação do endereço, ~5 m ao lado).
 */
const GEO = { lat: -23.4883796, lng: -46.7046443 };

/**
 * A fundação em ISO 8601, derivada da data que o site exibe.
 */
const fundacaoISO = HISTORIA.fundacaoData.split("/").reverse().join("-");

const endereco = {
  "@type": "PostalAddress",
  streetAddress: CLINICA.local.logradouro,
  addressLocality: CLINICA.local.cidade,
  addressRegion: CLINICA.local.uf,
  postalCode: CLINICA.local.cep,
  addressCountry: CLINICA.local.pais,
};

const telefoneE164 = CLINICA.telefoneHref.replace("tel:", "");

/** A frase confirmada da JP Odonto mais o que identifica a clínica sem erro. */
const DESAMBIGUACAO_COMPLETA = `${DESAMBIGUACAO} Endereço único: ${CLINICA.endereco}; CNPJ ${CLINICA.cnpj}; ${CLINICA.inscricaoCro}.`;

/** O @id da clínica: o mesmo em todo documento, para o grafo se fundir. */
export const ID_CLINICA = `${SITE_URL}/#clinica`;
const TIPOS_CLINICA = ["Dentist", "MedicalClinic", "MedicalBusiness"] as const;

/**
 * O nó mínimo da clínica, para páginas que não são a home.
 *
 * Quem lê JSON-LD (Google, Bing, extratores de LLM) trata cada documento
 * isoladamente: um `provider: { "@id": ... }` solto aponta para o vazio. Este nó
 * carrega o suficiente para a página se explicar sozinha (quem, onde, como
 * contatar) e, com o mesmo @id, se funde ao nó completo da home. Equipe,
 * serviços e áreas atendidas ficam só na home, de propósito.
 */
export function noMinimoDaClinica() {
  return {
    "@type": [...TIPOS_CLINICA],
    "@id": ID_CLINICA,
    name: CLINICA.nome,
    url: SITE_URL,
    telephone: telefoneE164,
    address: { ...endereco },
  };
}

/** O @id do WebSite: o mesmo em todo documento, para o grafo se fundir. */
export const ID_SITE = `${SITE_URL}/#site`;

/**
 * O nó mínimo do WebSite, para o `isPartOf` das páginas.
 *
 * Mesma razão do nó mínimo da clínica: um `isPartOf: { "@id": "/#site" }` solto
 * aponta para o vazio quando o documento é lido sozinho (o monitor media 28
 * páginas com essa referência sem definição). Com o mesmo @id, o nó se funde ao
 * WebSite completo da home. Só o que o site já declara: url, nome e idioma.
 */
export function noMinimoDoSite() {
  return {
    "@type": "WebSite",
    "@id": ID_SITE,
    url: SITE_URL,
    name: CLINICA.nome,
    inLanguage: "pt-BR",
  };
}

/**
 * A organização que contrata, no JobPosting de /carreiras/<vaga>.
 *
 * `sameAs` são os PERFIS oficiais da clínica (os mesmos do nó dela na home);
 * antes ele apontava para o próprio site, que não é um perfil e sim a `url`.
 * Sem avaliação, sem nota, sem nada que a clínica não publique.
 */
export function organizacaoContratante() {
  return {
    "@type": "Organization",
    name: CLINICA.nome,
    url: SITE_URL,
    logo: `${SITE_URL}/og.png`,
    sameAs: [CLINICA.instagram, CLINICA.facebook, PERFIL_GOOGLE.ficha],
  };
}

/**
 * Logo: o ícone quadrado da marca (public/icon-512.png), e não o cartão social
 * 1200x630, que painéis de conhecimento cortariam ou deformariam.
 */
const LOGO = {
  "@type": "ImageObject",
  url: `${SITE_URL}/icon-512.png`,
  width: 512,
  height: 512,
};

/** Fachada real (a mesma foto do og das landings; o caminho com hash vem do bundler) e o cartão social. */
const IMAGENS = [`${SITE_URL}${fachada}`, `${SITE_URL}/og.png`];

/** O horário estruturado, de HORARIO_ESTRUTURADO (jp.ts), amarrado ao texto exibido por teste. */
const horarioDeFuncionamento = () => [
  {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: [...HORARIO_ESTRUTURADO.dias],
    opens: HORARIO_ESTRUTURADO.abre,
    closes: HORARIO_ESTRUTURADO.fecha,
  },
];

/** Fragmento estável para o @id de uma pessoa: "Dra. Ana Beatriz" → "ana-beatriz". */
export function slugPessoa(nome: string): string {
  return nome
    .replace(/^(Dra?\.)\s+/u, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-|-$/gu, "");
}

export const idPessoa = (nome: string) => `${SITE_URL}/#pessoa-${slugPessoa(nome)}`;

/** "CROSP 75.159" → conselho "CROSP", número "75.159". */
export function registroComoIdentificador(registro: string) {
  const [conselho = registro, ...resto] = registro.split(/\s+/u);
  return { "@type": "PropertyValue", propertyID: conselho, value: resto.join(" ") || registro };
}

/**
 * As pessoas que o site MOSTRA (seção de equipe, bloco de história, rodapé).
 * Só o que está visível: nome, papel, registro no conselho e, para a
 * fundadora, a formação que o bloco de história exibe. Sem foto (o caminho
 * com hash muda a cada build) e sem dado pessoal além disso.
 */
function pessoas() {
  const clinica = { "@id": `${SITE_URL}/#clinica` };
  const rt = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": idPessoa(RESPONSAVEL_TECNICA.nome),
    name: RESPONSAVEL_TECNICA.nome,
    jobTitle: RESPONSAVEL_TECNICA.papel,
    identifier: registroComoIdentificador(RESPONSAVEL_TECNICA.registro),
    hasCredential: {
      "@type": "EducationalOccupationalCredential",
      credentialCategory: "Graduação",
      name: FUNDADORA.formacao,
    },
    worksFor: clinica,
  };
  const gestor = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": idPessoa(GESTOR.nome),
    name: GESTOR.nome,
    jobTitle: GESTOR.papel,
    worksFor: clinica,
  };
  const equipe = EQUIPE.map((p) => ({
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": idPessoa(p.nome),
    name: p.nome,
    ...(p.papel ? { jobTitle: p.papel } : {}),
    ...(p.registro ? { identifier: registroComoIdentificador(p.registro) } : {}),
    worksFor: clinica,
  }));
  return [rt, gestor, ...equipe];
}

function paginaInicial() {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${SITE_URL}/#pagina`,
    url: `${SITE_URL}/`,
    name: CLINICA.nome,
    inLanguage: "pt-BR",
    isPartOf: noMinimoDoSite(),
    about: { "@id": `${SITE_URL}/#clinica` },
    mainEntity: { "@id": `${SITE_URL}/#clinica` },
  };
}

function consultorio() {
  return {
    "@context": "https://schema.org",
    /* `MedicalClinic` junto de `Dentist` porque `availableService` só é
       definido para Hospital, MedicalClinic e Physician (Schema.org V30.1) —
       sob `Dentist` sozinho a propriedade fica fora do vocabulário. */
    "@type": [...TIPOS_CLINICA],
    "@id": `${SITE_URL}/#clinica`,
    name: CLINICA.nome,
    legalName: CLINICA.razaoSocial,
    alternateName: "JP Clínica Odontológica",
    /* Fato verificável, sem afirmar relação ou não com outras marcas "JP":
       a busca pelo nome da clínica devolve também uma rede de mesmo prefixo
       (03/12/2026). Endereço único + CNPJ é o que separa as entidades. */
    disambiguatingDescription: DESAMBIGUACAO_COMPLETA,
    slogan: CLINICA.assinatura,
    medicalSpecialty: "https://schema.org/Dentistry",
    taxID: CLINICA.cnpj,
    identifier: {
      "@type": "PropertyValue",
      propertyID: "CRO-SP (pessoa jurídica)",
      value: CLINICA.inscricaoCro.replace(/^CRO-SP\s*/u, ""),
    },
    url: SITE_URL,
    image: IMAGENS,
    logo: LOGO,
    telephone: telefoneE164,
    // Principal: o WhatsApp, que também recebe ligações (o mesmo do Perfil no
    // Google). Secundário: o fixo. Os dois aparecem escritos no site.
    contactPoint: [
      {
        "@type": "ContactPoint",
        name: "WhatsApp e telefone (principal)",
        contactType: "customer service",
        telephone: telefoneE164,
        availableLanguage: "pt-BR",
        areaServed: "BR",
      },
      {
        "@type": "ContactPoint",
        name: "Telefone fixo",
        contactType: "customer service",
        telephone: CLINICA.telefoneFixoHref.replace("tel:", ""),
        availableLanguage: "pt-BR",
        areaServed: "BR",
      },
    ],
    address: endereco,
    geo: { "@type": "GeoCoordinates", latitude: GEO.lat, longitude: GEO.lng },
    // A ficha do Perfil da Empresa (por CID), e não uma busca por endereço.
    hasMap: PERFIL_GOOGLE.ficha,
    foundingDate: fundacaoISO,
    /* Sem paymentAccepted/currenciesAccepted desde 04/12/2026: o site não
       publica formas de pagamento (PAGAMENTO, item 2.4). */
    sameAs: [CLINICA.instagram, CLINICA.facebook, PERFIL_GOOGLE.ficha],

    openingHoursSpecification: horarioDeFuncionamento(),

    founder: [{ "@id": idPessoa(RESPONSAVEL_TECNICA.nome) }, { "@id": idPessoa(GESTOR.nome) }],
    employee: [RESPONSAVEL_TECNICA, GESTOR, ...EQUIPE].map((p) => ({ "@id": idPessoa(p.nome) })),

    /* As três regiões vêm de `CLINICA.regioes`, e não mais só a do endereço.
       A clínica informou em 15/09/2026 que quer atender Freguesia do Ó,
       Cachoeirinha e Pirituba — e Pirituba só aparecia no site como passado. */
    areaServed: [
      { "@type": "Place", name: CLINICA.local.bairro },
      ...CLINICA.regioes.map((regiao) => ({ "@type": "Place", name: regiao })),
      { "@type": "City", name: CLINICA.local.cidade },
    ],

    /* Acessibilidade declarada pela clínica em 15/09/2026. Só o que ela
       confirmou: o atendimento sem transferência da cadeira de rodas está em
       `A_CONFIRMAR` e não entra aqui enquanto não for confirmado. */
    amenityFeature: [
      {
        "@type": "LocationFeatureSpecification",
        name: "Estrutura acessível, com barras de apoio",
        value: true,
      },
    ],

    /* Os oito com página, com link; e as áreas que a clínica atende sem página
       própria, só com o nome. Deixá-las de fora fazia o buscador ler uma
       clínica que não faz canal, gengiva nem DTM. */
    availableService: [
      ...TRATAMENTOS.map((t: Tratamento) => ({
        "@type": "MedicalProcedure",
        name: t.titulo,
        description: t.desc,
        url: `${SITE_URL}/tratamentos/${t.slug}`,
      })),
      ...CUIDADOS_COMPLEMENTARES.map((nome) => ({
        "@type": "MedicalProcedure",
        name: nome,
      })),
    ],
  };
}

function site() {
  return {
    "@context": "https://schema.org",
    ...noMinimoDoSite(),
    publisher: { "@id": `${SITE_URL}/#clinica` },
  };
}

function perguntas() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${SITE_URL}/#faq`,
    mainEntity: FAQ_SITE.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

/**
 * Uma página de tratamento, para o Google entender que aquela URL trata de um
 * procedimento específico — e não é mais uma cópia da home.
 */
export function dadosDoTratamento(t: Tratamento) {
  return {
    "@context": "https://schema.org",
    "@type": "MedicalWebPage",
    "@id": `${SITE_URL}/tratamentos/${t.slug}#pagina`,
    url: `${SITE_URL}/tratamentos/${t.slug}`,
    name: t.titulo,
    description: t.desc,
    inLanguage: "pt-BR",
    isPartOf: noMinimoDoSite(),
    about: { "@type": "MedicalProcedure", name: t.titulo, description: t.desc },
    provider: noMinimoDaClinica(),
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: NOME_DO_HUB, item: `${SITE_URL}/tratamentos` },
        {
          "@type": "ListItem",
          position: 3,
          name: t.titulo,
          item: `${SITE_URL}/tratamentos/${t.slug}`,
        },
      ],
    },
    mainEntity: {
      "@type": "FAQPage",
      mainEntity: t.faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  };
}

/** O nome do índice de tratamentos: o mesmo na trilha visível e no BreadcrumbList. */
export const NOME_DO_HUB = "Tratamentos";

/**
 * O índice /tratamentos: CollectionPage com a lista dos tratamentos que têm
 * página própria, na mesma ordem das listas visíveis.
 */
export function dadosDoHubDeTratamentos(
  guias: readonly Pick<DestinoComplementarPublicado, "caminho" | "titulo">[] = [],
) {
  const url = `${SITE_URL}/tratamentos`;
  const paginas = [
    ...TRATAMENTOS.map((t) => ({ titulo: t.titulo, caminho: `/tratamentos/${t.slug}` })),
    ...guias,
  ];
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#pagina`,
    url,
    name: `Tratamentos odontológicos da ${CLINICA.nome}`,
    inLanguage: "pt-BR",
    isPartOf: noMinimoDoSite(),
    about: { "@id": ID_CLINICA },
    publisher: noMinimoDaClinica(),
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: NOME_DO_HUB, item: url },
      ],
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: paginas.length,
      itemListElement: paginas.map((pagina, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: pagina.titulo,
        url: `${SITE_URL}${pagina.caminho}`,
      })),
    },
  };
}

/**
 * A página /como-chegar: WebPage + BreadcrumbList, e o nó mínimo da clínica
 * definido no próprio documento (a página trata dela e do endereço dela).
 */
export function dadosDoComoChegar() {
  const url = `${SITE_URL}/como-chegar`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${url}#pagina`,
      url,
      name: `Como chegar à ${CLINICA.nome}`,
      inLanguage: "pt-BR",
      isPartOf: noMinimoDoSite(),
      about: { "@id": ID_CLINICA },
      mainEntity: { "@id": ID_CLINICA },
      breadcrumb: {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Início", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Como chegar", item: url },
        ],
      },
    },
    { "@context": "https://schema.org", ...noMinimoDaClinica() },
  ];
}

/**
 * A página /urgencia-odontologica (04/12/2026): WebPage sobre a clínica, com o
 * nó mínimo dela no próprio documento. Sem tipo médico nem descrição clínica:
 * a página só publica horário e contato de urgência, que é fato operacional.
 */
export function dadosDaUrgencia() {
  const url = `${SITE_URL}/urgencia-odontologica`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${url}#pagina`,
      url,
      name: `Urgência odontológica na ${CLINICA.nome}`,
      inLanguage: "pt-BR",
      isPartOf: noMinimoDoSite(),
      about: { "@id": ID_CLINICA },
      mainEntity: { "@id": ID_CLINICA },
      breadcrumb: {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Início", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Urgência odontológica", item: url },
        ],
      },
    },
    { "@context": "https://schema.org", ...noMinimoDaClinica() },
  ];
}

/**
 * A página /sobre (04/12/2026): AboutPage que trata da clínica, e o nó dela no
 * próprio documento com o que a separa da rede de nome parecido — a frase
 * confirmada, fundação, razão social e CNPJ.
 */
export function dadosDoSobre() {
  const url = `${SITE_URL}/sobre`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "AboutPage",
      "@id": `${url}#pagina`,
      url,
      name: `Sobre a ${CLINICA.nome}`,
      inLanguage: "pt-BR",
      isPartOf: noMinimoDoSite(),
      about: { "@id": ID_CLINICA },
      mainEntity: { "@id": ID_CLINICA },
      breadcrumb: {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Início", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Sobre a clínica", item: url },
        ],
      },
    },
    {
      "@context": "https://schema.org",
      ...noMinimoDaClinica(),
      legalName: CLINICA.razaoSocial,
      taxID: CLINICA.cnpj,
      foundingDate: fundacaoISO,
      disambiguatingDescription: DESAMBIGUACAO_COMPLETA,
      sameAs: [CLINICA.instagram, CLINICA.facebook, PERFIL_GOOGLE.ficha],
    },
  ];
}

/** Tudo o que vai no `<head>` da home, já serializado. */
export const DADOS_ESTRUTURADOS = jsonLdSeguro([
  consultorio(),
  site(),
  paginaInicial(),
  ...pessoas(),
  perguntas(),
]);

/** O mesmo, para uma página de tratamento. */
export const dadosEstruturadosDoTratamento = (t: Tratamento) => jsonLdSeguro(dadosDoTratamento(t));

/** O mesmo, para o índice /tratamentos. */
export const dadosEstruturadosDoHubDeTratamentos = (
  guias: readonly Pick<DestinoComplementarPublicado, "caminho" | "titulo">[] = [],
) => jsonLdSeguro(dadosDoHubDeTratamentos(guias));

/** O mesmo, para /sobre. */
export const dadosEstruturadosDoSobre = () => jsonLdSeguro(dadosDoSobre());

/** O mesmo, para /como-chegar. */
export const dadosEstruturadosDoComoChegar = () => jsonLdSeguro(dadosDoComoChegar());

/** O mesmo, para /urgencia-odontologica. */
export const dadosEstruturadosDaUrgencia = () => jsonLdSeguro(dadosDaUrgencia());
