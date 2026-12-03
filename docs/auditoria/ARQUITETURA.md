# Arquitetura (confirmada em 03/12/2026)

> Rodada de 03/12/2026 · base `main` em `ef465ee` (PR #15, em produção) · branch `claude/engenharia-performance`.

React 19.2 · TanStack Start/Router 1.16x (SSR, code splitting por rota) · TanStack Query 5 · Vite 8 (rolldown) · Tailwind 4 · Nitro 3 beta (preset Vercel, gru1) · Postgres/Supabase via PostgREST (service_role só no servidor) · Vitest 5 · Playwright.

- **Fonte única de dados da clínica:** `src/lib/jp.ts` → páginas, JSON-LD (`dadosEstruturados.ts`), `/llms.txt` (`llms.ts`), dados sociais (`social/instagram/source/dados-jp.json` via extrator).
- **Borda HTTP:** `src/server.ts` — limite de corpo, normalização de erro SSR, cabeçalhos de segurança, CSP Report-Only, **cache de CDN das páginas públicas** (novo).
- **Analytics:** `src/lib/analytics/` — consentimento (Consent Mode v2), atribuição first-touch, um evento por clique, GTM adiado, carga mínima para Meta.
- **Conteúdo clínico:** `src/lib/conteudo/artigos.ts` (contrato + validação; vazio).
- **Monitoramento (scripts, só leitura):** `auditar-seo.mjs`, `medir-bundle.mjs`, `monitor-concorrentes.mjs`, `monitor-aeo.mjs` (APIs oficiais com chave), `indexnow.mjs`.
- **CI:** Quality, CRC Smoke, CRC Integração, Cadeia de suprimentos, **Monitor de produção (diário, novo)**.
