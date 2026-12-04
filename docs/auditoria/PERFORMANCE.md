# Performance

> Atualizado em 04/12/2026 (missão final, branch `claude/missao-final`). A tabela abaixo é a de 03/12 em produção; a rodada 7 traz a medição mais recente. Versões anteriores: `historico/`.

Lighthouse 12, mobile, produção, 03/12/2026 (laboratório, não dado de campo):

| Página                           | Perf                                    | LCP   | TBT    | CLS | Obs.                                     |
| -------------------------------- | --------------------------------------- | ----- | ------ | --- | ---------------------------------------- |
| /                                | 42 (e 3,5–4,8 s de LCP em 2 repetições) | 8,8 s | 840 ms | 0   | render delay 7,6 s; GTM 757 ms de thread |
| /tratamentos/implantes-dentarios | 75                                      | 3,2 s | 600 ms | 0   | GTM 579 ms                               |
| /implante-dentario               | 76                                      | 3,0 s | 640 ms | 0   | GTM 698 ms                               |

A variação grande da home indica disputa de thread principal (JS próprio ~1,4–1,8 s de bootup + GTM). Ação desta rodada: GTM adiado. Próximas alavancas (não feitas, exigem teste visual): JS não usado ~280 KiB (Lenis/Embla/animações carregados sob demanda). Dado de campo (CrUX/PSI/Search Console): indisponível — API do PSI sem cota.

## Rodada 7 — missão final (04/12/2026)

**PageSpeed mobile em produção, depois do deploy (pagespeed.web.dev, 04/12 ~02h20):** home 76 e 81 em duas rodadas (LCP 5,1 s e 4,1 s; TBT 110–140 ms; CLS 0); `/tratamentos/implantes-dentarios` 98 (LCP 1,1 s); `/tratamentos/ortodontia` 96 (LCP 1,1 s). Na home o LCP é a foto do consultório: TTFB 10 ms, atraso de carga 400 ms, carga 320 ms, **atraso de renderização 1.830 ms**. Os 7 CSS bloqueantes (economia estimada de 860 ms) são a alavanca; depois, srcset menor que 900w para 380 px de largura exibida e `width` nos logos de convênio. CrUX: sem dados de campo.

Base `0919c38` (produção em 03/12) × final (`claude/missao-final`), os dois em build de produção local atrás de proxy Brotli, medidos **intercalados** na mesma máquina (base, final, base, final…) para o ruído cair nos dois lados. Terceiros (GTM/GA/Meta) bloqueados.

Peso que cada página pede no carregamento (`node scripts/medir-bundle.mjs`, KB gzip):

| Página                           | JS base → final | HTML base → final |
| -------------------------------- | --------------- | ----------------- |
| /                                | 198 → 175       | 60 → 29           |
| /tratamentos/implantes-dentarios | 157 → 153       | 37 → 18           |
| /conteudo                        | 149 → 146       | 6 → 6             |
| /conteudo/tratamento-de-canal    | 150 → 150       | 7 → 8             |
| /implante-dentario               | 146 → 143       | 36 → 16           |

O "199 KB" citado no commit `8bd1c50` veio de um servidor antigo ainda no ar; a medição lado a lado é a da tabela. O que mais pesou: react-query fora, fotos em base64 fora do HTML, srcset na galeria, carrossel sob demanda e os 6 textos em revisão fora do chunk principal (`em-revisao.ts`). Tetos do orçamento rebaixados para medição + ~8%.

Lighthouse 12.8 mobile, simulado, mediana de 3 execuções intercaladas:

| Página                           | Base: perf · LCP · TBT | Final: perf · LCP · TBT |
| -------------------------------- | ---------------------- | ----------------------- |
| /                                | 76 · 4,81 s · 56 ms    | 76 · 4,81 s · 47 ms     |
| /tratamentos/implantes-dentarios | 76 · 4,95 s · 137 ms   | 75 · 4,87 s · 135 ms    |
| /implante-dentario               | 79 · 4,51 s · 101 ms   | 80 · 4,52 s · 87 ms     |

**Leitura honesta:** a redução de bytes não moveu o LCP simulado; empate técnico. CLS 0 nos dois.

Por que o número local é pessimista: neste ambiente o Chrome do Lighthouse só pinta a primeira vez ~0,6–0,9 s depois de um Chromium comum (política de privacidade: 715 ms × ~100 ms; home: 1.016 ms × ~240 ms medidos com Playwright). O modelo simulado arrasta para o LCP tudo o que começou antes dessa pintura observada, inclusive o JS que não bloqueia a tela. O elemento do LCP é a foto do consultório: chega em 85 ms e o resto é "atraso de renderização". Em produção (03/12) o Lighthouse dava LCP de 3,3–3,4 s na home, abaixo do local.

**Meta P0 (≥ 90 e LCP ≤ 2,5 s no celular): não atingida e não verificável daqui.** Precisa de medição em produção depois do deploy: PageSpeed Insights (3 execuções) e, com tráfego, o relatório de Core Web Vitals do Search Console (dado de campo, que é o que conta para o Google). Próximas alavancas, se o dado de campo confirmar: menos CSS bloqueante (7 arquivos, 31 KB) e menos trabalho de estilo/layout antes da primeira pintura na home.

## Rodada 6 — medições reproduzíveis

Ambiente local: build de produção (`servidor-site-e2e.mjs`) atrás de proxy Brotli; Lighthouse 12 mobile, 3 execuções (mediana), terceiros bloqueados.

| Página                  | Antes                             | Depois                            |
| ----------------------- | --------------------------------- | --------------------------------- |
| /                       | perf 85 · LCP 3,92 s · FCP 2,33 s | perf 86 · LCP 3,75 s · FCP 2,33 s |
| /tratamentos/ortodontia | perf 98 · LCP 2,38 s              | (inalterado)                      |

Observado sem throttling (mesmo trace): LCP = FCP ≈ 0,75 s. A diferença para o simulado vem do modelo de rede sobre ~190 KB gz de JS (34 módulos) e 75 KB de fonte. Produção soma TTFB (700–860 ms simulado) e GTM — atacados pelo cache de CDN (esta rodada) e pelo GTM adiado (PR #15).

Como medir de novo: `node scripts/medir-bundle.mjs <base>` e Lighthouse com `--blocked-url-patterns` para GTM/GA. Dado de campo: indisponível (PSI sem cota, sem Search Console).

Tentado e revertido: ícones num pedaço só (+9–13 KB gz, sem ganho).
