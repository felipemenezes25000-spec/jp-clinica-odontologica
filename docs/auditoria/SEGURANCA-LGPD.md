# Segurança e LGPD

> Rodada de 03/12/2026 sobre a `main` em `0b81749` (PR #14), branch `claude/finalizacao-360`. Versões anteriores: `historico/`.

- **RLS:** schema versionado aplicado do zero em Postgres local: 98/98 tabelas com RLS, 0 policies; anon via PostgREST lê `[]`. Teste de integração novo impede regressão.
- **Funções:** `rh_proximo_protocolo` (SECURITY DEFINER) era executável por anon via PUBLIC → corrigido na migração 47; teste exige zero SECURITY DEFINER executável por anon.
- **Rate limit:** compartilhado via `crc_consumir_limite` (hash SHA-256 do IP, nunca o IP) com fallback em memória.
- **CSP:** Report-Only com origens reais; aplicar após logs limpos.
- **Segredos:** varredura do histórico git por padrões (GitHub, OpenAI, AWS, JWT, chaves privadas, Meta, Google API): nenhum segredo próprio. Só um _AWS access key ID_ de terceiro dentro de URLs pré-assinadas expiradas (2023) num exemplo de API do Dental Office em `docs/crc` — ID não é segredo; assinatura expirada.
- **Token GitHub colado no chat em 02/12:** não versionado, mas **segue válido** até ser revogado. Remoção do repositório não neutraliza credencial exposta.
- Consulta para conferir RLS no banco real:
  `select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and not c.relrowsecurity;` (esperado: vazio)
