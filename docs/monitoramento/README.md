# Protocolo de monitoramento

Esta pasta guarda as **medições** de presença da JP em respostas de IA e a leitura pública de concorrentes. Os scripts ficam em `scripts/`; a lógica testada, em `src/lib/aeo/` e `src/lib/monitor/`. Metodologia e leitura das métricas: `docs/auditoria/AEO-GEO-MONITORAMENTO.md`.

## O que fica aqui

| Caminho                                  | O que é                                                        | Regra de escrita                                           |
| ---------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------- |
| `aeo/AAAA-MM.jsonl`                      | Uma linha por consulta de IA tentada (esquema v2)              | Só anexa (`append`); linha existente nunca é alterada      |
| `aeo/resumo-<runId>.json`                | Resumo imutável de cada rodada (plano, teto, gasto, métricas)  | Gravado com `wx`: se existir, falha em vez de sobrescrever |
| `concorrentes/AAAA-MM-DD.json` (e `-2`…) | Snapshot de cada rodada do monitor de concorrentes             | Gravado com `wx`; segunda rodada no dia vira `-2`          |
| `concorrentes.json`                      | **Legado** do primeiro retrato (texto integral, com 403 falso) | Não é mais lido nem escrito; ver "Legado"                  |

## Protocolo de uma rodada de IA

1. **Simular** (padrão, sem custo): `node scripts/monitor-aeo.mjs`. Confira perguntas, plataformas com chave e custo estimado.
2. **Decidir o teto** com o dono: `--limite` (total de consultas) e `--teto-usd` (gasto máximo estimado). Os preços são estimativa; confira a tabela do provedor.
3. **Executar** só com autorização: `node scripts/monitor-aeo.mjs --executar --limite N --teto-usd X`, com as chaves em variáveis de ambiente (`OPENAI_API_KEY`, `PERPLEXITY_API_KEY`, `GEMINI_API_KEY`). Nunca colocar chave em arquivo versionado, comando salvo ou log.
4. **Ler** o resumo da rodada. Taxa `indisponível` não é zero: significa que não houve consulta válida (erro, sem credencial ou resposta vazia).
5. **Versionar** o `.jsonl` e o `resumo-<runId>.json` da rodada; nunca editar um registro antigo. Corrigir erro de medição é uma nova rodada ou uma nota, não uma edição.

Compare rodadas com o mesmo conjunto de perguntas e a mesma versão do esquema. Resposta de IA varia entre chamadas; amostra pequena não é tendência. Use `--tipo descoberta` quando o objetivo for a métrica principal.

## Protocolo de concorrentes

`node scripts/monitor-concorrentes.mjs` imprime; `--gravar` cria o snapshot do dia; `--texto` mostra títulos/H1/H2 só no console.

- Só **HTML público**, uma requisição por vez, com pausa. Respeita `robots.txt` (RFC 9309: `Allow`, curingas, grupo do nosso agente). `robots.txt` fora do ar (5xx, **429** ou rede) significa **não coletar**, e o motivo fica gravado na lacuna. O redirecionamento do `robots.txt` é seguido até 5 saltos dentro do mesmo site (inclusive apex <-> www do mesmo domínio); para outro domínio vira lacuna.
- Guarda **só metadados e hashes** (título, descrição, H1, H2, tipos de JSON-LD, nº de URLs do sitemap, hash do corpo normalizado). Não guarda texto de terceiros.
- **403, erro de rede, robots negado e corpo vazio são lacuna**, não retrato. Lacuna não gera "mudou" (nem `urlsNoSitemap` com `null` de um dos lados) e aparece em `cobertura` (por exemplo `3/4`).
- Três lacunas seguidas do mesmo concorrente viram **pendência manual**: alguém abre no navegador e confere. **Nunca** contornar bloqueio, trocar User-Agent ou usar proxy.
- Concorrente sem URL em `scripts/monitor-concorrentes.json` aparece como "pendente de identificação"; a URL é coletada por uma pessoa, da página oficial da unidade da região.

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

`concorrentes.json` é o formato antigo: guarda texto integral de terceiros e registra o 403 do Sorridents como retrato. O monitor atual não o lê. Pode ser removido do repositório quando o dono aprovar; enquanto isso, não use como base de comparação.
