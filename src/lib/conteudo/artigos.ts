import { idPessoa } from "@/lib/dadosEstruturados";
import { EQUIPE, RESPONSAVEL_TECNICA, SITE_URL, ehDentista } from "@/lib/jp";

/**
 * BIBLIOTECA EDITORIAL — o contrato de um artigo clínico.
 *
 * Está vazia de propósito: nenhum texto clínico entra no ar sem um dentista da
 * equipe ter revisado e aprovado. O contrato existe para que, no dia em que o
 * primeiro artigo chegar, ele já nasça com autor, revisor, datas e fontes — e
 * para que a validação abaixo impeça o atalho de publicar sem isso.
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
  /** Nome exatamente como em jp.ts (EQUIPE ou RESPONSAVEL_TECNICA). */
  autor: string;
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

export const ARTIGOS: readonly Artigo[] = [];

const PESSOAS = [RESPONSAVEL_TECNICA, ...EQUIPE];
const DATA = /^\d{4}-\d{2}-\d{2}$/u;
const PROIBIDO = /garant|sem dor|indolor|100\s?%|definitiv|o melhor|a melhor|resultado imediato/iu;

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
  if (!PESSOAS.some((p) => p.nome === a.autor) && a.autor !== externo?.nome)
    erros.push("autor precisa ser da equipe ou a própria revisora");

  if (!DATA.test(a.publicadoEm) || !DATA.test(a.revisadoEm)) erros.push("datas em AAAA-MM-DD");
  else {
    if (a.revisadoEm < a.publicadoEm) erros.push("revisão antes da publicação");
    if (new Date(a.revisadoEm) > hoje) erros.push("revisão no futuro");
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
  return { "@id": idPessoa(nome) };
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
    isPartOf: { "@id": `${SITE_URL}/#site` },
    publisher: { "@id": `${SITE_URL}/#clinica` },
    author: pessoaDoArtigo(a, a.autor),
    reviewedBy: pessoaDoArtigo(a, a.revisor),
    datePublished: a.publicadoEm,
    lastReviewed: a.revisadoEm,
    citation: a.referencias.map((r) => ({ "@type": "CreativeWork", name: r.titulo, url: r.url })),
  };
}
