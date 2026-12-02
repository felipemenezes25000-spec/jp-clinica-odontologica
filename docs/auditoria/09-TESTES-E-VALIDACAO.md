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

## Terceira rodada: CI real no GitHub (PR #13)

- No GitHub, `CRC Integração`, `CRC Smoke` e `Quality` falhavam em `main` havia semanas, porque o `npm ci` quebrava (D-01). Com a instalação corrigida, o CRC Smoke passou e o CRC Integração chegou ao E2E pela primeira vez. Aí apareceu uma falha **escondida até então**: `multi-clinica.spec.ts`, "usuário restrito à unidade A não enxerga paciente da unidade B".
- **Investigação, reproduzida com Postgres e PostgREST locais (Docker, mesmas imagens do CI).** O filtro de produção (`buscarPacientes` → `ctx.alcanca`) está correto. A causa é uma corrida no teste: `criarUsuario` grava o usuário e só depois os vínculos de clínica, mas o teste só esperava o usuário. Quando o DELETE do vínculo B chegava antes do INSERT, a pessoa ficava com as duas unidades. **Não é vazamento no produto.** O teste agora espera o vínculo existir, confere a resposta do DELETE e confere que o vínculo sumiu. Resultado: 6/6 com `--repeat-each=3`, e a suíte E2E completa do CRC passou 79/79 localmente.
- **Cadeia de suprimentos:** o portão `npm audit --audit-level=high` falhava em `main` por causa do vitest 3 (tinypool e @vitest/mocker, críticos). Atualizei para o **vitest 5**: 2533 testes unitários e 132 de integração passam, e o audit fica com 0 vulnerabilidades. O lock perdeu só pacotes do vitest 3; os 102 binários de plataforma e o lru-cache continuam lá.
- **"Dependency review" continua falhando por configuração do repositório:** o Dependency graph está desligado em Settings → Code security. Não alterei configurações do repositório.
