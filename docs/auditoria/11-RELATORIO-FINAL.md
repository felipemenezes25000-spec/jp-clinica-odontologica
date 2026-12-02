# 11 — Relatório final

> 02/12/2026 · branch `claude/auditoria-360` · base `3aa056e`

## A. Situação inicial

O projeto já era maduro: SEO por rota, Consent Mode v2, um evento por clique, conteúdo dentro da Resolução CFO 196/2019 e acessibilidade sem violações automáticas. Mas o HEAD **não passava no próprio CI**. Havia dois P0: `npm ci` quebrado pelo lockfile (D-01) e o verificador de bundle desatualizado (D-02). Também havia três P1: dados de interesse em saúde indo para a Meta (D-03), produção sem cabeçalhos de segurança além de HSTS (D-04) e uma propriedade de schema fora do tipo (D-05). A lista completa está em 00.

## B. O que foi corrigido

| Arquivo                        | Mudança                                                             | Evidência                                                                                |
| ------------------------------ | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `package-lock.json`            | Entrada `nitro/node_modules/lru-cache` restaurada e `npm audit fix` | `npm ci` limpo ok; 0 vulnerabilidades em produção; nenhum binário de plataforma removido |
| `scripts/conferir-bundle.mjs`  | Reconhece a folha da rota `crc-<hash>.css`                          | Passo ok; /crc linka a folha e / não                                                     |
| `src/lib/analytics/eventos.ts` | `cargaParaMeta` com lista de permitidos                             | `carga-meta.test.ts`                                                                     |
| `src/server.ts`                | Cabeçalhos de segurança                                             | `server.test.ts` e `curl -I` local                                                       |
| `src/lib/dadosEstruturados.ts` | Dentist + MedicalClinic, WebSite, isPartOf, BreadcrumbList e CRO-PJ | 15 testes; validator.schema.org com 0 erros e 0 avisos                                   |
| `src/routes/crc-vitrine.tsx`   | noindex, nofollow                                                   | HTML servido                                                                             |
| `README.md`                    | Número de avaliações desatualizado removido                         | —                                                                                        |

## C. O que foi implementado

Testes novos: `dadosEstruturados.test.ts`, `sitemap.test.ts`, `carga-meta.test.ts` e `server.test.ts`, com 23 casos. Também a documentação `docs/auditoria/`.

## D. Testes

Detalhes em 09. Lint, typecheck, 2533 testes unitários, build, verificação de bundle e audit passam. O E2E público passa 96/96 com uma ressalva de ambiente: 2 casos só passam ignorando o certificado do proxy do sandbox. O CRC E2E e a integração não rodaram, porque exigem Postgres. O status do GitHub Actions não foi verificado.

## E. SEO e AEO

Noindex na vitrine, sitemap amarrado às rotas reais por teste e grafo de entidade completo. O protocolo de monitoramento de IA foi criado, mas nenhuma consulta foi executada. Mobile em produção (lab): LCP de 3,3 a 3,6 s, acima da meta. Não houve otimização (ver 01).

## F. Marketing e aquisição

Não houve mudança de funil nem de conversões. A Meta passa a receber menos dados. Os checklists de Ads, GBP e social estão em 02, 06 e 07.

## G. Segurança e privacidade

Corrigidos D-03, D-04 e D-11. Precisam de revisão humana: a URL automática do Pixel nas páginas de tratamento, o container GTM, a CSP, o vitest 5 e as policies RLS.

## H e I. Pendências e próximas ações

Ver 10, com 15 itens. As primeiras ações são revisar e mesclar esta branch, fazer o deploy e confirmar os cabeçalhos com `curl -I`.

## J. Resultado por tarefa

| Tarefa                                 | Status                                                                             |
| -------------------------------------- | ---------------------------------------------------------------------------------- |
| Arquitetura mapeada                    | CONCLUÍDA E VALIDADA                                                               |
| `npm ci` / lockfile                    | CONCLUÍDA E VALIDADA                                                               |
| Verificador de bundle                  | CONCLUÍDA E VALIDADA                                                               |
| Metadados, robots e sitemap            | CONCLUÍDA E VALIDADA                                                               |
| Schema.org                             | CONCLUÍDA E VALIDADA (Rich Results Test pendente)                                  |
| `/crc-vitrine` protegida do índice     | CONCLUÍDA E VALIDADA localmente, AGUARDANDO DEPLOY                                 |
| Cabeçalhos de segurança                | IMPLEMENTADA, AGUARDANDO VALIDAÇÃO EXTERNA (deploy)                                |
| Minimização de dados para a Meta       | IMPLEMENTADA, AGUARDANDO VALIDAÇÃO EXTERNA (Events Manager)                        |
| Vulnerabilidades de produção           | CONCLUÍDA E VALIDADA                                                               |
| Acessibilidade automatizada            | CONCLUÍDA E VALIDADA; manual PENDENTE                                              |
| UX responsiva (overflow)               | CONCLUÍDA E VALIDADA (D-17 sem efeito visível)                                     |
| Core Web Vitals mobile ≤ 2,5 s         | NÃO IMPLEMENTADA, COM JUSTIFICATIVA (sem dado de campo; exige mexer em hidratação) |
| noindex + canonical das landings       | PENDENTE DE AUTORIZAÇÃO (mídia)                                                    |
| Migração de `generate_lead`            | PENDENTE DE AUTORIZAÇÃO                                                            |
| Pixel em páginas de tratamento         | PENDENTE DE AUTORIZAÇÃO (jurídico)                                                 |
| GBP, GTM, GA4, Ads e Meta              | PENDENTE DE AUTORIZAÇÃO (acesso)                                                   |
| Equipe (Guilherme) e limpeza do social | PENDENTE DE INFORMAÇÃO                                                             |
| Biblioteca editorial clínica           | PENDENTE DE INFORMAÇÃO (revisor habilitado)                                        |
| Monitoramento de IA                    | Protocolo CONCLUÍDO; execução PENDENTE                                             |
| CSP, vitest 5 e RLS                    | NÃO IMPLEMENTADA, COM JUSTIFICATIVA (ver 08)                                       |
| CI verde no GitHub                     | AGUARDANDO VALIDAÇÃO EXTERNA (sem push)                                            |

## Segunda rodada

- Guilherme Fazzato removido do site e dos dados do Instagram, mais os outros três que já tinham saído do site. CONCLUÍDA E VALIDADA.
- Landings com só canonical. CONCLUÍDA E VALIDADA.
- Sobreposição em 1024 px corrigida. CONCLUÍDA E VALIDADA (screenshot).
- Teclado, links e APIs auditados. CONCLUÍDA E VALIDADA.
- Cadeia final: `npm ci`, lint, typecheck, 2533 testes, build e bundle passam. E2E 96/96 (com `ignoreHTTPSErrors` por causa do proxy do sandbox).
