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
  "/": { lastmod: "2026-12-04", assinatura: "0be2cea0004ffb" },
  "/tratamentos": { lastmod: "2026-12-04", assinatura: "08b0666780b8c2" },
  "/tratamentos/limpeza-profilaxia": { lastmod: "2026-12-04", assinatura: "05fa46a0273b7f" },
  "/tratamentos/clareamento-dental": { lastmod: "2026-12-04", assinatura: "0fad26846d2459" },
  "/tratamentos/restauracoes": { lastmod: "2026-12-04", assinatura: "0a9c6a8d1572bd" },
  "/tratamentos/implantes-dentarios": { lastmod: "2026-12-04", assinatura: "1b75ace8d077e8" },
  "/tratamentos/proteses-dentarias": { lastmod: "2026-12-04", assinatura: "07262f9cdbc419" },
  "/tratamentos/ortodontia": { lastmod: "2026-12-04", assinatura: "169c435c731d25" },
  "/tratamentos/odontopediatria": { lastmod: "2026-12-04", assinatura: "0647899e8f43ee" },
  "/tratamentos/harmonizacao-orofacial": { lastmod: "2026-12-04", assinatura: "0e60d1c6b8e362" },
  "/sobre": { lastmod: "2026-12-04", assinatura: "0f437e58d242dc" },
  "/como-chegar": { lastmod: "2026-12-04", assinatura: "0e65ce7b377b1f" },
  "/politica-de-privacidade": { lastmod: "2026-12-04", assinatura: "15c79554dc49f7" },
};
