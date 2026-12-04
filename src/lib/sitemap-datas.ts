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
  "/": { lastmod: "2026-12-04", assinatura: "1f6938e8342c56" },
  "/tratamentos": { lastmod: "2026-12-04", assinatura: "06546a37888755" },
  "/tratamentos/limpeza-profilaxia": { lastmod: "2026-12-04", assinatura: "115fcada05227e" },
  "/tratamentos/clareamento-dental": { lastmod: "2026-12-04", assinatura: "0b6bfe8fd5342d" },
  "/tratamentos/restauracoes": { lastmod: "2026-12-04", assinatura: "18691ccac63c0e" },
  "/tratamentos/implantes-dentarios": { lastmod: "2026-12-04", assinatura: "1b44b62abbee50" },
  "/tratamentos/proteses-dentarias": { lastmod: "2026-12-04", assinatura: "088bda70484679" },
  "/tratamentos/ortodontia": { lastmod: "2026-12-04", assinatura: "01f7050b7462dc" },
  "/tratamentos/odontopediatria": { lastmod: "2026-12-04", assinatura: "0b753c06088c67" },
  "/tratamentos/harmonizacao-orofacial": { lastmod: "2026-12-04", assinatura: "1e56650a6de48f" },
  "/sobre": { lastmod: "2026-12-04", assinatura: "10332b5202e1bc" },
  "/como-chegar": { lastmod: "2026-12-04", assinatura: "18efdcdde719b6" },
  "/urgencia-odontologica": { lastmod: "2026-12-04", assinatura: "0670b3b345c12b" },
  "/politica-de-privacidade": { lastmod: "2026-12-04", assinatura: "15c79554dc49f7" },
};
