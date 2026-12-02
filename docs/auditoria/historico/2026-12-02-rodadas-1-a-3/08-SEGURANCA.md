# 08 — Segurança

> Auditoria de 02/12/2026, branch `claude/auditoria-360`, base `3aa056e` (main). Só registra como feito o que está no diff e foi executado; o resto aparece como pendência.

## Corrigido

- **Cabeçalhos HTTP (D-04).** `src/server.ts` aplica `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN` (`/crc-institucional` enquadra `/crc-tour/` da mesma origem), `Referrer-Policy: strict-origin-when-cross-origin` e `Permissions-Policy` (câmera, microfone, geolocalização e pagamento desligados; nenhum uso encontrado em `src/`). Os cabeçalhos valem para respostas do servidor (HTML e APIs). Arquivos estáticos de `/assets` são servidos pela CDN e não passam por ali. Primeiro tentei `routeRules` do Nitro, mas o preset da Vercel gerou uma rota sem `continue` em `config.json`. Validar esse roteamento exigiria deploy, então descartei a abordagem.
- **Dependências de produção (D-11):** `npm audit fix` sem `--force` deixou `npm audit --omit=dev` com 0 vulnerabilidades.
- `/crc-vitrine` com noindex. O corpo dela não vai para o bundle de produção, confirmado por `conferir-bundle.mjs`.

## Pendente

- **CSP:** não adicionada. GTM e Pixel injetam scripts; uma CSP precisa começar em `Content-Security-Policy-Report-Only`, ser observada e só depois aplicada.
- **vitest 3 → 5** (tinypool e @vitest/mocker, críticos, só em desenvolvimento e CI): é uma mudança major que precisa de PR próprio.
- **RLS/Supabase:** há 51 `enable row level security` em `supabase/*.sql`. Não auditei policy por policy nem conectei ao banco. Não executei migrations nem toquei em dados de produção.
- Nenhum segredo versionado: só `.env.example`. O CI já verifica o bundle contra segredos.

## Rotas de API (segunda rodada, leitura de código)

| Rota                                              | Proteção                                                                         |
| ------------------------------------------------- | -------------------------------------------------------------------------------- |
| /api/crc/motor, /pulso, /instalar; /api/rh/varrer | Bearer `CRON_SECRET`, comparação em tempo constante; 503 se não configurado      |
| /api/crc/whatsapp, /whatsapp.$canal               | verify_token em tempo constante e assinatura do corpo cru                        |
| /api/crc/meta.$canal                              | sessão mais permissão `ver_analytics_gerencial` (401/403)                        |
| /api/crc/mcp                                      | token Bearer com hash SHA-256 no banco e comparação em tempo constante           |
| /api/rh/curriculo/$id                             | sessão de admin do RH. Produção sem sessão: 401 (conferido)                      |
| /api/crc/lead                                     | pública (formulário), honeypot e corte de tamanho. **Sem limite de taxa** (D-20) |
| /api/crc/saude                                    | pública, só status                                                               |

**RLS:** o schema habilita RLS em parte por `DO $$ … loop` (por exemplo `02-crc-schema.sql`), então a contagem estática não serve. Para verificar no banco real, rode: `select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and not c.relrowsecurity;`. O resultado deve vir vazio.
