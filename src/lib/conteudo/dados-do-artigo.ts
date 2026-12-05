import {
  ID_CLINICA,
  idPessoa,
  noMinimoDaClinica,
  noMinimoDoSite,
  registroComoIdentificador,
} from "@/lib/dadosEstruturados";
import { EQUIPE, RESPONSAVEL_TECNICA, SITE_URL } from "@/lib/jp";

import type { Artigo } from "./artigos";
import { NOME_DO_INDICE } from "./resumo";

/*
 * JSON-LD DE UM ARTIGO — módulo leve, sem os textos. O loader da rota
 * /conteudo/$slug o importa junto com o texto daquele artigo; artigos.ts o
 * reexporta para o servidor, os testes e os scripts.
 */
const PESSOAS = [RESPONSAVEL_TECNICA, ...EQUIPE];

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
