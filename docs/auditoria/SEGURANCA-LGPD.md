# Segurança e LGPD

> Rodada de 02/12/2026 sobre a `main` em `b108aea` (PR #13). Evidência entre parênteses. Documentos das rodadas anteriores: `historico/2026-12-02-rodadas-1-a-3/`.

- Cabeçalhos: em produção (curl).
- **CSP Report-Only** (novo): política em `src/server.ts`; relatórios em `/api/csp-relatorio` → log `{"escopo":"csp","diretiva","bloqueado"}` (só origem, nunca URL da página). Aplicar de fato quando os logs da Vercel ficarem sem violações legítimas por algumas semanas; depois, trocar `'unsafe-inline'` por nonce.
- **Rate limit** (novo) em /api/crc/lead: 10/IP/10 min **por instância** — não cobre ataque distribuído; limite compartilhado exige KV/Postgres.
- APIs: auditadas na rodada anterior (segredo/assinatura/sessão em todas as internas).
- RLS: rodar em produção e esperar zero linhas:
  `select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and not c.relrowsecurity;`
- Dependências: `npm audit` 0 (inclui dev, após vitest 5).
- Privacidade: Meta sem dado clínico; URL automática do Pixel em páginas de tratamento segue como decisão jurídica (LGPD art. 11).
- Acessibilidade: axe 0 violações; teclado testado automaticamente; leitor de tela real pendente.
