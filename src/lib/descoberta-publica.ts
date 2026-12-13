import { ARTIGOS, type Artigo } from "./conteudo/artigos";
import { DESTINOS_COMPLEMENTARES_PUBLICADOS } from "./conteudo/destinos-complementares";
import { SITE_URL, TRATAMENTOS } from "./jp";
import { DATAS_DO_SITEMAP } from "./sitemap-datas";

/** Páginas institucionais publicadas. Os detalhes de vagas são dinâmicos. */
const PAGINAS_FIXAS = [
  { caminho: "/", titulo: "Início" },
  { caminho: "/tratamentos", titulo: "Tratamentos (índice)" },
  { caminho: "/sobre", titulo: "Sobre a clínica (história, equipe, responsável técnica)" },
  { caminho: "/como-chegar", titulo: "Como chegar" },
  { caminho: "/urgencia-odontologica", titulo: "Urgência odontológica (horário e contato)" },
  { caminho: "/politica-de-privacidade", titulo: "Política de privacidade" },
  { caminho: "/carreiras", titulo: "Vagas" },
];

const INDICE_ARTIGOS = { caminho: "/conteudo", titulo: "Dúvidas de saúde bucal (índice)" };

export function paginasDeNavegacao(artigos: readonly Artigo[]) {
  return [
    ...PAGINAS_FIXAS,
    ...DESTINOS_COMPLEMENTARES_PUBLICADOS,
    ...(artigos.length > 0 ? [INDICE_ARTIGOS] : []),
  ];
}

/** As rotas de página usam estas mesmas coleções de tratamentos e de artigos aprovados. */
export function gerarSitemaps(artigos: readonly Artigo[] = ARTIGOS): {
  xml: string;
  texto: string;
} {
  const entradas: { caminho: string; lastmod?: string }[] = [];
  for (const caminho of [
    ...PAGINAS_FIXAS.map((pagina) => pagina.caminho),
    ...TRATAMENTOS.map((tratamento) => `/tratamentos/${tratamento.slug}`),
  ]) {
    if (caminho === "/carreiras") {
      entradas.push({ caminho });
      continue;
    }
    const registro = DATAS_DO_SITEMAP[caminho];
    if (!registro) throw new Error(`Falta registrar a data da página pública ${caminho}.`);
    entradas.push({ caminho, lastmod: registro.lastmod });
  }

  for (const { caminho, revisadoEm } of DESTINOS_COMPLEMENTARES_PUBLICADOS) {
    entradas.push({ caminho, lastmod: revisadoEm });
  }
  if (artigos.length > 0) {
    const maisRecente = artigos.reduce(
      (data, a) => (a.revisadoEm > data ? a.revisadoEm : data),
      "",
    );
    entradas.push({ caminho: INDICE_ARTIGOS.caminho, lastmod: maisRecente });
    for (const a of artigos)
      entradas.push({ caminho: `/conteudo/${a.slug}`, lastmod: a.revisadoEm });
  }

  const urls = entradas.map(({ caminho }) => SITE_URL + caminho);
  if (new Set(urls).size !== urls.length)
    throw new Error("O catálogo público contém URL repetida.");
  const elementos = entradas.map(({ caminho, lastmod }) => {
    if (!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/u.test(caminho)) {
      throw new Error(`Caminho canônico inválido: ${caminho}`);
    }
    return `  <url><loc>${SITE_URL}${caminho}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`;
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
