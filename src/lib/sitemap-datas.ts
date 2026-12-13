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
  "/": { lastmod: "2026-12-13", assinatura: "1916fdacf1b6bc" },
  "/tratamentos": { lastmod: "2026-12-13", assinatura: "0ee93d4d774c70" },
  "/tratamentos/limpeza-profilaxia": { lastmod: "2026-12-13", assinatura: "0b42608c1dca1c" },
  "/tratamentos/clareamento-dental": { lastmod: "2026-12-13", assinatura: "17f4bd6b492e36" },
  "/tratamentos/restauracoes": { lastmod: "2026-12-13", assinatura: "0ae0fb33ee0913" },
  "/tratamentos/implantes-dentarios": { lastmod: "2026-12-13", assinatura: "05cc589d7a04fc" },
  "/tratamentos/proteses-dentarias": { lastmod: "2026-12-13", assinatura: "0c3a6687e0536a" },
  "/tratamentos/ortodontia": { lastmod: "2026-12-13", assinatura: "0b9ffcbfa371d5" },
  "/tratamentos/odontopediatria": { lastmod: "2026-12-13", assinatura: "0cc32ff30c74de" },
  "/tratamentos/harmonizacao-orofacial": { lastmod: "2026-12-13", assinatura: "1e25e668c9e57f" },
  "/sobre": { lastmod: "2026-12-13", assinatura: "0ad8e27f76a02c" },
  "/como-chegar": { lastmod: "2026-12-13", assinatura: "1913c78d72e958" },
  "/convenios": { lastmod: "2026-12-13", assinatura: "0c0ff44c093d87" },
  "/duvidas": { lastmod: "2026-12-13", assinatura: "16d9c7407be896" },
  "/urgencia-odontologica": { lastmod: "2026-12-13", assinatura: "162a4252de5ade" },
  "/politica-de-privacidade": { lastmod: "2026-12-13", assinatura: "12d3a3a7a06fc1" },
};

/** Data de inclusão das mídias, separada da data da revisão clínica do guia. */
export const ATUALIZACAO_VISUAL_DOS_GUIAS = {
  "/tratamentos/alinhadores-transparentes": "2026-12-13",
  "/conteudo/avaliacao-e-planejamento-digital": "2026-12-13",
  "/conteudo/alimentacao-e-bebidas-com-alinhadores": "2026-12-13",
  "/conteudo/confeccao-e-acessorios": "2026-12-13",
} as const;
