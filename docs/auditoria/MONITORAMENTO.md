# Monitoramento

> Atualizado em 05/12/2026 (missão de encerramento). Procedimento completo de deploy, smoke, rollback e incidentes: `RUNBOOK-OPERACAO.md`. Periodicidade e donos: `PLANO-DE-MANUTENCAO.md`. A coluna "Estado" abaixo é a da rodada de 03/12; o estado vigente de cada item está em `MATRIZ-ENCERRAMENTO.md`.

| Rotina                                                                 | Como                                                                                         | Onde                                                                   | Estado                                                                                              |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Disponibilidade, cabeçalhos, 404, robots, llms.txt, JSON-LD, canonical | `node scripts/verificar-producao.mjs <base>` (lógica em `src/lib/monitor-producao/`)         | `.github/workflows/monitor-producao.yml`                               | diário; falha abre/atualiza UMA issue e ela fecha sozinha ao normalizar                             |
| SEO de produção                                                        | `node scripts/auditar-seo.mjs <base>`                                                        | idem                                                                   | implementado; prod: 12 páginas, 0 problemas                                                         |
| Orçamento de carregamento                                              | `node scripts/medir-bundle.mjs <base> --limites`                                             | idem + E2E                                                             | implementado; prod dentro do teto                                                                   |
| Concorrentes (HTML público, respeita robots.txt)                       | `node scripts/monitor-concorrentes.mjs --gravar`                                             | `docs/monitoramento/concorrentes.json`                                 | 1º retrato gravado (4 URLs; Sorridents responde 403 a robôs; Passioli falhou; 5 sem URL confirmada) |
| AEO via APIs oficiais                                                  | `OPENAI_API_KEY/PERPLEXITY_API_KEY/GEMINI_API_KEY node scripts/monitor-aeo.mjs --limite 20`  | `docs/monitoramento/aeo/AAAA-MM.jsonl`                                 | implementado; **nunca executado** (sem chaves)                                                      |
| IndexNow                                                               | `node scripts/indexnow.mjs` após deploy                                                      | —                                                                      | executado em 03/12 (HTTP 202)                                                                       |
| Indexação Google                                                       | Search Console API (somente leitura): `node scripts/relatorio-search-console.mjs --executar` | `.github/workflows/relatorio-search-console.yml` (semanal, sem commit) | código pronto; falta a conta de serviço (ver `docs/monitoramento/search-console/README.md`)         |

## Monitor diário de produção (OP-01)

O workflow `Monitor de produção` roda todo dia às 07:17 (Brasília) e por `workflow_dispatch`. Ele é só leitura contra o site; a única escrita é a issue do repositório.

**O que confere** (`scripts/verificar-producao.mjs`, lógica pura e testada em `src/lib/monitor-producao/`):

- Todas as URLs do `sitemap.xml` publicado (home, tratamentos, `/conteudo` e cada artigo) respondem 200, com canonical igual à própria URL do sitemap e JSON-LD parseável do tipo esperado (`Dentist` na home, `MedicalWebPage` em tratamentos e artigos).
- O sitemap XML tem a home, `/conteudo`, ao menos um artigo e um tratamento, sem URL repetida nem domínio misturado. O arquivo `sitemap.txt` deve ter exatamente as mesmas URLs, uma por linha.
- Slug inexistente devolve 404 de verdade em `/conteudo/…`, `/tratamentos/…` e na raiz (sem soft-404).
- `robots.txt` indica o sitemap XML e permite rastrear as páginas públicas. Os arquivos `llms.txt` e `llms-full.txt` listam todas as URLs canônicas desse sitemap. O texto integral recebe `X-Robots-Tag: noindex` para preservar a indexação das páginas originais.
- Cabeçalhos da home e de um artigo: `nosniff`, HSTS, `X-Frame-Options`, CSP em modo relatório com `report-uri /api/csp-relatorio` e nenhum `Set-Cookie`.
- `http://` redireciona para `https://`.
- Em seguida rodam `auditar-seo.mjs` (rastreia o sitemap, os links internos e o 404 de slug inexistente) e `medir-bundle.mjs --limites` (orçamento).

Os dois sitemaps seguem os formatos aceitos pelo Google. O XML registra a data da mudança significativa e o TXT traz uma URL absoluta por linha. A seleção usa as URLs canônicas do catálogo. [Guia de sitemaps do Google](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).

O Google usa o conteúdo acessível das páginas para seus recursos de IA. Os arquivos `llms*.txt` disponibilizam esse conteúdo aos agentes que optam por consultá-los. A diretiva `noindex` do arquivo integral pode ser lida porque ele permanece rastreável. [Guia de IA do Google](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), [guia de robots.txt](https://developers.google.com/search/docs/crawling-indexing/robots/intro).

**Como alerta.** Falha em qualquer passo abre uma issue com o título fixo `Monitor de produção: o site apresentou falhas` e o rótulo `monitor-producao`. Se já houver uma aberta, o corpo é atualizado e entra um comentário; a issue nunca duplica. Quando o job volta a passar, a issue é fechada com comentário. O corpo só leva caminhos públicos e mensagens técnicas (nada de dado pessoal ou de saúde).

**Limite de requisições.** Pedidos sequenciais com pausa de 150 ms, até 3 tentativas por pedido em erro de rede ou 5xx e teto de 150 URLs do sitemap. Se o sitemap passar do teto, o monitor reprova de propósito: suba `maxUrls` em `src/lib/monitor-producao/executar.ts`.

**Artigo novo não exige editar o monitor.** A lista vem do sitemap, e `src/lib/monitor-producao/monitor.test.ts` (contrato) prova que o monitor aprova exatamente o que os sitemaps XML e TXT, os catálogos de páginas públicas e os dois arquivos para agentes publicam, e reprova quando um deles diverge.

**Provar o alerta.** `workflow_dispatch` com `site = http://127.0.0.1:1` deve abrir a issue; uma nova execução com o campo vazio (produção) deve fechá-la. Ainda não foi executado no GitHub (o workflow só roda depois do merge).

## Versão no ar (cabeçalho `X-JP-Build`)

O servidor devolve `X-JP-Build: <sha curto>` (só o SHA do commit, sem dado pessoal). Como o deploy é pela CLI e `VERCEL_GIT_COMMIT_SHA` vem vazio, o SHA entra pelo comando de deploy (só com autorização do dono):

```
vercel deploy --prod --build-env JP_BUILD_SHA=$(git rev-parse --short=12 HEAD)
```

Sem a variável o build tenta `git rev-parse` e, se não houver `.git`, o cabeçalho some e o monitor só informa "não identificado" (não reprova). Conferir depois do deploy: `node scripts/verificar-producao.mjs https://www.jpclinicaodontologica.com.br --esperar-sha HEAD` (aceita um SHA ou `origin/main`); divergência ou ausência reprova. O cabeçalho acompanha o HTML em cache, o que é o certo: identifica o deploy que gerou a resposta.

## Incidente e rollback (runbook curto)

Versão completa, com a tabela de deploys e os casos que justificam rollback: `RUNBOOK-OPERACAO.md`.

1. **Ler a issue** `monitor-producao` e o log da execução citada nela. Reproduzir com `node scripts/verificar-producao.mjs https://www.jpclinicaodontologica.com.br`.
2. **Classificar**: falha de rede ou da Vercel (status page da Vercel; costuma sumir sozinha em minutos), regressão de código (comparar com o último deploy bom) ou dado/conteúdo (sitemap, `llms.txt`, artigo).
3. **Conter**: se o problema veio do último deploy, voltar para o deploy anterior. O deploy deste projeto é **local e manual**, pela Vercel CLI, e **só com autorização do dono**: o merge no GitHub não publica. O rollback também é um ato dele (`vercel rollback` ou `vercel promote` do deploy anterior, ou novo `vercel deploy --prod` a partir da `main` corrigida, trazendo antes `origin/main`).
4. **Corrigir** no código com teste que reproduza a falha; commit direto na `main`.
5. **Confirmar**: `workflow_dispatch` do monitor (ou o comando do passo 1) verde; a issue fecha sozinha na execução seguinte.
6. **Pós-deploy**: `node scripts/indexnow.mjs --desde <data do deploy anterior>` (simular antes de `--enviar`).

## Limitações conhecidas

- **Cache de borda e `gclid`/`fbclid`/`utm_*`.** `/conteudo` e os artigos já entram no cache de CDN (commit `e92908b`). A chave de cache da Vercel inclui a query string, então `/?gclid=…` é sempre MISS e o tráfego de anúncio não ganha o HIT da home. O HTML não depende desses parâmetros (o rastreio é no navegador), mas ignorar a query na chave exigiria configuração de roteamento na Vercel que só se valida com deploy autorizado pelo dono. Fica registrado como experimento, sem promessa de HIT para anúncio.
- O cache de borda (`comCacheDePaginaPublica`) não reescreve `Cache-Control` `private`/`no-store`/`no-cache`, nem resposta com `Vary: Cookie`/`Authorization`, nem pedido com `Authorization`.
- O redirecionamento do domínio sem `www` é conferido por fora (a configuração de DNS/domínio é da Vercel e não está no repositório): o monitor segue a cadeia http/https do apex e exige 308 para `https://www`.
- Todos os workflows declaram `permissions:` no topo desde 04/12/2026 (os `crc-*.yml` entraram na trilha A do encerramento; contrato em `src/lib/monitor-producao/workflows.test.ts`).

## Search Console e referências perecíveis

- **Relatório semanal do Search Console**: ver `docs/monitoramento/search-console/README.md`. Sem credencial ele diz "indisponível" e não grava número.
- **Referências que vencem** (obra do metrô em /como-chegar): `src/lib/monitor-producao/referencias.ts`. O monitor diário imprime um **aviso** (`! aviso:`) quando `revisarAte` passa; não falha o CI nem abre issue.
