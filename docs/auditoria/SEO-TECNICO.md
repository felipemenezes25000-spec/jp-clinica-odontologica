# SEO técnico

> Rodada de 03/12/2026 sobre a `main` em `0b81749` (PR #14), branch `claude/finalizacao-360`. Versões anteriores: `historico/`.

- 14 rotas de produção conferidas (13×200, 404 correto).
- Testes contínuos: `e2e/publico/seo-indexavel.spec.ts` (11 páginas: status, title/description únicos, 1 H1, sem noindex, canonical próprio, JSON-LD válido; crawl de links; cabeçalhos; robots; llms), `sitemap.test.ts`, `dadosEstruturados.test.ts`.
- Novo: IndexNow (`scripts/indexnow.mjs`) — rodar após deploy.
- Páginas de tratamento ausentes das buscas: confirmar indexação no Search Console e no Bing Webmaster Tools (ambos bloqueados por acesso).

## Rodada 6

`scripts/auditar-seo.mjs` contra produção: 12 páginas, 0 problemas (status, title/description únicos, 1 H1, canonical próprio nas do sitemap, sem noindex indevido, JSON-LD parseável, alt, robots com Sitemap, órfãs). Roda diário no monitor.
