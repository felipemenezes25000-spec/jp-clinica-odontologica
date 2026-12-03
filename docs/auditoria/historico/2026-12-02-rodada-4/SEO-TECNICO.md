# SEO técnico

> Rodada de 02/12/2026 sobre a `main` em `b108aea` (PR #13). Evidência entre parênteses. Documentos das rodadas anteriores: `historico/2026-12-02-rodadas-1-a-3/`.

## Garantido por teste (roda no CI)

- `e2e/publico/seo-indexavel.spec.ts` (novo): 11 páginas indexáveis → 200, title e description presentes e **únicos**, exatamente 1 `<h1>`, sem noindex, canonical = própria URL, todo JSON-LD parseável; crawl dos links internos (<400); cabeçalhos; robots; llms.
- `sitemap.test.ts`, `dadosEstruturados.test.ts`, `llms.test.ts`.

## Situação

- Landings pagas: só canonical (produção conferida).
- HTML do servidor contém o conteúdo (SSR) — o teste lê o HTML sem executar JS.
- Breadcrumb existe em JSON-LD; não há trilha visível. Adicionar trilha visível é melhoria de UX, não pré-requisito.
- Páginas de tratamento não aparecem nas buscas locais testadas (só a home). Hipóteses a confirmar no Search Console: indexação, canibalização pela home (que lista todos os tratamentos) e pouca profundidade de texto.
