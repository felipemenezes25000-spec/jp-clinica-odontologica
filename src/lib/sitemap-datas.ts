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
 * Ficam de fora os artigos (a data é o `revisadoEm` da aprovação da RT,
 * artigos.ts) e /carreiras, cujas vagas nascem e morrem no painel de RH: um
 * lastmod fixo neste arquivo mentiria no dia em que uma vaga fosse publicada.
 */
export const DATAS_DO_SITEMAP: Readonly<Record<string, { lastmod: string; assinatura: string }>> = {
  "/": { lastmod: "2026-12-12", assinatura: "02201dd5dad38c" },
  "/tratamentos": { lastmod: "2026-12-12", assinatura: "044885eacdf24d" },
  "/tratamentos/limpeza-profilaxia": { lastmod: "2026-12-12", assinatura: "0bab90f6943acf" },
  "/tratamentos/clareamento-dental": { lastmod: "2026-12-12", assinatura: "0cfa2065a11173" },
  "/tratamentos/restauracoes": { lastmod: "2026-12-12", assinatura: "02963c218bef16" },
  "/tratamentos/implantes-dentarios": { lastmod: "2026-12-12", assinatura: "00e46bafd6d233" },
  "/tratamentos/proteses-dentarias": { lastmod: "2026-12-12", assinatura: "0e659c46a1c155" },
  "/tratamentos/ortodontia": { lastmod: "2026-12-12", assinatura: "156f5078f6c1fd" },
  "/tratamentos/odontopediatria": { lastmod: "2026-12-12", assinatura: "0b433f07ebbd21" },
  "/tratamentos/harmonizacao-orofacial": { lastmod: "2026-12-12", assinatura: "07ead4657dc248" },
  "/sobre": { lastmod: "2026-12-12", assinatura: "05e252d1fa527b" },
  "/como-chegar": { lastmod: "2026-12-12", assinatura: "11b521a317e629" },
  "/urgencia-odontologica": { lastmod: "2026-12-12", assinatura: "0b1f93ccac52a4" },
  "/politica-de-privacidade": { lastmod: "2026-12-12", assinatura: "1b2b3aff8656ae" },
};
