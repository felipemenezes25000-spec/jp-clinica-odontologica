import {
  ID_CLINICA,
  idPessoa,
  noMinimoDaClinica,
  noMinimoDoSite,
  registroComoIdentificador,
} from "@/lib/dadosEstruturados";
import { EQUIPE, RESPONSAVEL_TECNICA, SITE_URL, TRATAMENTOS, ehDentista } from "@/lib/jp";

import { APROVACOES, type Aprovacao } from "./aprovacoes";
import { RASCUNHOS, type Rascunho } from "./rascunhos";
import { versaoDoTexto } from "./versao";

/**
 * BIBLIOTECA EDITORIAL — o contrato de um artigo clínico.
 *
 * Nenhum texto clínico entra no ar sem uma cirurgiã-dentista ter aprovado
 * AQUELA versão dele: rascunhos.ts guarda os textos, aprovacoes.ts guarda quem
 * aprovou qual versão, e `ARTIGOS` publica só o cruzamento. A validação abaixo
 * impede ainda o atalho de publicar sem revisor, datas ou fontes.
 *
 * Fluxo: docs/auditoria/AUTORIDADE-CLINICA.md.
 */
export type Referencia = {
  titulo: string;
  url: string;
  /** "CFO", "Ministério da Saúde", "PubMed — revisão sistemática"… */
  fonte: string;
};

export type Artigo = {
  slug: string;
  /** A pergunta real do paciente, como ele faria. */
  pergunta: string;
  /** 2–3 frases que respondem sozinhas, sem depender do resto da página. */
  respostaDireta: string;
  secoes: { titulo: string; texto: string }[];
  /** Quando procurar avaliação — obrigatório. */
  quandoProcurarAvaliacao: string;
  /** Limitações e o que o texto não substitui — obrigatório. */
  limitacoes: string;
  perguntasRelacionadas: string[];
  referencias: Referencia[];
  /**
   * Quem ESCREVEU, se for uma pessoa da equipe. Ausente quando o texto foi
   * redigido pela clínica e só aprovado por um dentista — aí a autoria no
   * JSON-LD é da organização, e o dentista aparece como revisor, que é o que
   * ele de fato fez.
   */
  autor?: string;
  /** Dentista com CRO que APROVOU o texto. Nome exatamente como em jp.ts. */
  revisor: string;
  /**
   * Revisora de FORA da equipe da clínica — cirurgiã-dentista que aprovou o
   * texto por escrito. Quando presente, `revisor` deve ser o mesmo nome.
   * Registro no formato "CRO-SP 12345". Não entra como funcionária da clínica
   * no grafo: aparece só como revisora daquele artigo.
   */
  revisorExterno?: { nome: string; registro: string };
  /** ISO AAAA-MM-DD. */
  publicadoEm: string;
  revisadoEm: string;
  /** Tratamento com página a que o artigo leva. */
  tratamentoRelacionado?: string;
};

/**
 * Aprovação cuja versão confere com o texto ATUAL do rascunho, ou nada.
 * Linhas antigas do registro (versões anteriores) não publicam o texto novo.
 */
export function aprovacaoVigente(
  r: Rascunho,
  aprovacoes: readonly Aprovacao[] = APROVACOES,
): Aprovacao | undefined {
  const versao = versaoDoTexto(r);
  return aprovacoes
    .filter((a) => a.slug === r.slug && a.versao === versao)
    .sort((a, b) => b.aprovadoEm.localeCompare(a.aprovadoEm))[0];
}

/**
 * O cruzamento que publica: só rascunho com aprovação da versão atual. O
 * texto foi redigido pela clínica; por isso não há `autor` pessoa — a autoria
 * é da organização e a dentista que aprovou consta como revisora.
 */
export function artigosPublicaveis(
  rascunhos: readonly Rascunho[],
  aprovacoes: readonly Aprovacao[] = APROVACOES,
): Artigo[] {
  return rascunhos.flatMap((r) => {
    const ap = aprovacaoVigente(r, aprovacoes);
    if (ap === undefined) return [];
    return [
      {
        ...r,
        revisor: ap.revisor,
        ...(ap.externa ? { revisorExterno: { nome: ap.revisor, registro: ap.registro } } : {}),
        publicadoEm: ap.publicadoEm,
        revisadoEm: ap.aprovadoEm,
      },
    ];
  });
}

/** PUBLICADOS — e nada além deles chega a rota, sitemap, llms.txt ou JSON-LD. */
export const ARTIGOS: readonly Artigo[] = artigosPublicaveis(RASCUNHOS);

/** Começo da resposta direta com pelo menos 60 caracteres ("Não." sozinho não resume nada), até 150. */
export function resumoDoArtigo(a: Artigo): string {
  let r = "";
  for (const fr of a.respostaDireta.split(/(?<=\.)\s+/u)) {
    r = r ? `${r} ${fr}` : fr;
    if (r.length >= 60) break;
  }
  return r.length <= 150 ? r : `${r.slice(0, r.lastIndexOf(" ", 147))}…`;
}

/**
 * O nome do índice, UM só: o H1 de /conteudo, a trilha visível, o breadcrumb do
 * artigo e o do índice leem esta constante. Antes o JSON-LD dizia "Dúvidas sobre
 * saúde bucal" e a tela "Dúvidas de saúde bucal" — marcação que não bate com o
 * que o leitor vê.
 */
export const NOME_DO_INDICE = "Dúvidas de saúde bucal";

export const artigoPorSlug = (slug: string) => ARTIGOS.find((a) => a.slug === slug);

const PESSOAS = [RESPONSAVEL_TECNICA, ...EQUIPE];
const DATA = /^\d{4}-\d{2}-\d{2}$/u;
const PROIBIDO = /garant|sem dor|indolor|100\s?%|definitiv|o melhor|a melhor|resultado imediato/iu;

/**
 * A data de HOJE como a clínica a vive (São Paulo), no formato AAAA-MM-DD.
 *
 * Comparar `new Date("2026-12-03")` (meia-noite UTC) com `new Date()` erra por
 * até três horas: às 22h de 02/12 em São Paulo já são 01h de 03/12 em UTC, e uma
 * revisão datada de 03/12 pareceria "do passado" quando ainda é futura (e o
 * inverso, em servidor com outro fuso). Como as datas do artigo são só o dia,
 * compara-se texto AAAA-MM-DD no mesmo fuso e a conversão some.
 */
export function hojeEmSaoPaulo(agora = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
}

/** Devolve a lista de problemas; vazia quando o artigo pode ir ao ar. */
export function validarArtigo(a: Artigo, hoje = new Date()): string[] {
  const erros: string[] = [];
  if (!/^[a-z0-9-]+$/u.test(a.slug)) erros.push("slug inválido");
  if (!a.pergunta.trim().endsWith("?")) erros.push("pergunta deve ser uma pergunta");
  if (a.respostaDireta.length < 80 || a.respostaDireta.length > 500)
    erros.push("respostaDireta deve ter entre 80 e 500 caracteres");
  if (a.secoes.length < 2) erros.push("pelo menos duas seções de explicação");
  if (!a.quandoProcurarAvaliacao.trim()) erros.push("falta quando procurar avaliação");
  if (!a.limitacoes.trim()) erros.push("falta limitações");
  if (a.referencias.length < 2) erros.push("pelo menos duas referências");
  for (const r of a.referencias)
    if (!/^https:\/\//u.test(r.url)) erros.push(`referência sem https: ${r.titulo}`);

  const externo = a.revisorExterno;
  if (externo !== undefined) {
    if (externo.nome !== a.revisor) erros.push("revisorExterno.nome deve ser igual a revisor");
    if (!/^CRO-?[A-Z]{2}\s?[\d.]+$/u.test(externo.registro))
      erros.push("registro do revisor externo inválido");
  } else {
    const revisor = PESSOAS.find((p) => p.nome === a.revisor);
    if (revisor === undefined || !ehDentista(revisor))
      erros.push("revisor precisa ser dentista com CRO da equipe");
  }
  if (
    a.autor !== undefined &&
    !PESSOAS.some((p) => p.nome === a.autor) &&
    a.autor !== externo?.nome
  )
    erros.push("autor precisa ser da equipe ou a própria revisora");

  if (
    a.tratamentoRelacionado !== undefined &&
    !TRATAMENTOS.some((t) => t.slug === a.tratamentoRelacionado)
  )
    erros.push(`tratamentoRelacionado não é um tratamento do site: ${a.tratamentoRelacionado}`);

  if (!DATA.test(a.publicadoEm) || !DATA.test(a.revisadoEm)) erros.push("datas em AAAA-MM-DD");
  else {
    const hojeSp = hojeEmSaoPaulo(hoje);
    if (a.revisadoEm < a.publicadoEm) erros.push("revisão antes da publicação");
    if (a.publicadoEm > hojeSp) erros.push("publicação no futuro");
    if (a.revisadoEm > hojeSp) erros.push("revisão no futuro");
  }

  const corpo = [a.respostaDireta, ...a.secoes.map((s) => s.texto)].join(" ");
  const achado = PROIBIDO.exec(corpo);
  if (achado) erros.push(`linguagem vedada (Res. CFO 196/2019): "${achado[0]}"`);
  return erros;
}

function pessoaDoArtigo(a: Artigo, nome: string) {
  const externo = a.revisorExterno;
  if (externo !== undefined && externo.nome === nome) {
    const [conselho = externo.registro, ...resto] = externo.registro.split(/\s+/u);
    return {
      "@type": "Person",
      "@id": idPessoa(nome),
      name: nome,
      jobTitle: "Cirurgiã-dentista",
      identifier: { "@type": "PropertyValue", propertyID: conselho, value: resto.join(" ") },
    };
  }
  /*
   * Revisor/autor interno: o mesmo @id da home, e o nó mínimo definido AQUI
   * (nome, papel, registro e a clínica), porque quem lê só esta URL não tem a
   * home para resolver um "@id" solto. Os dados vêm da mesma fonte da home
   * (RESPONSAVEL_TECNICA / EQUIPE); nada de sameAs, foto ou credencial.
   */
  const pessoa = PESSOAS.find((p) => p.nome === nome);
  return {
    "@type": "Person",
    "@id": idPessoa(nome),
    name: nome,
    ...(pessoa?.papel ? { jobTitle: pessoa.papel } : {}),
    ...(pessoa?.registro ? { identifier: registroComoIdentificador(pessoa.registro) } : {}),
    worksFor: { "@id": ID_CLINICA },
  };
}

/** JSON-LD do artigo: só existe para artigo válido, e o revisor é um #pessoa-*. */
export function dadosDoArtigo(a: Artigo) {
  const url = `${SITE_URL}/conteudo/${a.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "MedicalWebPage",
    "@id": `${url}#pagina`,
    url,
    name: a.pergunta,
    description: a.respostaDireta,
    inLanguage: "pt-BR",
    isPartOf: noMinimoDoSite(),
    /*
     * A clínica entra como nó (nome, telefone, endereço), e não só como
     * referência "@id": a página do artigo não carrega o nó completo da home,
     * e um "@id" solto não resolve para quem lê só esta URL (SEOL-03).
     */
    publisher: noMinimoDaClinica(),
    author: a.autor !== undefined ? pessoaDoArtigo(a, a.autor) : noMinimoDaClinica(),
    reviewedBy: pessoaDoArtigo(a, a.revisor),
    datePublished: a.publicadoEm,
    // dateModified é o campo de frescor que buscadores e IAs mais leem; aqui
    // ele é a data da última revisão aprovada pela RT, nunca "hoje".
    dateModified: a.revisadoEm,
    lastReviewed: a.revisadoEm,
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: `${SITE_URL}/` },
        {
          "@type": "ListItem",
          position: 2,
          name: NOME_DO_INDICE,
          item: `${SITE_URL}/conteudo`,
        },
        { "@type": "ListItem", position: 3, name: a.pergunta, item: url },
      ],
    },
    citation: a.referencias.map((r) => ({ "@type": "CreativeWork", name: r.titulo, url: r.url })),
  };
}

/**
 * JSON-LD do índice /conteudo: CollectionPage com a lista dos artigos
 * PUBLICADOS (a mesma `ARTIGOS` do sitemap) e o breadcrumb.
 */
export function dadosDoIndice(artigos: readonly Artigo[] = ARTIGOS) {
  const url = `${SITE_URL}/conteudo`;
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#pagina`,
    url,
    name: NOME_DO_INDICE,
    inLanguage: "pt-BR",
    isPartOf: noMinimoDoSite(),
    publisher: noMinimoDaClinica(),
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: NOME_DO_INDICE, item: url },
      ],
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: artigos.length,
      itemListElement: artigos.map((a, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: a.pergunta,
        url: `${SITE_URL}/conteudo/${a.slug}`,
      })),
    },
  };
}
