# Relatório semanal do Search Console

Somente leitura, pela API oficial. Código: `scripts/relatorio-search-console.mjs` e `src/lib/search-console/`. Agendamento: `.github/workflows/relatorio-search-console.yml` (sem commit automático).

## Como usar

- `node scripts/relatorio-search-console.mjs`: **diagnóstico** (padrão). Não consulta nada.
- `node scripts/relatorio-search-console.mjs --executar`: consulta. Exige credencial só por variável de ambiente: `GSC_CREDENCIAIS_JSON` (JSON da conta de serviço) ou `GSC_CLIENT_EMAIL` + `GSC_PRIVATE_KEY`. `GSC_SITE_URL` é opcional (padrão: propriedade de prefixo `https://www.jpclinicaodontologica.com.br/`).
- Escopo: `webmasters.readonly`. A conta de serviço entra na propriedade como usuário **restrito** (só leitura).

## Honestidade dos números

- Sem credencial: `indisponível: sem credenciais`, saída 0 e resumo com `status: sem_credenciais` e **nenhum número** (nunca zero).
- Janela fixa de 7 dias que termina 3 dias antes de hoje (o Search Console atrasa); período, propriedade, fonte e `dataState` ficam gravados.
- A API omite consultas anônimas: o relatório mostra "cliques e impressões em consultas ocultas" (total sem a dimensão consulta menos a soma com ela) como **limitação**, não como zero.
- CTR é Σcliques ÷ Σimpressões; posição média é ponderada por impressões.
- Consultas com telefone, CPF ou e-mail são descartadas antes de gravar.
- Inspeção de URL só nas prioritárias e dentro da cota; nunca pede indexação.

## Saída

`AAAA-Wnn-<runId>.json` e `.md` nesta pasta, **sem sobrescrever**. Os arquivos não vão para o commit sem alguém revisar. Nenhum resultado real existe ainda: depende de o Felipe criar a conta de serviço.
