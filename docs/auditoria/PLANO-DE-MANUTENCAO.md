# Plano de manutenção

> Rodada de 03/12/2026 sobre a `main` em `0b81749` (PR #14), branch `claude/finalizacao-360`. Versões anteriores: `historico/`.

| Quando               | O quê                                                                                         | Como                                                                                               |
| -------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Toda mudança de dado | editar só `src/lib/jp.ts`                                                                     | depois: `extrair-dados.mjs` → `renderizar.mjs` → `gerar-docs.mjs`; testes acusam foto×nome errados |
| Após cada deploy     | IndexNow                                                                                      | `node scripts/indexnow.mjs`                                                                        |
| Mensal               | 30 buscas + 101 perguntas em IAs                                                              | AEO-GEO-MONITORAMENTO.md                                                                           |
| Mensal               | Logs de CSP na Vercel                                                                         | filtrar `"escopo":"csp"`                                                                           |
| Mensal               | Search Console, GA4 (cliques → conversas → agendamentos no CRC), GBP (nota, total, respostas) | atualizar `AVALIACOES`                                                                             |
| 17/08                | idade da clínica                                                                              | o teste falha até `HISTORIA.anos` mudar; regerar peças                                             |
| Trimestral           | `npm audit`, consulta de RLS no banco real                                                    | SEGURANCA-LGPD.md                                                                                  |
| Cada artigo          | fluxo de AUTORIDADE-CLINICA.md                                                                | `validarArtigo` no CI                                                                              |

## Rodada 6

- Diário (automático): `Monitor de produção`.
- Mensal: `monitor-concorrentes.mjs --gravar` (commit do retrato) e `monitor-aeo.mjs` (se houver chaves).
- Todo PR: orçamento de carregamento no E2E; subir teto só com justificativa.

## Rodada 7 (operação e CI)

- Diário (automático): `Monitor de produção` agora abre/atualiza uma issue `monitor-producao` quando algo quebra e a fecha quando volta ao normal. Quem acompanha o repositório deve ver as issues, e não depender do e-mail do último editor do cron. Runbook de incidente e rollback em MONITORAMENTO.md.
- **Deploy é local e manual** (Vercel CLI) e só com autorização do dono; merge na `main` não publica. Antes de `vercel deploy --prod`, trazer `origin/main`.
- Publicou o 6º artigo? Nada a editar no monitor: ele lê o `sitemap.xml`. Atualize o sitemap (o `llms.txt` é gerado) e o contrato `src/lib/monitor-producao/monitor.test.ts` acusa o que faltar. Se o sitemap passar de 60 URLs, suba `maxUrls` de propósito.
- Orçamento de carregamento cobre `/conteudo` e um artigo; rotas novas entram em `scripts/orcamento-de-bundle.json` com teto = medição + ~8%. Rota do JSON que não responde 200 reprova.
- **Trimestral: revisar versões das ações** em `.github/workflows/` (Dependabot está desligado por decisão, commit `063fa8c`, então nada as atualiza). Hoje: `checkout@v7`/`setup-node@v7` em quality e monitor, `v5`/`v6` em supply-chain; `upload-artifact@v5` nos dois que o usam. Padronizar na mesma linha, sem fixar por SHA enquanto o dono não aceitar a manutenção manual.
- Permissões: `quality`, `monitor-producao` e `supply-chain` declaram `permissions:` no topo (teste em `src/lib/monitor-producao/workflows.test.ts`). **Pendente:** `crc-integracao.yml`, `crc-smoke.yml` e `crc-pulso.yml` ainda não declaram; acrescentar `permissions: contents: read` (ficaram fora desta rodada por pertencerem à área do CRC).
