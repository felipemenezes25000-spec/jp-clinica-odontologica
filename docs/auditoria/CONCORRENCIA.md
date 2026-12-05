# Inteligência competitiva: catálogo, coleta e matriz de intenção

Estado em 04/12/2026. Protocolo de uso: `docs/monitoramento/README.md`. Código: `scripts/monitor-concorrentes.mjs` e `src/lib/monitor/` (`config`, `robots`, `http`, `coleta`, `retrato`, `snapshots`, `intencoes`).

## O que este monitor é (e não é)

Leitura **pública e educada** de páginas oficiais de unidades concorrentes da região (Freguesia do Ó), para saber o que elas publicam. Não mede tráfego, receita, posição em buscas nem qualidade clínica; não consulta Google Maps; não lê área logada; não guarda texto de terceiros (só hashes, contagens, vocabulário controlado, booleanos e o endereço comercial público).

## Catálogo (COMP-01), verificado em 04/12/2026

Verificação por busca web pública (uma por candidato) e, quando havia URL, um GET da página da unidade. Diretórios genéricos (comerciosaopaulo.com.br, Doctoralia) não são fonte de URL oficial.

| Concorrente                  | Unidade        | Endereço público (como publicado) | URL oficial                                | Situação                                                                                   |
| ---------------------------- | -------------- | --------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------ |
| OdontoCompany Freguesia do Ó | Freguesia do Ó | Av. Itaberaba, 1862               | `odontocompany.com/spfreguesiadoo`         | Site oficial, página da unidade, 200. Listicles de terceiros citam outra avenida: ignorado |
| Sorridents Freguesia do Ó    | Freguesia do Ó | Av. Itaberaba, 831                | `sorridents.com.br/unidade/freguesia-do-o` | Site oficial, página da unidade, 200 (em 03/12 o legado tinha tomado 403)                  |
| Oral Unic Freguesia do Ó     | Itaberaba      | Rua Parapuã, 197                  | `www.oralunic.com.br/freguesia-do-o-sp`    | Site oficial, página da unidade, 200 (apex redireciona para www)                           |
| Clínica Passioli             | —              | —                                 | **nenhuma**                                | `clinicapassioli.com.br` não resolve no DNS (www também); busca não achou ficha            |
| OIT Odontologia              | —              | —                                 | **nenhuma**                                | Busca pública só retornou diretórios genéricos; pendente de identificação humana           |
| Ridere                       | —              | —                                 | **nenhuma**                                | Idem                                                                                       |
| Sensitive Odonto             | —              | —                                 | **nenhuma**                                | Idem                                                                                       |
| Odontomais                   | —              | —                                 | **nenhuma**                                | Idem; nome genérico, possível rede: não assumir                                            |
| C&P Odontologia              | —              | —                                 | **nenhuma**                                | Idem                                                                                       |
| Gisela Borin                 | —              | —                                 | **nenhuma**                                | Busca só retornou homônimos aproximados; provável profissional autônoma                    |

O endereço do OdontoCompany veio do texto da própria página (extraído por regex); conferir manualmente. O endereço do Sorridents e o do Oral Unic batem com o que a coleta leu das páginas (Sorridents: texto; Oral Unic: dado estruturado da página). O CEP do Sorridents não está gravado em nenhum snapshot (só o indicador de que a página mostra um CEP), por isso saiu do catálogo até alguém conferir na página. O CEP do Oral Unic foi publicado pelo site como "02 831-000" (com espaço); o snapshot de 2026-12-04 guarda o valor como publicado e é imutável, e a extração passou a normalizar o CEP (ou descartá-lo se não for CEP), então o próximo retrato pode acusar uma mudança de endereço que é só correção de formato. Marcas de rede têm `rede: true`: a validação exige URL da **unidade** (nunca da raiz da rede) e unidade informada.

**Pendências humanas do catálogo**: localizar site ou ficha oficial de Passioli, OIT, Ridere, Sensitive, Odontomais, C&P e Gisela Borin (conferir também no cadastro do CROSP, sem coletar dado de paciente). Até lá ficam como "pendente de identificação"; nenhuma URL foi inventada.

## Coleta real de 04/12/2026 (primeiro retrato do esquema 2)

Uma rodada com `--gravar`, só HTML público permitido pelo `robots.txt`, pausa de 1 s entre requisições, sem Google Maps. Arquivo: `docs/monitoramento/concorrentes/2026-12-04.json` (relatório: `mudancas-2026-12.md`). Cobertura **3/3** (todos os com URL responderam 200 e os robots permitiram). Não houve 403, timeout nem negativa de robots nesta rodada, então não há lacuna a registrar além dos 7 sem URL.

Leituras que importam (todas OBSERVADAS, nenhuma conclusão sobre SEO ou desempenho):

- O canonical do Sorridents aponta para `sorridents.com.br/unidade/` (a raiz das unidades), diferente da URL da unidade; o do Oral Unic coincide com a URL; o da OdontoCompany não foi lido (sem tag). Isso é um fato da página, não um diagnóstico.
- O sitemap do Sorridents tem 1.060 URLs (a rede inteira); só URLs sob o caminho da unidade contam para serviços, para não atribuir ao bairro o que é de outra unidade.
- Os campos de serviço por página vêm de título, descrição, headings e links; página renderizada por JavaScript pode parecer mais pobre do que é.

Primeira rodada: não há retrato anterior, logo não há diff. A comparação começa na rodada seguinte.

## Robots (RFC 9309) e limites

Endurecimentos desta entrega, todos com teste: 401, 403 e 429 no `robots.txt` = não coletar (404/410 = sem regras; 5xx e rede = não coletar); qualquer diretiva que não seja `User-agent` fecha a lista de agentes do grupo (um `Crawl-delay` entre dois `User-agent` não funde grupos); `Crawl-delay` do grupo vira pausa mínima (até 60 s; acima é lacuna); comparação de caminho com percent-encoding normalizado; casamento de curingas sem `RegExp` (padrão hostil como `/*a*a*a*b` não trava); robots lido até 500 KiB e HTML até 2 MiB em stream; cada salto de redirecionamento da página é reconferido contra o robots e o escopo (mesmo host; caminho diferente do da unidade vira lacuna).

Escolha conservadora: o RFC tolera tratar 401/403 do robots como "sem regras", mas um 403 costuma ser WAF recusando robô; o monitor trata como bloqueio e registra a lacuna. `Sitemap` entre `User-agent` não fecha o grupo (é diretiva global).

## Matriz de intenção (COMP-02)

`node scripts/monitor-concorrentes.mjs --comparativo` lê os snapshots (não coleta) e imprime a matriz JP × concorrentes para familiar, odontopediatria, implantes, prótese, ortodontia, urgência e estética. Cada célula é `observado` (com URL e data), `não observado` (página lida sem o termo) ou `sem leitura` (lacuna, sem URL ou esquema 1). Inferência é uma seção separada, escrita por pessoa, e nunca conta como observado. A coluna da JP lista as páginas que o próprio site publica (o teste confere que todo tratamento de `src/lib/jp.ts` tem intenção mapeada). A matriz não afirma superioridade e traz a ressalva de que rank local depende de ponto geográfico, consulta, dispositivo e horário. Painéis de Search Console, SERP/Maps licenciado e AEO são arquivos próprios, fora da matriz.

## Limitações

Hash diz que algo mudou, não o quê (texto só no console com `--texto`); vocabulário controlado erra por omissão quando o site não escreve o termo; sinais locais são booleanos; um 403 numa rodada futura é lacuna, não prova de mudança; nada aqui estima tráfego, receita ou posição.

## Legado

`docs/monitoramento/concorrentes.json` (03/12) guardava texto integral de terceiros e um 403 como retrato. Os títulos e endereços úteis foram para a `observacao` do catálogo; o arquivo está aposentado (o monitor não o lê) e só deve ser removido com aprovação do dono.
