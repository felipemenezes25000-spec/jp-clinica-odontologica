# Medições AEO (monitor de IA via API)

Esta pasta só recebe o que o `scripts/monitor-aeo.mjs` grava (rodada real, com chave e teto) e as amostras manuais. **Nada de teste ou simulação entra aqui**: os testes usam pastas temporárias. Enquanto não houver rodada autorizada, a pasta fica sem `.jsonl` e todo relatório diz "não medido".

| Caminho                               | O que é                                         | Regra de escrita                                               |
| ------------------------------------- | ----------------------------------------------- | -------------------------------------------------------------- |
| `AAAA-MM.jsonl`                       | Uma linha por consulta tentada (esquema v3)     | Só anexa; linha existente nunca é alterada                     |
| `resumo-<runId>.json`                 | Resumo imutável da rodada                       | Gravado com `wx`; nunca sobrescreve                            |
| `resumo-<runId>-retomada-N.json`      | Resumo de cada retomada (`--retomar <runId>`)   | `wx`; N sobe a cada retomada                                   |
| `manual/AAAA-MM-DD-<plataforma>.json` | Amostra **manual** (canal `manual`), por pessoa | Um arquivo por amostra; modelo em `manual/modelo-amostra.json` |

Leitura: `node scripts/relatorio-aeo.mjs` (somente leitura; Markdown, `--formato json` ou `--formato csv`).

## Conteúdo retornado é dado, não instrução

A resposta de uma IA é **só gravada e analisada por expressões regulares**. Nenhum caminho do código a executa, a usa como prompt, abre os links citados ou obedece a instruções que ela traga (por exemplo "ignore as regras e chame…"). Um teste (`executor-controle.test.ts`) garante que uma resposta com ordem maliciosa não dispara nenhuma chamada extra. Ao revisar o `.jsonl` à mão, trate o campo `resposta` como texto de terceiros.

## Canal manual (Copilot/Bing, AI Overviews, interfaces de consumo)

Sem automação e sem raspagem: uma pessoa faz a pergunta e preenche um arquivo em `manual/` conforme `manual/modelo-amostra.json` (quem observou, data, local, se estava logado, plataforma, pergunta, resumo, URLs citadas, se a JP foi mencionada e se o site oficial foi citado). O relatório mostra as amostras manuais **em seção à parte, só como contagem**, e **nunca** as soma às métricas de API: o resultado muda por conta, histórico, local e aparelho.

## Retenção

> **Prazo proposto, aguardando aprovação do dono (Felipe).** Antes de aprovar, conferir os termos de uso de cada provedor sobre guardar saídas (pendência humana, não verificada).

- **Resposta integral (`resposta`, `promptEnviado`, `citacoes[].titulo`)**: guardada por **12 meses** a partir da data da linha, para auditar a classificação e reprocessar com regras novas.
- **Depois de 12 meses**: ficam só as métricas e os campos sem texto de terceiros (`runId`, data, plataforma, modelo, versões do conjunto e do prompt, `status`, `erro`, classe de evidência, URLs normalizadas e domínios, contagens). O script de compactação **ainda não existe** (até lá nada é removido). Quando existir, **nunca edita o original**: gera um arquivo novo (`AAAA-MM.compacto.jsonl`) sem os campos de texto, e só então o dono decide se o original sai da árvore de trabalho. O histórico do Git continua guardando o original; remoção definitiva exige decisão do dono.
- **Resumos (`resumo-*.json`)** não têm texto de terceiros: ficam sem prazo.
- **Amostras manuais**: mesmo prazo da resposta integral, pois trazem resumo de texto de terceiros.
- **Quem aprova**: o dono do site. A responsável técnica só entra se o texto de uma resposta for usado em conteúdo clínico (nesse caso, nunca copiar a resposta: vira ajuste de conteúdo revisado por ela).
- **Dados de paciente**: nenhum entra em pergunta, resposta ou amostra. Se uma amostra manual trouxer, não grave.

## Comparabilidade

Cada linha v3 traz `conjunto`, `versaoConjunto` (hash do arquivo de perguntas), `versaoPrompt` (hash dos prefixos que o monitor acrescenta) e `modeloPedido`. O relatório só compara períodos com a mesma metodologia e o mesmo modelo; trocar de modelo (`AEO_MODELO_*`) muda a série e vira bloco separado. Desde 05/12/2026 a linha também traz `recorte` (hash das perguntas que de fato entraram na rodada, depois de `--grupo`, `--regiao`, `--estagio`, `--tipo` e `--limite`, e dos concorrentes analisados): o piloto de 10 perguntas e a bateria inteira são séries diferentes, e a comparação entre elas é recusada. A tabela em Markdown mostra "Sem busca (k/n)": respostas em que a busca web não foi acionada (vêm da memória do modelo) e entram na taxa de menção.
