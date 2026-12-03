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
