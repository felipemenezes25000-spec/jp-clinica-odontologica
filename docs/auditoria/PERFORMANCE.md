# Performance

> Atualizado em 05/12/2026 (missão de encerramento). **Estado vigente: seção "Encerramento" logo abaixo** (PageSpeed mobile em produção, código c7fa186, deployment `dpl_FmANjSNz9s1r6QUAPsgAtJKvHyEU`). As seções de rodada e a tabela de 03/12 são histórico. Laboratório e campo ficam sempre separados: nenhum número de laboratório substitui dado de campo.

Lighthouse 12, mobile, produção, 03/12/2026 (laboratório, não dado de campo):

| Página                           | Perf                                    | LCP   | TBT    | CLS | Obs.                                     |
| -------------------------------- | --------------------------------------- | ----- | ------ | --- | ---------------------------------------- |
| /                                | 42 (e 3,5–4,8 s de LCP em 2 repetições) | 8,8 s | 840 ms | 0   | render delay 7,6 s; GTM 757 ms de thread |
| /tratamentos/implantes-dentarios | 75                                      | 3,2 s | 600 ms | 0   | GTM 579 ms                               |
| /implante-dentario               | 76                                      | 3,0 s | 640 ms | 0   | GTM 698 ms                               |

A variação grande da home indica disputa de thread principal (JS próprio ~1,4–1,8 s de bootup + GTM). Ação desta rodada: GTM adiado. Próximas alavancas (não feitas, exigem teste visual): JS não usado ~280 KiB (Lenis/Embla/animações carregados sob demanda). Dado de campo (CrUX/PSI/Search Console): indisponível — API do PSI sem cota.

## Encerramento — produção c7fa186 (05/12/2026)

### Laboratório: PageSpeed mobile em produção

pagespeed.web.dev, Lighthouse 13.6.0, Moto G Power emulado (412×823, DPR 1,75), CPU 1,2× (simulado), 4G lento simulado (150 ms RTT, 1.638,4 kb/s). Três execuções por rota, relatórios independentes (IDs e horários distintos), mediana. Medido em 05/12/2026, das 01:35 às 01:45 (Brasília), no deployment `dpl_FmANjSNz9s1r6QUAPsgAtJKvHyEU` (código c7fa186, cabeçalho `X-JP-Build: c7fa186c3152`). Comparação com a mesma medição de 04/12 (09:44–10:13, `dpl_GUxHuAv…`, código 824c8b3).

| Rota                             | 05/12: notas | Mediana | LCP (med.) | TBT (med.) | CLS (máx.) | 04/12: notas | Mediana |
| -------------------------------- | ------------ | ------- | ---------- | ---------- | ---------- | ------------ | ------- |
| /                                | 97/100/98    | **98**  | 1,7 s      | 0 ms       | 0          | 97/97/99     | 97      |
| /tratamentos/implantes-dentarios | 100/100/100  | **100** | 1,1 s      | 0 ms       | 0          | 96/95/96     | 96      |
| /tratamentos/ortodontia          | 100/100/97   | **100** | 1,1 s      | 0 ms       | 0          | 97/100/96    | 97      |
| /tratamentos/clareamento-dental  | 100/100/96   | **100** | 1,1 s      | 0 ms       | 0          | 100/100/100  | 100     |
| /conteudo                        | 100/100/100  | **100** | 0,9 s      | 0 ms       | 0          | 100/100/100  | 100     |
| /conteudo/tratamento-de-canal    | 97/100/100   | **100** | 0,9 s      | 0 ms       | 0          | 100/100/100  | 100     |
| /urgencia-odontologica           | 100/100/100  | **100** | 0,9 s      | 0 ms       | 0          | 100/97/100   | 100     |
| /implante-dentario               | 100/100/100  | **100** | 1,1 s      | 0 ms       | 0          | 100/100/99   | 100     |

Ressalvas: a pior das 24 execuções foi a 3ª do clareamento (96; FCP e LCP de 1,9 s). Na home, a variação de 97 a 100 vem do Speed Index (2,3 a 4,4 s); LCP e FCP ficaram estáveis em 1,7 s e 1,1 s. Números iguais entre execuções da mesma rota têm IDs e horários diferentes (não é cache). Nenhuma execução falhou nem teve CAPTCHA. IDs dos relatórios (ordem das execuções):

- `/`: kezyigct17ne7kt9mi6ktc, pz8nnc3r9haje03bqyshmp, piqehqla5akrunndqojc35
- implantes: gmyghhkq0hhzqskrstabgg, pbge3hts8c5eeduj1qyp7n, 53vzbu6itho9rcabag5wye
- ortodontia: nybbh4m1tyqvhv54e7la9g, dz5xzkejl87nr1adgj4qve, 7w5id6pv73b8s4b8r4tq36
- clareamento: sbxvn15v72mqg4tppvxaol, 1tsqx8tqyc3tvdjaozxkvu, 2x5ru20n4sa9k49mkje2v5
- `/conteudo`: ar0ryj5df4077iclaglxri, uvoqsjc8x7ag4i506b01mn, 9mwgxwczjrovf9qpjapqdc
- canal: l0eiqtinb1ntf751625mft, e6jog8fanoi5u3nuosvpcw, oo0bhdwd2o5w7a2ib6asfc
- urgência: k1jth0nkwef4b3j4o462td, i3gmef7bpe50onju23uequ, l8l01jb1x1qkly241lbsxy
- `/implante-dentario`: zzju8y8h8xtr1vc1iid9pp, cwv7gzeqii5wuo49uwt3su, mhgtmrn2bhrch9sfs0qoz8

Bytes transferidos em produção (gzip, `node scripts/medir-bundle.mjs --limites`, 05/12, depois do deploy; todos dentro do orçamento, nenhum teto subiu):

| Rota                             | JS     | CSS   | HTML  |
| -------------------------------- | ------ | ----- | ----- |
| /                                | 177 KB | 29 KB | 31 KB |
| /tratamentos/implantes-dentarios | 154 KB | 29 KB | 20 KB |
| /tratamentos/ortodontia          | 154 KB | 29 KB | 14 KB |
| /conteudo                        | 147 KB | 22 KB | 8 KB  |
| /conteudo/tratamento-de-canal    | 167 KB | 22 KB | 9 KB  |
| /implante-dentario               | 144 KB | 26 KB | 18 KB |
| /urgencia-odontologica           | 153 KB | 22 KB | 9 KB  |
| /tratamentos/clareamento-dental  | 154 KB | 29 KB | 18 KB |
| /tratamentos                     | 150 KB | 22 KB | 7 KB  |

Em 04/12 (824c8b3) a home transferia 190 KB de JS; o corte de 13 KB veio da rodada 9 (corpo dos artigos fora do JS de entrada).

Achado de ambiente: um `node_modules` local divergente (mesmas versões no lockfile oculto) fazia o Rolldown fatiar o pacote de entrada em cerca de 19 pedaços, com ~5,7 KB gzip a mais em todas as páginas, sem mudança de código. O CI e a Vercel instalam com `npm ci` e geram o pacote único. Medir sempre com `node_modules` de `npm ci` limpo.

### Campo (usuários reais)

**Sem dados.** CrUX: "Nenhum dado" nas 8 rotas, na mesma leitura de 05/12 e na de 04/12. O site não tem tráfego suficiente para amostra de campo; o Search Console ainda não mostra Core Web Vitals. Nenhum número de laboratório acima deve ser lido como experiência de usuário real. Retomada: `PLANO-DE-MANUTENCAO.md`, seção "Retomada de dados de campo".

## Rodada 10 — um pacote por texto de artigo (05/12/2026)

**Causa.** Com os 5 artigos aprovados em 05/12 (19 no total), o pacote único `artigos-*.js` da rodada 9 passaria a levar todos os textos a cada página de artigo e estouraria o teto de JS do artigo (168 KB). A decisão foi não subir o teto.

**O que mudou.**

- Cada texto está em `src/lib/conteudo/textos/<slug>.ts`. `rascunhos.ts` importa todos, para o servidor, o sitemap, o llms, os scripts e os testes.
- `carregar-artigo.ts` usa `import.meta.glob("./textos/*.ts")` e aplica a regra de publicação (`publicacao.ts`). O loader e o componente da rota (`useArtigo`, com `use()` e `Suspense`; a hidratação mantém o HTML do servidor) baixam só o texto da página aberta.
- `dadosDoArtigo` foi para `dados-do-artigo.ts`, para a rota não puxar `artigos.ts`.
- Travas novas:
  - `indice.test.ts`: `textos/` só entra por `rascunhos.ts` e pelo glob; nem o carregador nem `publicacao.ts` importam `artigos`/`rascunhos` como valor; um arquivo por slug.
  - `conferir-bundle.mjs`: cada pacote tem no máximo um literal de texto, e o número de pacotes com texto é igual ao de arquivos em `textos/`.

**Medição local** (`scripts/servidor-site-e2e.mjs`, sem GTM): o artigo cai de 167 KB (produção, rodada 9, 14 artigos) para 155 KB de JS, com 19 artigos. Cada texto pesa ~1,4–1,5 KB gzip e `carregar-artigo` 2,0 KB gzip. As outras páginas sobem ~1 KB porque o índice leve tem 19 entradas, e todas seguem dentro do orçamento. Os números de produção ficam no bloco Estado vigente de `STATUS-IMPLEMENTACAO.md`.

## Rodada 9 — índice editorial leve: corpo dos artigos fora do JS de entrada (05/12/2026, laboratório local)

**Causa (PERF-01.b).** `artigos.ts` importava `rascunhos.ts` e `aprovacoes.ts` de forma estática, e os módulos de rota (head/loader de `/conteudo` e de `/conteudo/$slug`), `Organico.tsx` (todas as páginas de tratamento e landings) e `urgencia-odontologica.tsx` o alcançavam. O texto dos 14 artigos (~38 KB brutos, ~14 KB gzip) ia no `index-*.js` que toda página baixa, home inclusa.

**O que mudou.**

- `src/lib/conteudo/indice.ts` (gerado por `scripts/gerar-indice-editorial.mjs`, regra de publicação idêntica à de `artigosPublicaveis`): slug, pergunta, resumo e tratamento relacionado, só `import type`. `resumo.ts` (`NOME_DO_INDICE`, `resumoDoArtigo`) e `dados-do-indice.ts` (JSON-LD de `/conteudo`) são módulos leves; `artigos.ts` reexporta.
- `relacionados.ts`, `Organico.tsx`, `urgencia-odontologica.tsx`, `/conteudo` e `PaginaDeArtigo.tsx` leem o índice. Em `Organico.tsx` e na urgência só as linhas de `import` mudaram (alias), então a assinatura do sitemap e o `lastmod` não mudam.
- `/conteudo/$slug`: o loader valida o slug no índice (404 igual), faz `import()` de `artigos.ts` e devolve só título, descrição, URL, datas e JSON-LD já serializado; o componente da rota é o único import estático do corpo (chunk próprio).
- Travas: teste de deriva do índice (`indice.test.ts`), teste estático de imports (rotas e componentes não importam `artigos`/`rascunhos`/`aprovacoes`/`versao`), guarda de `em-revisao.ts`/`tratamentos-em-revisao.ts` e de `{{` cru no código público (`guarda-em-revisao.test.ts`), `conferir-bundle.mjs` (reprova se um `index-*.js` tiver as marcas do corpo, ou se nenhum pacote as tiver), `medir-bundle.mjs` e `orcamento.spec.ts` (reprovam se uma página listar zero `.js` ou zero `.css` e se o JS de qualquer página que não seja artigo tiver o corpo).

**Medição** (mesmo servidor `scripts/servidor-site-e2e.mjs`, build de produção sem GTM, KB gzip com `medir-bundle.mjs`; antes = `HEAD` `3783ed0`, depois = esta branch; laboratório local, nada em produção):

| Rota                             | JS antes | JS depois | HTML antes | HTML depois |
| -------------------------------- | -------- | --------- | ---------- | ----------- |
| /                                | 190      | 177       | 31         | 31          |
| /tratamentos/implantes-dentarios | 167      | 154       | 19         | 19          |
| /tratamentos/ortodontia          | 167      | 154       | 13         | 13          |
| /tratamentos/clareamento-dental  | 167      | 154       | 17         | 17          |
| /tratamentos                     | 163      | 150       | 7          | 7           |
| /conteudo                        | 160      | 147       | 7          | 7           |
| /urgencia-odontologica           | 166      | 153       | 8          | 8           |
| /implante-dentario               | 157      | 144       | 17         | 17          |
| /conteudo/tratamento-de-canal    | 165      | 167       | 8          | 8           |

- O ganho é de ~13 KB gzip em todas as rotas fora do artigo (esperado 14–18 KB; o índice leve e a validação ficam no chunk de entrada). O artigo sobe 2 KB: continua pagando o corpo, agora em pacote próprio (`artigos-*.js`, 15 KB gzip) mais o `import()`.
- `grep` no build: `quandoProcurarAvaliacao` só em `artigos-*.js` e no chunk da rota `_slug-*.js`; `perguntasRelacionadas` só em `artigos-*.js`. A pergunta e o começo da resposta continuam no índice, por desenho.
- HTML do artigo: +404 B gzip (7.752 para 8.156 B) porque o `loaderData` hidratável leva título, descrição e JSON-LD. `<title>`, descrição, canonical e JSON-LD saem byte a byte iguais (md5 do bloco `ld+json` igual, antes e depois); `/conteudo`, o 404 e `/urgencia-odontologica` só diferem pelos nomes dos pacotes.
- A guarda nova falha de propósito no build de `HEAD`: `conferir-bundle.mjs` reprova `index-BmYJPn9t.js` com o corpo dos artigos.
- Tetos (`scripts/orcamento-de-bundle.json`): JS de volta a medição + ~3% (desfaz a alta de d6ccde3); entram `/urgencia-odontologica`, `/tratamentos/clareamento-dental` e `/tratamentos`. HTML de `/conteudo` sobe de 7 para 8: produção mede 7.803 B (7,62 KB) e o build local 7.273 B (diferença de ~530 B do snippet do GTM), e o monitor diário reprovava com 7. O HTML do artigo sobe de 8 para 9 (estimativa de produção 8,48 KB). Detalhe no `_leia` do JSON.

**Não feito aqui:** Lighthouse mobile simulado antes/depois e PageSpeed de produção das 8 rotas (PERF-01.a) dependem do deploy e da medição pelo Felipe; este bloco é só laboratório de bytes.

## Rodada 8 — home acima de 90 no modo do PageSpeed (04/12/2026, manhã)

**PageSpeed Insights de produção, mobile (pagespeed.web.dev, Lighthouse 13.6, Moto G Power emulado), 04/12 ~07h, deploy `dpl_GBxtfsKF3KZszSzcjbkPEdJZmn5S` (main `0536ec9`):**

| Página                           | Notas        | FCP   | LCP   | TBT     | CLS | SI        |
| -------------------------------- | ------------ | ----- | ----- | ------- | --- | --------- |
| / (3 execuções)                  | **99/99/97** | 1,1 s | 1,7 s | 0–20 ms | 0   | 2,9–4,3 s |
| /tratamentos/implantes-dentarios | 100          | 1,1 s | 1,1 s | 0 ms    | 0   | 2,4 s     |
| /tratamentos/ortodontia          | 100          | 1,1 s | 1,1 s | 10 ms   | 0   | 1,1 s     |

Meta P0 do item 1.4 (≥ 90 no celular) **atingida no laboratório do PageSpeed**. Antes desta rodada, a home dava 76 e 81 no mesmo PageSpeed (LCP de 4,1–5,1 s). Ainda falta o dado de campo: CrUX e o relatório de Core Web Vitals do Search Console dependem de tráfego.

Medição local, Lighthouse 12, mobile, `--throttling-method=simulate` (o modo do PageSpeed), build de produção local atrás de proxy Brotli, terceiros fora:

| Home                                                            | Notas              | FCP        | LCP        | TBT        | SI         |
| --------------------------------------------------------------- | ------------------ | ---------- | ---------- | ---------- | ---------- |
| Antes (esta branch, antes da rodada 8)                          | 71/76/77           | 3,20 s     | 4,70 s     | 60 ms      | 3,60 s     |
| Só `content-visibility` nas seções (descartado)                 | 78/77/77           | 3,17 s     | 4,65 s     | 19 ms      | 3,17 s     |
| Sem os 40 `modulepreload` + `content-visibility`                | 80/79/80           | 2,54 s     | 4,58 s     | 36 ms      | 2,93 s     |
| JS depois da pintura + `content-visibility` (descartado)        | 96/97/97           | 1,06 s     | 2,63 s     | 52 ms      | 1,92 s     |
| **No ar: JS depois da primeira pintura, 5 execuções (mediana)** | **91/90/89/96/89** | **1,06 s** | **2,63 s** | **296 ms** | **2,28 s** |

**A causa.** O modo simulado parte do carregamento observado e soma ao FCP e ao LCP tudo o que terminou antes da primeira pintura observada. Na home, o JS (o `index` e os 40 `modulepreload`, ~175 KB gzip) chegava e rodava a hidratação antes de a página pintar. Com isso entravam na conta a rede do JS e o tempo de CPU dele multiplicado por 4. Foram descartados com medição: blur de vidro (`backdrop-filter`), sombras e filtros, animações infinitas, `font-display: optional`. Nenhum deles adiantou a pintura.

**O que mudou:**

1. `src/lib/js-depois-da-pintura.ts`, aplicado em `src/server.ts`, **só na home**.
   - Tira os `modulepreload` de `/assets/` do `<head>`.
   - Troca o `<script type="module">` de entrada por um carregador inline.
   - O carregador devolve os mesmos preloads e o mesmo script no primeiro destes eventos: a primeira pintura com conteúdo (`PerformanceObserver` de `paint`), o primeiro toque ou tecla, ou 3 s.
   - O HTML do SSR já é a página inteira. WhatsApp, telefone e mapa são links e funcionam sem JS.
   - Os cliques anteriores à hidratação continuam medidos (`SCRIPT_CLIQUES_ANTES` e o `gtm.linkClick` sintético).
   - A reescrita é feita em streaming. Os testes cobrem HTML cortado em qualquer ponto, pedaços de bytes que partem caracteres UTF-8 e emoji (par UTF-16) na fronteira.
2. `src/router.tsx`: a restauração de rolagem do TanStack pula a primeira renderização (a hidratação).
   - Sem posição salva, ela rolava para o topo e puxava de volta quem já tinha descido na página do SSR. O defeito já existia em produção; com o JS mais tarde, ficaria mais frequente.
   - Medido com Playwright, 412 e 1280 px, com e sem movimento reduzido: quem rola até 4000 px antes da hidratação continua em 4000. Antes da correção, voltava a 0.
   - Navegação entre páginas continua indo ao topo. "Voltar" e recarga continuam restaurando a posição.

**`content-visibility` testado e descartado.** Ele dava 96–97, mas as alturas estimadas faziam os links de âncora da home pousarem fora do alvo, tanto pelo Lenis quanto pelo navegador. Também atrapalhava a medição de contraste do axe e a captura de página inteira.

**O que ainda segura a nota (medido, não corrigido):**

- **TBT bimodal (73 a 355 ms).** O layout inicial (~2.090 objetos) e o re-layout de quando a Bricolage chega vêm antes da pintura, mas o modelo os põe depois do FCP simulado.
  - Quando a fonte chega antes do primeiro layout, não há re-layout e a nota vai a 96.
  - `text-wrap: pretty/balance` não pesa: sem eles, o layout cai de 121 para 99 ms observados e a nota não muda.
- **LCP simulado de 2,63 s.** Quem segura é a fonte de 75 KB (Bricolage variável com eixos `opsz` e `wght`), pré-carregada junto com a foto do LCP.
  - Bloqueando a fonte no experimento, o LCP cai para 1,96 s.
  - Bloqueando as fotos `lazy` perto da dobra, nada muda.
  - Alavanca futura: subconjunto menor da fonte. Fixar o `opsz` mudaria o desenho das letras, então não entra.

**Custo aceito:** em rede lenta a hidratação começa depois da primeira pintura, e não em paralelo a ela. O toque em link funciona sem JS, e o primeiro toque em qualquer lugar dispara a carga na hora.

**Outras páginas:** implantes e ortodontia não mudam nesta rodada. Local (simulado) elas dão 77–78 e 82–83; no PageSpeed de produção de 04/12, ~02h20, deram 98 e 96. O local é pessimista porque, neste ambiente, a primeira pintura observada sai 600–700 ms mais tarde. A confirmação da home vem do PageSpeed de produção depois do deploy.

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
