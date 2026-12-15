/**
 * DATA DA ÚLTIMA MUDANÇA DE CONTEÚDO DE CADA PÁGINA FIXA DO SITEMAP (04/12/2026).
 *
 * O `lastmod` só ajuda se for verdadeiro: o Google ignora a data de um site que
 * a muda sem mudar a página (ou que esquece de mudá-la). Por isso cada página
 * tem aqui a data E a `assinatura` do conteúdo que ela mostra (dados de jp.ts
 * mais o texto fixo dos componentes, sem classes CSS, imports e comentários).
 * sitemap.test.ts recalcula a assinatura: se o conteúdo mudou e a data não,
 * o teste falha e diz a assinatura nova. Quem mudar a página atualiza as duas
 * coisas juntas aqui. `npm run descoberta:gerar` reflete os registros nos
 * sitemaps públicos, como também fazem as etapas de desenvolvimento e build.
 *
 * A revisão clínica dos artigos vem de artigos.ts. As mudanças editoriais do
 * Olympus e as novas mídias têm registros próprios. /carreiras fica sem data
 * fixa porque as vagas são gerenciadas no painel de RH.
 */
export const DATAS_DO_SITEMAP: Readonly<Record<string, { lastmod: string; assinatura: string }>> = {
  "/": { lastmod: "2026-12-15", assinatura: "12f36587cf044a" },
  "/tratamentos": { lastmod: "2026-12-13", assinatura: "19cd5379be10e9" },
  "/tratamentos/limpeza-profilaxia": { lastmod: "2026-12-15", assinatura: "0deb1a944b0dda" },
  "/tratamentos/clareamento-dental": { lastmod: "2026-12-15", assinatura: "0b68e80bd7367b" },
  "/tratamentos/restauracoes": { lastmod: "2026-12-15", assinatura: "0515be1bd9810b" },
  "/tratamentos/implantes-dentarios": { lastmod: "2026-12-15", assinatura: "14ca8cb3c2cab7" },
  "/tratamentos/proteses-dentarias": { lastmod: "2026-12-15", assinatura: "0f7e7793fceab7" },
  "/tratamentos/ortodontia": { lastmod: "2026-12-15", assinatura: "0d6cee632f9a0e" },
  "/tratamentos/odontopediatria": { lastmod: "2026-12-15", assinatura: "19c37e8cbf73e4" },
  "/tratamentos/harmonizacao-orofacial": { lastmod: "2026-12-15", assinatura: "10b56797825afb" },
  "/sobre": { lastmod: "2026-12-15", assinatura: "06fbc0027fd48c" },
  "/como-chegar": { lastmod: "2026-12-15", assinatura: "0c73bf7fe14756" },
  "/convenios": { lastmod: "2026-12-13", assinatura: "0c0ff44c093d87" },
  "/duvidas": { lastmod: "2026-12-15", assinatura: "1d2b6ffa42aec0" },
  "/urgencia-odontologica": { lastmod: "2026-12-15", assinatura: "0107739c03236e" },
  "/politica-de-privacidade": { lastmod: "2026-12-13", assinatura: "0bb9c6312c6f74" },
};

/** Data de inclusão das mídias, separada da data da revisão clínica do guia. */
export const ATUALIZACAO_VISUAL_DOS_GUIAS = {
  "/tratamentos/alinhadores-transparentes": "2026-12-13",
  "/conteudo/avaliacao-e-planejamento-digital": "2026-12-13",
  "/conteudo/alimentacao-e-bebidas-com-alinhadores": "2026-12-13",
  "/conteudo/confeccao-e-acessorios": "2026-12-13",
} as const;

/**
 * Alterações publicadas pelo Olympus em descrições, links e perguntas frequentes.
 * Registre cada página afetada para que uma nova URL não herde a data de outra.
 * A data editorial não substitui a assinatura dos textos ou a revisão clínica.
 */
export const ATUALIZACOES_DO_OLYMPUS: Readonly<Record<string, string>> = {
  "/atendimento-acessivel": "2026-12-15",
  "/conteudo": "2026-12-15",
  "/conteudo/boca-seca-carie": "2026-12-15",
  "/conteudo/carie-no-dente-de-leite": "2026-12-15",
  "/conteudo/clareamento-caseiro-ou-no-consultorio": "2026-12-15",
  "/conteudo/como-saber-se-um-dentista-e-bom": "2026-12-15",
  "/conteudo/comparar-alinhadores-e-aparelhos": "2026-12-15",
  "/conteudo/cuidados-depois-do-implante-dentario": "2026-12-15",
  "/conteudo/dentadura-ou-protocolo": "2026-12-15",
  "/conteudo/dente-amarelado-e-clareamento": "2026-12-15",
  "/conteudo/dente-sensivel-ao-gelado": "2026-12-15",
  "/conteudo/dor-de-dente-a-noite": "2026-12-15",
  "/conteudo/dor-na-mandibula-dtm": "2026-12-15",
  "/conteudo/gengiva-sangrando": "2026-12-15",
  "/conteudo/gestante-no-dentista": "2026-12-15",
  "/conteudo/implante-dentario-como-funciona-e-dor": "2026-12-15",
  "/conteudo/mau-halito-gengiva": "2026-12-15",
  "/conteudo/quanto-custa-implante-dentario": "2026-12-15",
  "/conteudo/ranger-os-dentes-bruxismo": "2026-12-15",
  "/conteudo/retracao-gengival-tem-tratamento": "2026-12-15",
  "/conteudo/siso-precisa-extrair": "2026-12-15",
  "/conteudo/tratamento-de-canal": "2026-12-15",
  "/tratamentos/alinhadores-transparentes": "2026-12-15",
  "/tratamentos/atendimento-a-idosos": "2026-12-15",
  "/tratamentos/clinica-geral": "2026-12-15",
  "/tratamentos/dtm": "2026-12-15",
  "/tratamentos/endodontia": "2026-12-15",
  "/tratamentos/facetas": "2026-12-15",
  "/tratamentos/periodontia": "2026-12-15",
};
