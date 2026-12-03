# Performance

> Rodada de 03/12/2026 sobre a `main` em `0b81749` (PR #14), branch `claude/finalizacao-360`. Versões anteriores: `historico/`.

Lighthouse 12, mobile, produção, 03/12/2026 (laboratório, não dado de campo):

| Página                           | Perf                                    | LCP   | TBT    | CLS | Obs.                                     |
| -------------------------------- | --------------------------------------- | ----- | ------ | --- | ---------------------------------------- |
| /                                | 42 (e 3,5–4,8 s de LCP em 2 repetições) | 8,8 s | 840 ms | 0   | render delay 7,6 s; GTM 757 ms de thread |
| /tratamentos/implantes-dentarios | 75                                      | 3,2 s | 600 ms | 0   | GTM 579 ms                               |
| /implante-dentario               | 76                                      | 3,0 s | 640 ms | 0   | GTM 698 ms                               |

A variação grande da home indica disputa de thread principal (JS próprio ~1,4–1,8 s de bootup + GTM). Ação desta rodada: GTM adiado. Próximas alavancas (não feitas, exigem teste visual): JS não usado ~280 KiB (Lenis/Embla/animações carregados sob demanda). Dado de campo (CrUX/PSI/Search Console): indisponível — API do PSI sem cota.

## Rodada 6 — medições reproduzíveis

Ambiente local: build de produção (`servidor-site-e2e.mjs`) atrás de proxy Brotli; Lighthouse 12 mobile, 3 execuções (mediana), terceiros bloqueados.

| Página                  | Antes                             | Depois                            |
| ----------------------- | --------------------------------- | --------------------------------- |
| /                       | perf 85 · LCP 3,92 s · FCP 2,33 s | perf 86 · LCP 3,75 s · FCP 2,33 s |
| /tratamentos/ortodontia | perf 98 · LCP 2,38 s              | (inalterado)                      |

Observado sem throttling (mesmo trace): LCP = FCP ≈ 0,75 s. A diferença para o simulado vem do modelo de rede sobre ~190 KB gz de JS (34 módulos) e 75 KB de fonte. Produção soma TTFB (700–860 ms simulado) e GTM — atacados pelo cache de CDN (esta rodada) e pelo GTM adiado (PR #15).

Como medir de novo: `node scripts/medir-bundle.mjs <base>` e Lighthouse com `--blocked-url-patterns` para GTM/GA. Dado de campo: indisponível (PSI sem cota, sem Search Console).

Tentado e revertido: ícones num pedaço só (+9–13 KB gz, sem ganho).
