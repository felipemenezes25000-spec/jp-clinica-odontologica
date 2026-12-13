# Relatório final — Prompt Mestre SEO/AEO/GEO (13/12/2026)

> Documento **histórico** desta rodada. Ele confronta o `JP_Clinica_Prompt_Mestre_SEO_AEO_GEO.md` com o site no ar depois da publicação do Olympus (`d5c4381`, ajuste `5f40105`). O estado vigente de cada área continua nos documentos vivos de `docs/auditoria/`. As pendências humanas continuam no quadro único H01–H22 de `ENCERRAMENTO-FINAL.md`, e este relatório não abre um quadro paralelo.

## 1. Resultado executivo

- **Base:** `main` em `5f40105`, igual a `origin/main`. Produção em `X-JP-Build: 5f401058f59a`, conferido no cabeçalho em 13/12/2026.
- **Diagnóstico:** o site já cumpria quase todo o prompt (P0 e P1), por causa das rodadas de 02 a 12/12 (robots com política por robô de IA, sitemap travado por assinatura, `llms.txt`, grafo JSON-LD com `@id`, autoria e revisão da RT nos guias, NAP de fonte única, monitor diário). Nesta rodada, a auditoria das **275 URLs do sitemap** e dos **273 HTMLs do catálogo** achou só quatro problemas reais, todos corrigidos no código:
  1. **P0 de migração:** a publicação do Olympus tirou 13 URLs do sitemap (odontologia do esporte), e todas passaram a responder 404. Quatro delas têm uma página atual com a mesma intenção e agora recebem 308. As outras nove continuam em 404 de propósito (`mapa-de-redirecionamentos.csv`).
  2. **P1 de URL duplicada:** qualquer página com barra final (`/tratamentos/`) respondia 200 com cópia do HTML. O canonical já apontava para a forma sem barra, mas agora a URL com barra recebe 308.
  3. **Acessibilidade (WCAG 1.3.1):** `/conteudo`, `/tratamentos` e `/duvidas` pulavam de `h1` para `h3`. O Lighthouse dava 98 em `/conteudo`. Entrou um `h2` só para leitor de tela antes de cada grade, sem mudança visual.
  4. **Acessibilidade (WCAG 2.5.3, nome acessível × texto visível):** o selo da nota na home e o botão do tour tinham rótulo diferente do texto na tela.
- **Hipóteses do prompt não confirmadas:** a divergência de "8 × 15 tratamentos" na home era de versões diferentes. Hoje a produção é igual ao HEAD (15 tratamentos, mesmo SHA). `robots.txt` existe e responde 200. A nota 4,6 com 215 avaliações tem fonte e data no site. A ficha com 4,5 e quatro avaliações em diretório externo é o item H18.
- **Publicação:** **no ar** desde 13/12/2026 às 18:58, em `dpl_8SXHFDWvjBCZFcPANs2GqKacEA47` (`11f9a44`), com autorização do Felipe no chat. Ver a seção 9.

## 2. Cobertura de rotas

- **Descobertas:** 275 no sitemap, todas canônicas, 200 e indexáveis. São 273 páginas do catálogo Olympus (1 home, 7 institucionais, 2 índices, 15 tratamentos, 248 guias) e 2 rotas dinâmicas do TanStack (`/carreiras`, `/politica-de-privacidade`). Inventário completo em `inventario-de-rotas.csv`.
- **Auditadas no ar:** `node scripts/auditar-seo.mjs` rastreou 276 URLs e auditou o HTML das 275 canônicas. O único alerta foram 5 `og:image` com "fetch failed" (rede). Conferidas uma a uma depois, as 5 respondem 200 `image/webp`.
- **Auditadas offline (catálogo):** sem link interno quebrado, sem link com barra final, sem página órfã, um `h1` por página, `alt` em todas as imagens, JSON-LD válido em todas, título com no máximo 60 caracteres e descrição entre 110 e 160.
- **Não testadas:** o Lighthouse não passou pelas 275 URLs (só por 7 modelos de página). Rotas de anúncio, `/carreiras` e `/politica-de-privacidade` ficaram fora do Lighthouse, mas estão cobertas pelo E2E público.
- **Redirects:** 4 novos (308), a regra de barra final (308) e os aliases de host e HTTPS, que já existiam na Vercel. `http://jpclinicaodontologica.com.br` ainda faz dois saltos e depende do painel de domínios (seção 7).

## 3. Métricas (laboratório, produção `5f40105`, antes das correções desta rodada)

| Rota                                                   | Perfil  | Desempenho | Acessib. | Boas práticas | SEO | LCP   | TBT   | CLS   | Fonte                                                           |
| ------------------------------------------------------ | ------- | ---------- | -------- | ------------- | --- | ----- | ----- | ----- | --------------------------------------------------------------- |
| `/`                                                    | celular | 100        | 100      | 100           | 100 | 1,7 s | 0 ms  | 0     | pagespeed.web.dev, LH 13.7.0, 18:29                             |
| `/`                                                    | desktop | 100        | 100      | 100           | 100 | 0,4 s | 0 ms  | 0,002 | pagespeed.web.dev                                               |
| `/conteudo`                                            | celular | 100        | **98**   | 100           | 100 | 1,7 s | 0 ms  | 0,009 | pagespeed.web.dev (98 = ordem dos títulos, corrigida no código) |
| `/tratamentos/implantes-dentarios`                     | celular | 99         | 100      | 100           | 100 | 1,7 s | 90 ms | 0     | pagespeed.web.dev                                               |
| `/conteudo/sono-e-viagens-com-alinhadores`             | celular | 100        | 100      | 100           | 100 | 1,7 s | 0 ms  | 0     | pagespeed.web.dev                                               |
| `/convenios`, `/como-chegar`, `/urgencia-odontologica` | celular | não medido | 100      | 100           | 100 | —     | —     | —     | Lighthouse 13.4.1 (DevTools), sem a categoria desempenho        |

Uma execução por rota: a cota anônima da API do PageSpeed acabou e a interface web foi usada manualmente. Não há mediana de 3 execuções. **Campo (CrUX):** "Nenhum dado" em todas as rotas. Não existe p75 de usuários reais, e o INP não foi medido. Os números depois das correções só existirão após um deploy autorizado.

## 4. Alterações por domínio

| Domínio        | Alteração                                                                      | Arquivo                                                      | Teste                                                                                                    |
| -------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| SEO técnico    | 308 das URLs removidas que têm equivalente                                     | `src/lib/redirecionamentos.ts`, `src/server.ts`              | `src/lib/redirecionamentos.test.ts` (destino no sitemap, origem fora dele, query preservada, GET e HEAD) |
| SEO técnico    | 308 da barra final para a canônica                                             | `src/lib/olympus.ts`                                         | `src/lib/olympus.test.ts`                                                                                |
| Acessibilidade | `h2` oculto nos três índices                                                   | `olympus/build.py` (`count()`), `public/olympus.css` (`.sr`) | varredura do catálogo: 0 saltos de título em 273 páginas                                                 |
| Acessibilidade | rótulo da nota que começa pelo texto visível; "Tour pela clínica" no selo      | `olympus/build.py`                                           | axe `label-content-name-mismatch` (ver seção 8)                                                          |
| Documentação   | este relatório, inventário, mapa de redirecionamentos e matriz de conformidade | `docs/auditoria/seo-aeo-geo/`                                | —                                                                                                        |

Não entrou nenhuma página nova. `/equipe` e `/politica-editorial`, sugeridas pelo prompt, não foram criadas: a equipe está em `/sobre` e a política editorial depende de texto aprovado pela clínica (seção 6).

## 5. Testes executados

| Comando real                                                            | Ambiente                                   | Resultado                                                                                                    |
| ----------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `npx tsc --noEmit`                                                      | local, Windows, Node 24                    | 0 erros (antes da mudança)                                                                                   |
| `npx eslint src scripts e2e`                                            | local                                      | 0 erros e 6 avisos antigos (crc/rh), antes da mudança                                                        |
| `npm ci`                                                                | local                                      | ok: o `node_modules` estava defasado em relação ao lockfile de `d5c4381`                                     |
| `npx vitest run` (suíte inteira)                                        | local                                      | 225 arquivos e 3.517 testes ok (antes do `h2` oculto; os testes não leem o HTML do catálogo)                 |
| `npx vitest run` de redirecionamentos, olympus e server                 | local                                      | 35 de 35 ok                                                                                                  |
| `python olympus/validate.py`                                            | local, `PYTHONUTF8=1`                      | ok: 276 títulos únicos, dados estruturados e links locais válidos                                            |
| `npx playwright test --config playwright.publico.config.ts`             | build de produção local, desktop e Pixel 7 | 1ª: 364 ok, 65 pulados, 3 falhas de tempo; 2ª: 366 ok, 1 falha de tempo; todas passam isoladas (`qa-e2e.md`) |
| `node scripts/auditar-seo.mjs https://www.jpclinicaodontologica.com.br` | produção                                   | 275 de 275 canônicas auditadas; 5 alertas de rede descartados                                                |

## 6. Fatos e conteúdo pendentes de aprovação

Nada novo foi publicado sem fonte. Pendências que já existem no quadro H01–H22 e afetam este prompt:

| Informação                                                                               | Onde está                    | Próxima ação                                                                                                                                           |
| ---------------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Inscrição da clínica CRO-SP 4491 (lida no letreiro da fachada)                           | `olympus/clinic.json`        | clínica confirmar por documento (`regras-cfo-publicidade`, art. 43)                                                                                    |
| Estacionamento, sábado, ônibus, exames da 1ª consulta, acompanhante na consulta infantil | H15 (`CHECKLIST-CLINICA.md`) | clínica responder                                                                                                                                      |
| Frases clínicas sem fonte primária                                                       | H16                          | RT conferir                                                                                                                                            |
| Política editorial pública (`/politica-editorial`)                                       | não existe                   | aprovar o texto antes de criar a página. O processo real (RT aprova o texto e a versão é travada por hash) está documentado em `AUTORIDADE-CLINICA.md` |
| Nota e total de avaliações (4,6 e 215 em 04/12)                                          | home e `/sobre`              | atualizar com a data quando a clínica conferir o Perfil (memória de 04/12: 216)                                                                        |

## 7. Backlog externo

| Tarefa                                                                                                                                                                          | Acesso necessário            | Prioridade |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ---------- |
| Fazer `http://jpclinicaodontologica.com.br` ir direto para `https://www…` (hoje são dois 308)                                                                                   | painel de domínios da Vercel | P3         |
| Search Console: pedir indexação de `/urgencia-odontologica`, `/como-chegar`, `/sobre` e `/primeira-consulta` (a cota de 13/12 acabou depois de 7 pedidos; sitemap já reenviado) | H11, conta `authuser=2`      | P1         |
| Bing Webmaster com conta da JP, sitemap e IndexNow das URLs alteradas                                                                                                           | H13                          | P1         |
| ~~IndexNow das origens redirecionadas e das páginas alteradas~~: feito em 13/12, HTTP 200 para 275 + 13 URLs                                                                    | `scripts/indexnow.mjs`       | feito      |
| Monitor AEO/GEO pago (baseline de 40 a 60 perguntas)                                                                                                                            | H10 (chaves e teto)          | P2         |
| Diretórios e fichas duplicadas                                                                                                                                                  | H18                          | P2         |

## 8. Riscos, decisões e rollback

- **Decisões:**
  - Redirect só quando há a mesma intenção. Protetor bucal e odontologia do esporte ficaram em 404 e não em 410: as duas respostas são aceitas pelo prompt, e o 404 já existe e é testado.
  - O `h2` oculto foi preferido a trocar `h3` por `h2` nos cartões, porque a troca mudaria o CSS de três grades.
  - A home continua com o `h1` do slogan aprovado ("Seu sorriso, por inteiro…"). O título da página já diz "Dentista na Freguesia do Ó, SP", e mudar o `h1` é decisão de design da clínica.
- **Limitação conhecida:** o anel do botão do tour repete "TOUR PELA CLÍNICA ·" duas vezes. A regra heurística do axe compara o rótulo com o texto repetido e continua acusando (Lighthouse local depois da correção: só esse item, com acessibilidade 100), mesmo com o nome acessível agora igual ao texto visível ("Tour pela clínica"). O selo da nota deixou de ser acusado, e `/conteudo` passou de 98 para 100 no Lighthouse local.
- **Ambiente:** `npm run build` chama `python3`, que nesta máquina Windows é só o atalho da Microsoft Store, e `build.py` lê JSON sem `encoding`, o que quebra em cp1252. Local, rodou com `PYTHONUTF8=1` e um atalho `python3.cmd` fora do repositório. Na Vercel (Linux) os dois funcionam.
- **Rollback:** reverter o commit desta rodada. Os redirects são 308 com `max-age` de 1 dia, e o navegador guarda o 308. Para desfazer de vez, a origem precisa voltar a ter página, e não só perder a regra.

## 9. Status final

- [x] Pronto para revisão
- [x] Pronto para produção: CI de `11f9a44` com 4 de 4 verdes
- [x] Publicado com verificação pós-deploy: `dpl_8SXHFDWvjBCZFcPANs2GqKacEA47`, autorizado pelo Felipe no chat em 13/12

O deploy foi feito pela CLI, a partir de uma worktree destacada igual a `origin/main` (`docs/auditoria/RUNBOOK-OPERACAO.md`). Resultado do smoke:

- `verificar-producao --esperar-sha 11f9a44`: 289 URLs, nenhum problema.
- `auditar-seo`: 275 de 275 canônicas. Os únicos alertas foram 5 `og:image` com "fetch failed" no minuto em que a rede local caiu.
- `medir-bundle --limites`: dentro do orçamento.
- `curl` nas 4 origens (308 com query), em `/convenios/` (308) e nas URLs sem equivalente (404).
- `llms.txt` e `llms-full.txt` sem URL removida.
- IndexNow: HTTP 200 para 275 + 13 URLs.

Rollback: `npx vercel promote dpl_HgjxfdvMrMVzYEMidSuYAudPj33K --yes` (`5f40105`). **Search Console (13/12, conta `authuser=2`):** o sitemap foi reenviado e está "Processado", com 275 páginas encontradas. Pedidos de indexação aceitos para 7 URLs: `/`, `/tratamentos`, `/conteudo`, `/duvidas`, `/convenios`, `/tratamentos/implantes-dentarios` e `/tratamentos/alinhadores-transparentes`. A cota diária acabou em `/urgencia-odontologica`. Na inspeção, `/duvidas`, `/convenios`, implantes e `/como-chegar` aparecem como "Detectada, mas não indexada", e o relatório de páginas mostra só 13 indexadas (dado com atraso). **Próximo dia:** pedir `/urgencia-odontologica`, `/como-chegar`, `/sobre` e `/primeira-consulta`.
