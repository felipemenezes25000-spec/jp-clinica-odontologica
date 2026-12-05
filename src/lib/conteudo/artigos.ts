import { EQUIPE, RESPONSAVEL_TECNICA, TRATAMENTOS, ehDentista } from "@/lib/jp";

import { dadosDoArtigo } from "./dados-do-artigo";
import { dadosDoIndice } from "./dados-do-indice";
import { aprovacaoVigente, artigosPublicaveis, publicarTexto } from "./publicacao";
import { RASCUNHOS } from "./rascunhos";
import { NOME_DO_INDICE, resumoDoArtigo } from "./resumo";

/*
 * Compatibilidade: o nome do índice, o resumo, a regra de publicação e o
 * JSON-LD moram em módulos leves (resumo.ts, publicacao.ts, dados-do-indice.ts,
 * dados-do-artigo.ts) para o JavaScript das páginas não carregar o corpo dos
 * artigos; a página de um artigo baixa só o texto dela (carregar-artigo.ts).
 * Este arquivo importa TODOS os textos: fica para o servidor, os testes e os
 * scripts. Quem já importava daqui continua funcionando.
 */
export {
  NOME_DO_INDICE,
  aprovacaoVigente,
  artigosPublicaveis,
  dadosDoArtigo,
  dadosDoIndice,
  publicarTexto,
  resumoDoArtigo,
};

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

/** PUBLICADOS — e nada além deles chega a rota, sitemap, llms.txt ou JSON-LD. */
export const ARTIGOS: readonly Artigo[] = artigosPublicaveis(RASCUNHOS);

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
