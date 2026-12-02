# 09 — Testes e validação

> Auditoria de 02/12/2026, branch `claude/auditoria-360`, base `3aa056e` (main). Só registra como feito o que está no diff e foi executado; o resto aparece como pendência.

Ambiente: Linux, Node v22.23.5 e npm 10.9.9 (o CI usa `node-version: 22` em todos os workflows).

## Cadeia executada no HEAD final da branch

| Passo              | Comando                            | Resultado                                                                                                                                                                                                                                          |
| ------------------ | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Instalação limpa   | `rm -rf node_modules && npm ci`    | ok (antes falhava, D-01)                                                                                                                                                                                                                           |
| Lint               | `npm run lint`                     | 0 erros, 6 warnings pré-existentes                                                                                                                                                                                                                 |
| Typecheck          | `npm run typecheck`                | ok                                                                                                                                                                                                                                                 |
| Unitários/contrato | `npm test`                         | 146 arquivos e 2533 testes passando (base: 142 e 2510)                                                                                                                                                                                             |
| Build              | `npm run build`                    | ok                                                                                                                                                                                                                                                 |
| Bundle             | `node scripts/conferir-bundle.mjs` | ok (antes falhava, D-02)                                                                                                                                                                                                                           |
| E2E público        | `npm run e2e:site`                 | 94/96. Os 2 que falham abrem o popup real do `wa.me`, e o Chromium do sandbox rejeita o certificado do proxy TLS (`ERR_CERT_AUTHORITY_INVALID` também em example.com). Com `ignoreHTTPSErrors` numa config temporária, fora do repositório: 96/96. |
| Audit              | `npm audit --omit=dev`             | 0 vulnerabilidades                                                                                                                                                                                                                                 |

## Validação adicional

- Schema Markup Validator (validator.schema.org), HTML local: home e /tratamentos/implantes-dentarios com **0 erros e 0 avisos**.
- O Rich Results Test do Google não foi executado: exige interface web.
- axe-core e verificação de overflow: ver 04. Lighthouse: ver 01.
- `curl` no build node-server: cabeçalhos de segurança presentes, `/crc-vitrine` com noindex, `/crc` linkando `crc-<hash>.css` e `/` sem linkar.

## Não executado

- `npm run e2e` (CRC) e `test:integracao`: exigem Postgres de teste.
- Workflows do GitHub Actions: a API respondeu com rate limit e não há credencial nem push. O status remoto não foi verificado.
