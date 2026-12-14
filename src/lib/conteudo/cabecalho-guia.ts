import type { ConteudoPublicado } from "@/lib/biblioteca-descoberta";
import { CAMINHO_DO_TRATAMENTO_COM_ALINHADORES } from "@/lib/conteudo/indice-de-alinhadores";
import { metaDeIndexacao } from "@/lib/conteudo/indexacao";
import { NOME_DO_INDICE } from "@/lib/conteudo/resumo";
import {
  idPessoa,
  noMinimoDaClinica,
  noMinimoDoSite,
  registroComoIdentificador,
} from "@/lib/dadosEstruturados";
import { CLINICA, RESPONSAVEL_TECNICA as rt, SITE_URL } from "@/lib/jp";
import { jsonLdSeguro } from "@/lib/jsonLd";
import { descricaoEntre, metaImagemSocial, tituloDeArtigo } from "@/lib/seo";
export const alinhadores = CAMINHO_DO_TRATAMENTO_COM_ALINHADORES;
export function dadosDoGuia(caminho: string, conteudo: ConteudoPublicado) {
  const texto = conteudo.textos[0]!;
  const titulo = caminho === alinhadores ? "Alinhadores transparentes e Invisalign" : texto.titulo;
  const pai = caminho.startsWith("/conteudo/")
    ? { nome: NOME_DO_INDICE, href: "/conteudo" }
    : caminho.startsWith("/tratamentos/")
      ? { nome: "Tratamentos", href: "/tratamentos" }
      : null;
  const trilha = [
    { nome: "Início", href: "/" },
    ...(pai ? [pai] : []),
    { nome: titulo, href: caminho },
  ];
  const fontes = [
    ...new Set([
      ...conteudo.textos.flatMap((t) => t.fontes),
      ...conteudo.perguntas.flatMap((p) => p.fontes),
    ]),
  ];
  return { titulo, texto, trilha, fontes };
}

export function headDoGuia(caminho: string, conteudo: ConteudoPublicado) {
  const { titulo: nome, texto, trilha, fontes } = dadosDoGuia(caminho, conteudo);
  const url = SITE_URL + caminho;
  const titulo = tituloDeArtigo(nome);
  const descricao =
    caminho === alinhadores
      ? "A JP oferece Invisalign na Freguesia do Ó. Veja como planejar o uso dos alinhadores transparentes e quando falar com a equipe sobre o encaixe das placas."
      : conteudo.descricao && conteudo.descricao.length < 110
        ? descricaoEntre([conteudo.descricao, "Guia da JP Clínica Odontológica."])
        : descricaoEntre([conteudo.descricao ?? texto.introducao]);
  const pagina = {
    "@context": "https://schema.org",
    "@type":
      caminho.startsWith("/conteudo/") || caminho.startsWith("/tratamentos/")
        ? "MedicalWebPage"
        : "WebPage",
    "@id": url + "#pagina",
    url,
    name: nome,
    description: descricao,
    inLanguage: "pt-BR",
    isPartOf: noMinimoDoSite(),
    publisher: noMinimoDaClinica(),
    lastReviewed: conteudo.revisadoEm,
    reviewedBy: {
      "@type": "Person",
      "@id": idPessoa(rt.nome),
      name: rt.nome,
      identifier: registroComoIdentificador(rt.registro),
    },
    citation: fontes,
    ...(conteudo.video
      ? {
          video: {
            "@type": "VideoObject",
            "@id": url + "#video-do-guia",
            name: conteudo.video.titulo,
            description: conteudo.video.descricao,
            thumbnailUrl: SITE_URL + conteudo.video.poster,
            contentUrl: SITE_URL + conteudo.video.arquivo,
            uploadDate: conteudo.video.publicadoEm,
            duration: `PT${conteudo.video.duracao}S`,
            inLanguage: "pt-BR",
            transcript: conteudo.video.transcricao.join(" "),
          },
        }
      : {}),
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: trilha.map(({ nome, href }, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: nome,
        item: SITE_URL + href,
      })),
    },
    hasPart: {
      "@type": "FAQPage",
      "@id": url + "#duvidas",
      mainEntity: conteudo.perguntas.map((p) => ({
        "@type": "Question",
        name: p.pergunta,
        ...(p.id ? { url: url + "#" + p.id } : {}),
        acceptedAnswer: { "@type": "Answer", text: p.resposta },
      })),
    },
  };
  return {
    meta: [
      { title: titulo },
      { name: "description", content: descricao },
      ...metaDeIndexacao(caminho),
      { property: "og:title", content: titulo },
      { property: "og:description", content: descricao },
      { property: "og:url", content: url },
      { property: "og:type", content: "website" },
      ...metaImagemSocial({
        url: SITE_URL + "/og.png",
        largura: 1200,
        altura: 630,
        alt: "Marca da " + CLINICA.nome,
      }),
      { name: "twitter:title", content: titulo },
      { name: "twitter:description", content: descricao },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: [{ type: "application/ld+json", children: jsonLdSeguro(pagina) }],
  };
}
