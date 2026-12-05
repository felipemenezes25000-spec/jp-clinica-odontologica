# Protocolo de monitoramento

Esta pasta guarda as **medições** de presença da JP em respostas de IA e a leitura pública de concorrentes. Os scripts ficam em `scripts/`; a lógica testada, em `src/lib/aeo/` e `src/lib/monitor/`. Metodologia e leitura das métricas: `docs/auditoria/AEO-GEO-MONITORAMENTO.md`.

## O que fica aqui

| Caminho                                  | O que é                                                         | Regra de escrita                                           |
| ---------------------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------- |
| `aeo/AAAA-MM.jsonl`                      | Uma linha por consulta de IA tentada (esquema v2)               | Só anexa (`append`); linha existente nunca é alterada      |
| `aeo/resumo-<runId>.json`                | Resumo imutável de cada rodada (plano, teto, gasto, métricas)   | Gravado com `wx`: se existir, falha em vez de sobrescrever |
| `concorrentes/AAAA-MM-DD.json` (e `-2`…) | Snapshot de cada rodada do monitor de concorrentes (esquema 2)  | Gravado com `wx`; segunda rodada no dia vira `-2`          |
| `concorrentes/mudancas-AAAA-MM.md`       | Relatório de mudanças e limitações, uma seção por rodada        | Só anexa; nunca reescreve rodada anterior                  |
| `concorrentes/comparativo-AAAA-MM-DD.md` | Matriz de intenção JP × concorrentes (`--comparativo --gravar`) | Gravado com `wx`                                           |
| `concorrentes.json`                      | **Legado** do primeiro retrato (texto integral, com 403 falso)  | Não é mais lido nem escrito; ver "Legado"                  |

## Protocolo de uma rodada de IA

1. **Simular** (padrão, sem custo): `node scripts/monitor-aeo.mjs`. Confira perguntas, plataformas com chave e custo estimado.
2. **Decidir o teto** com o dono: `--limite` (total de consultas) e `--teto-usd` (gasto máximo estimado). Os preços são estimativa; confira a tabela do provedor.
3. **Executar** só com autorização: `node scripts/monitor-aeo.mjs --executar --limite N --teto-usd X`, com as chaves em variáveis de ambiente (`OPENAI_API_KEY`, `PERPLEXITY_API_KEY`, `GEMINI_API_KEY`). Nunca colocar chave em arquivo versionado, comando salvo ou log.
4. **Ler** o resumo da rodada. Taxa `indisponível` não é zero: significa que não houve consulta válida (erro, sem credencial ou resposta vazia).
5. **Versionar** o `.jsonl` e o `resumo-<runId>.json` da rodada; nunca editar um registro antigo. Corrigir erro de medição é uma nova rodada ou uma nota, não uma edição.

Compare rodadas com o mesmo conjunto de perguntas e a mesma versão do esquema. Resposta de IA varia entre chamadas; amostra pequena não é tendência. Use `--tipo descoberta` quando o objetivo for a métrica principal.

## Protocolo de concorrentes

`node scripts/monitor-concorrentes.mjs` imprime; `--gravar` cria o snapshot do dia e anexa a rodada em `concorrentes/mudancas-AAAA-MM.md`; `--texto` mostra títulos/H1/H2 só no console; `--comparativo` é só **leitor** de snapshots (não coleta) e imprime a matriz de intenção JP × concorrentes (com `--gravar`, grava `concorrentes/comparativo-AAAA-MM-DD.md`).

- **Catálogo** (`scripts/monitor-concorrentes.json`): por concorrente `nome`, `unidade`, `endereco` público, `url`/`url_oficial` (página da UNIDADE, nunca da rede), `tipo_fonte` (`site_oficial`, `ficha_diretorio` ou `nenhuma`), `fonte`, `data_da_verificacao` e `observacao`. URL sem fonte e data é rejeitada; sem URL achada, fica `null` e aparece como "pendente de identificação" (nunca se inventa URL). Os campos `apelidos` e `dominios` continuam, porque o monitor de IA os usa. Detalhes e estado em `docs/auditoria/CONCORRENCIA.md`.
- Só **HTML público**, uma requisição por vez, com pausa mínima de 1 s (ou o `Crawl-delay` do grupo, até 60 s; acima disso é lacuna). Nunca consulta Google Maps.
- **robots.txt (RFC 9309)**: `Allow`, curingas, `$`, grupo do nosso agente (`JPClinicaMonitor`) com precedência sobre `*`, regra mais longa vence, percent-encoding normalizado. Qualquer diretiva que não seja `User-agent` fecha a lista de agentes do grupo. **Não coletar** quando o robots.txt está indisponível: 5xx, erro de rede, **401, 403 e 429** (escolha conservadora; 404/410 = sem regras). O redirecionamento do `robots.txt` é seguido até 5 saltos dentro do mesmo site (apex <-> www); outro domínio vira lacuna. Cada redirecionamento da **página** (até 3, mesmo host) é reconferido contra o robots, e destino em outro caminho vira lacuna (escopo da unidade).
- **Limites de leitura**: robots.txt até 500 KiB e HTML até 2 MiB (leitura em stream; o excedente é descartado e anotado).
- **Retrato (esquema 2)**, só observável: hashes de título, descrição, H1 e H2; canonical; meta robots; nº de links internos e externos (sem listar texto); tipos de JSON-LD; serviços por **vocabulário controlado** (familiar, odontopediatria, implantes, prótese, ortodontia, urgência, estética) detectados em título, descrição, headings e links; sinais locais como booleanos (telefone, endereço, CEP, bairro) e o endereço comercial público; nº de URLs e maior `lastmod` do sitemap; hash do corpo normalizado; `origem: "observado"`. Não guarda texto de terceiros. O esquema 1 (só hashes) continua legível; campos novos ausentes de um lado nunca viram "mudou".
- **403, erro de rede, robots negado e corpo vazio são lacuna**, não retrato. Lacuna não gera "mudou" e aparece em `cobertura` (por exemplo `3/4`). Lacuna não permite concluir nada sobre o SEO do concorrente.
- Três lacunas seguidas do mesmo concorrente viram **pendência manual**: alguém abre no navegador e confere. **Nunca** contornar bloqueio, trocar User-Agent ou usar proxy.
- **Diff entre execuções**: compara ok × ok com o último retrato ok do mesmo concorrente; o relatório `mudancas-AAAA-MM.md` lista campo, de e para (hashes), lacunas, pendentes e as **limitações** (hash diz que mudou, não o quê; página renderizada só por JavaScript parece pobre; nenhuma métrica de tráfego).
- **Matriz de intenção** (`--comparativo`): por intenção, `observado` (com URL e data), `não observado` (página lida sem o termo; não prova que o serviço não existe) ou `sem leitura` (lacuna, sem URL ou esquema 1). `Inferência` é seção separada, escrita por pessoa, e nunca conta como observado. Não afirma superioridade clínica nem mede posição: rank local depende de ponto geográfico, consulta, dispositivo e horário. Painéis de Search Console, SERP/Maps licenciado e AEO ficam em arquivos próprios, fora desta matriz.

## IndexNow

`node scripts/indexnow.mjs --desde <sha|AAAA-MM-DD>` **simula** (`--simular` é o padrão). O envio real exige `--enviar` e deve ser feito **só depois do deploy** (o buscador baixa a chave em `https://www.jpclinicaodontologica.com.br/<chave>.txt`).

- Só URLs do host canônico e só as alteradas (`--desde` compara o `lastmod` do `public/sitemap.xml`; `--urls` é lista explícita; `--tudo` é o reenvio total deliberado).
- `/rh`, `/crc`, `/api` e o `Disallow` do `robots.txt` nunca vão. Páginas sem `lastmod` no sitemap só entram por `--urls`.
- Não é ranqueamento: é um aviso de que a URL mudou.

## LGPD e limites

- As perguntas são genéricas e públicas; **nenhum dado de paciente, lead ou funcionário** entra em consulta, log, URL ou analytics.
- Só APIs oficiais com busca. **Nunca** automatizar interface de consumo (ChatGPT, Gemini, Perplexity logados), porque o resultado depende de conta e histórico e viola os termos.
- Não enviar nada a buscadores fora do IndexNow autorizado (nada de Search Console automatizado por aqui).
- Resposta de IA que afirmar algo errado sobre a clínica (preço, convênio, serviço) **não se corrige por aqui**: vira ajuste de conteúdo no site, revisado pela responsável técnica, e respeita a Res. CFO 196/2019 (sem promessa de resultado).

## Legado

`concorrentes.json` é o formato antigo: guardava texto integral de terceiros e registrava o 403 do Sorridents como retrato. O monitor atual não o lê. O que tinha de útil (títulos e endereços das unidades) foi movido para a `observacao` do catálogo; o arquivo fica **aposentado e só será removido com aprovação do dono** (o histórico do Git guarda o conteúdo). Não use como base de comparação; a primeira rodada do esquema 2 está em `concorrentes/`.
