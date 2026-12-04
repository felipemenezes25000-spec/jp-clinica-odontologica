/**
 * DATA DA ÚLTIMA MUDANÇA DE CONTEÚDO DE CADA PÁGINA FIXA DO SITEMAP (04/12/2026).
 *
 * O `lastmod` só ajuda se for verdadeiro: o Google ignora a data de um site que
 * a muda sem mudar a página (ou que esquece de mudá-la). Por isso cada página
 * tem aqui a data E a `assinatura` do conteúdo que ela mostra (dados de jp.ts
 * mais o texto fixo dos componentes, sem classes CSS, imports e comentários).
 * sitemap.test.ts recalcula a assinatura: se o conteúdo mudou e a data não,
 * o teste falha e diz a assinatura nova. Quem mudar a página atualiza as duas
 * coisas juntas, com a data do dia, aqui e em public/sitemap.xml.
 *
 * Ficam de fora os artigos (a data é o `revisadoEm` da aprovação da RT,
 * artigos.ts) e /carreiras, cujas vagas nascem e morrem no painel de RH: um
 * lastmod fixo neste arquivo mentiria no dia em que uma vaga fosse publicada.
 */
export const DATAS_DO_SITEMAP: Readonly<Record<string, { lastmod: string; assinatura: string }>> = {
  "/": { lastmod: "2026-12-04", assinatura: "138bf1b852ae0c" },
  "/tratamentos": { lastmod: "2026-12-04", assinatura: "0f78c478e29cea" },
  "/tratamentos/limpeza-profilaxia": { lastmod: "2026-12-04", assinatura: "13ecfa301f2280" },
  "/tratamentos/clareamento-dental": { lastmod: "2026-12-04", assinatura: "189819d122ab46" },
  "/tratamentos/restauracoes": { lastmod: "2026-12-04", assinatura: "1f9fec8eca80cb" },
  "/tratamentos/implantes-dentarios": { lastmod: "2026-12-04", assinatura: "1dfe124aa1c40d" },
  "/tratamentos/proteses-dentarias": { lastmod: "2026-12-04", assinatura: "116ff4573d5884" },
  "/tratamentos/ortodontia": { lastmod: "2026-12-04", assinatura: "134baecb1012be" },
  "/tratamentos/odontopediatria": { lastmod: "2026-12-04", assinatura: "1277481e6ee2de" },
  "/tratamentos/harmonizacao-orofacial": { lastmod: "2026-12-04", assinatura: "065c70773a5df1" },
  "/como-chegar": { lastmod: "2026-12-04", assinatura: "1b6a6dae826d1b" },
  "/politica-de-privacidade": { lastmod: "2026-12-04", assinatura: "0672963f3afd2e" },
};
