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
  "/": { lastmod: "2026-12-04", assinatura: "0b76964a1e58a0" },
  "/tratamentos": { lastmod: "2026-12-04", assinatura: "0f78c478e29cea" },
  "/tratamentos/limpeza-profilaxia": { lastmod: "2026-12-04", assinatura: "0de60fa16e9fb2" },
  "/tratamentos/clareamento-dental": { lastmod: "2026-12-04", assinatura: "10163a336ff1b0" },
  "/tratamentos/restauracoes": { lastmod: "2026-12-04", assinatura: "1311773ecd921a" },
  "/tratamentos/implantes-dentarios": { lastmod: "2026-12-04", assinatura: "062d34067561b4" },
  "/tratamentos/proteses-dentarias": { lastmod: "2026-12-04", assinatura: "0614ed4f81a81d" },
  "/tratamentos/ortodontia": { lastmod: "2026-12-04", assinatura: "0399edf25cdae6" },
  "/tratamentos/odontopediatria": { lastmod: "2026-12-04", assinatura: "193fbeb72c3a5a" },
  "/tratamentos/harmonizacao-orofacial": { lastmod: "2026-12-04", assinatura: "07bc4f6308e93b" },
  "/como-chegar": { lastmod: "2026-12-04", assinatura: "1b6a6dae826d1b" },
  "/politica-de-privacidade": { lastmod: "2026-12-04", assinatura: "0672963f3afd2e" },
};
