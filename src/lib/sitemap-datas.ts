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
  "/": { lastmod: "2026-12-12", assinatura: "07fcea1aa2f5d2" },
  "/tratamentos": { lastmod: "2026-12-04", assinatura: "0e2f9056bc00f7" },
  "/tratamentos/limpeza-profilaxia": { lastmod: "2026-12-12", assinatura: "1c86f16e35204f" },
  "/tratamentos/clareamento-dental": { lastmod: "2026-12-05", assinatura: "0af5f02f0fb0d9" },
  "/tratamentos/restauracoes": { lastmod: "2026-12-12", assinatura: "0805558027ea7b" },
  "/tratamentos/implantes-dentarios": { lastmod: "2026-12-05", assinatura: "150933bf73fead" },
  "/tratamentos/proteses-dentarias": { lastmod: "2026-12-04", assinatura: "038a87501791b4" },
  "/tratamentos/ortodontia": { lastmod: "2026-12-04", assinatura: "000621438af604" },
  "/tratamentos/odontopediatria": { lastmod: "2026-12-04", assinatura: "193d76ea0beb9a" },
  "/tratamentos/harmonizacao-orofacial": { lastmod: "2026-12-04", assinatura: "19579f74ccbdb2" },
  "/sobre": { lastmod: "2026-12-04", assinatura: "03021b4cfd01cc" },
  "/como-chegar": { lastmod: "2026-12-05", assinatura: "1b7fc6fc2b6b5e" },
  "/urgencia-odontologica": { lastmod: "2026-12-04", assinatura: "02f490595eb0fc" },
  "/politica-de-privacidade": { lastmod: "2026-12-12", assinatura: "1cc304112c060a" },
};
