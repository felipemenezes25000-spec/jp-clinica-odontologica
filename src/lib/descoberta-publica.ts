import { ARTIGOS, type Artigo } from "./conteudo/artigos";
import type { DestinoComplementarPublicado } from "./conteudo/destinos-complementares";
import { DESTINOS_PUBLICADOS } from "./conteudo/destinos-publicados";
import { bibliotecaPublicada } from "./biblioteca-descoberta";
import { GUIAS_DE_TRATAMENTOS_PUBLICADOS } from "./conteudo/indice-de-guias-de-tratamentos";
import { GUIAS_CLINICOS_PUBLICADOS } from "./conteudo/indice-de-guias-clinicos";
import { paginaIndexavel } from "./conteudo/indexacao";
import { SITE_URL, TRATAMENTOS } from "./jp";
import { ATUALIZACAO_VISUAL_DOS_GUIAS, DATAS_DO_SITEMAP } from "./sitemap-datas";

/** Páginas institucionais publicadas. Os detalhes de vagas são dinâmicos. */
const PAGINAS_FIXAS = [
  { caminho: "/", titulo: "Início" },
  { caminho: "/tratamentos", titulo: "Tratamentos (índice)" },
  { caminho: "/sobre", titulo: "Sobre a clínica (história, equipe, responsável técnica)" },
  { caminho: "/como-chegar", titulo: "Como chegar" },
  { caminho: "/convenios", titulo: "Convênios odontológicos" },
  { caminho: "/duvidas", titulo: "Perguntas frequentes sobre a clínica" },
  { caminho: "/urgencia-odontologica", titulo: "Urgência odontológica (horário e contato)" },
  { caminho: "/politica-de-privacidade", titulo: "Política de privacidade" },
  { caminho: "/carreiras", titulo: "Vagas" },
];

const INDICE_ARTIGOS = { caminho: "/conteudo", titulo: "Dúvidas de saúde bucal (índice)" };

/** Estas landings já têm outra URL canônica no catálogo de tratamentos. */
export const LANDINGS_DE_ANUNCIO = [
  "implante-dentario",
  "clareamento-dental",
  "limpeza-dental",
  "ortodontia",
  "odontopediatria",
  "protese-dentaria",
  "restauracao-dentaria",
  "harmonizacao-facial",
];
const caminhosDeAnuncio = new Set(LANDINGS_DE_ANUNCIO.map((slug) => `/${slug}`));
const interno =
  /^\/(?:rh|crc[\w-]*|api|admin|login|trabalhe-conosco|docs|content-review|seo-aeo-geo|preview|rascunhos)(?:\/|$)/u;

export function paginasDeNavegacao(
  artigos: readonly Artigo[],
  complementares: readonly DestinoComplementarPublicado[] = DESTINOS_PUBLICADOS,
) {
  for (const { caminho } of complementares) {
    if (interno.test(caminho) || caminhosDeAnuncio.has(caminho)) {
      throw new Error(`Destino complementar fora do catálogo público: ${caminho}`);
    }
  }
  const temGuias = complementares.some(({ caminho }) => caminho.startsWith("/conteudo/"));
  return [
    ...PAGINAS_FIXAS,
    ...complementares,
    ...(artigos.length > 0 || temGuias ? [INDICE_ARTIGOS] : []),
  ];
}

/** As rotas de página usam estas mesmas coleções de tratamentos e de artigos aprovados. */
export function paginasCanonicas(
  artigos: readonly Artigo[] = ARTIGOS,
  complementares: readonly DestinoComplementarPublicado[] = DESTINOS_PUBLICADOS,
) {
  return [
    ...paginasDeNavegacao(artigos, complementares),
    ...TRATAMENTOS.map((t) => ({ caminho: `/tratamentos/${t.slug}`, titulo: t.titulo })),
    ...artigos.map((a) => ({ caminho: `/conteudo/${a.slug}`, titulo: a.pergunta })),
  ];
}

export function gerarSitemaps(
  artigos: readonly Artigo[] = ARTIGOS,
  complementares: readonly DestinoComplementarPublicado[] = DESTINOS_PUBLICADOS,
): { xml: string; texto: string } {
  // Página com `noindex` fica fora do sitemap (conteudo/indexacao.ts).
  const paginas = paginasCanonicas(artigos, complementares).filter(({ caminho }) =>
    paginaIndexavel(caminho),
  );
  const urls = paginas.map(({ caminho }) => SITE_URL + caminho);
  if (new Set(urls).size !== urls.length)
    throw new Error("O catálogo público contém URL repetida.");
  const datas = new Map(Object.entries(DATAS_DO_SITEMAP).map(([c, d]) => [c, d.lastmod]));
  for (const { caminho, revisadoEm } of complementares) datas.set(caminho, revisadoEm);
  const guiasComTratamento = [
    ...GUIAS_DE_TRATAMENTOS_PUBLICADOS.map((guia) => ({
      caminho: guia.caminho,
      pai: `/tratamentos/${guia.tratamento}`,
      revisadoEm: guia.revisadoEm,
    })),
    ...GUIAS_CLINICOS_PUBLICADOS.map((guia) => ({
      caminho: guia.caminho,
      pai: guia.tema.caminho,
      revisadoEm: guia.revisadoEm,
    })),
  ];
  for (const guia of guiasComTratamento) {
    if (!complementares.some(({ caminho }) => caminho === guia.caminho)) continue;
    const atualizadoEm = datas.get(guia.pai);
    if (atualizadoEm && atualizadoEm < guia.revisadoEm) {
      datas.set(guia.pai, guia.revisadoEm);
    }
  }
  for (const a of artigos) datas.set(`/conteudo/${a.slug}`, a.revisadoEm);
  for (const [caminho, atualizadoEm] of Object.entries(ATUALIZACAO_VISUAL_DOS_GUIAS)) {
    const revisadoEm = datas.get(caminho);
    if (revisadoEm && atualizadoEm > revisadoEm) datas.set(caminho, atualizadoEm);
  }
  const revisoesDoIndice = [...datas.entries()]
    .filter(([c]) => c.startsWith("/conteudo/"))
    .map(([, d]) => d);
  const revisaoDoIndice = revisoesDoIndice.sort().at(-1);
  if (revisaoDoIndice) datas.set(INDICE_ARTIGOS.caminho, revisaoDoIndice);

  const elementos = paginas.map(({ caminho }) => {
    if (!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/u.test(caminho)) {
      throw new Error(`Caminho canônico inválido: ${caminho}`);
    }
    const loc = `<loc>${SITE_URL}${caminho}</loc>`;
    if (caminho === "/carreiras") return `  <url>${loc}</url>`;
    const data = datas.get(caminho);
    if (!data) throw new Error(`Falta registrar a data da página pública ${caminho}.`);
    const revisao = bibliotecaPublicada[caminho]?.revisadoEm;
    const lastmod = revisao && revisao > data ? revisao : data;
    if (!/^\d{4}-\d{2}-\d{2}$/u.test(lastmod)) {
      throw new Error(`Data de revisão inválida na página pública ${caminho}.`);
    }
    return `  <url>${loc}<lastmod>${lastmod}</lastmod></url>`;
  });
  return {
    xml: [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...elementos,
      "</urlset>",
      "",
    ].join("\n"),
    texto: `${urls.join("\n")}\n`,
  };
}
