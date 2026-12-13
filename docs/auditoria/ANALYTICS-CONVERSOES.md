# Analytics e conversões

> Atualizado em 05/12/2026 (missão de encerramento). Estado de produção vigente: `STATUS-IMPLEMENTACAO.md`. Estado de cada item: `MATRIZ-ENCERRAMENTO.md`; pendências humanas: quadro único em `ENCERRAMENTO-FINAL.md`. A seção "Medido em produção" é de 03/12/2026 e não foi refeita aqui; o estado atual da medição está em `STATUS-IMPLEMENTACAO.md`. Versões anteriores: `historico/`.

## Versão local de 12/12/2026

O carregamento das tags exige aceite e uma visita institucional elegível. O formulário usa nome e telefone no POST de primeira parte. O link externo de WhatsApp leva uma mensagem genérica. As limitações da atribuição de mídia devem ser consideradas ao comparar períodos.

## Medido em produção (03/12)

- GTM `GTM-TV9TN55M` e GA4 `G-523WBTJLEP` ativos; Google Ads (`AW-…`) via Consent Mode — com consentimento recusado, só pings sem cookie (`ccm/collect`).
- **Nenhuma requisição ao Meta Pixel** em produção: `VITE_META_PIXEL_ID` não está configurado (ou o Pixel está desligado). Toda a minimização para a Meta está pronta para quando for ligado.

## Mudança desta rodada

GTM adiado: `gtm.start` gravado na hora; `gtm.js` pedido 8 s depois do `load` (e na ociosidade seguinte, teto 2 s), ou na hora em que a pessoa toca/aperta tecla num link; rolar ou tocar fora de link agenda para a ociosidade. Eventos ficam na fila do `dataLayer`. Risco: o `page_view` de quem sai em menos de ~8 s sem interagir pode não ser contado. **Comparar sessões GA4 das duas semanas antes e depois.**

Atualizado em 04/12/2026: o custo do GTM no celular (~250 ms de script, boa parte da tag do Google Ads da conta suspensa) pesava na nota de performance, daí os 8 s.

No build de revisão, o clique anterior ao carregamento do GTM usa apenas o destino institucional, com os parâmetros removidos. São aceitos os telefones e o WhatsApp da clínica. Validar os gatilhos nativos do contêiner na conta antes de publicar.

## Funil

O site registra intenções de contato. Agendamentos e comparecimentos devem ser apurados pelos totais internos do CRC, com acesso autorizado.

## Conversões offline e CAPI: NÃO APLICÁVEL — POLÍTICA/PRIVACIDADE

**Decisão (consulta às fontes oficiais em 2026-12-04):** o site **não envia** conversões offline ao Google Ads nem eventos à Conversions API (CAPI) da Meta, e não envia hash de e-mail ou telefone a nenhuma plataforma. Quem pede avaliação numa clínica odontológica declara, pelo próprio ato, interesse em um procedimento de saúde; o clique/lead com `gclid`/`fbclid` somado a etapa e tratamento seria dado de saúde ligado a identificador de anúncio.

Fontes oficiais consultadas em 2026-12-04:

- Google Ads, política de publicidade personalizada: [support.google.com/adspolicy/answer/143465](https://support.google.com/adspolicy/answer/143465). "Saúde" é categoria de interesse sensível; segmentos de dados do anunciante (remarketing), Customer Match, expansão de público e lookalike não são compatíveis com categorias sensíveis; não se compartilha PII com o Google por tags ou feeds.
- Google Ads, conversões avançadas: [support.google.com/google-ads/answer/9888656](https://support.google.com/google-ads/answer/9888656). Enviam e-mail, telefone, nome e endereço com hash SHA-256 ao Google. A página não traz exceção para dado de saúde e remete às políticas de dados do cliente; sem parecer jurídico e base legal, não se liga.
- Meta, Termos das Ferramentas de Negócios: [facebook.com/legal/terms/businesstools](https://www.facebook.com/legal/terms/businesstools). Proíbem enviar dados (inclusive pela Conversions API) baseados em informação de saúde ou financeira ou outras categorias sensíveis, e nomes de eventos/conversões que a sugiram; proíbem contato não criptografado e identificadores que a Meta não aceita.
- Meta, Padrões de Publicidade, Saúde e bem-estar: [transparency.meta.com/policies/ad-standards/restricted-goods-services/health-wellness](https://transparency.meta.com/policies/ad-standards/restricted-goods-services/health-wellness). Restrições de faixa etária e de abordagem em saúde e procedimentos estéticos. A página não é a que trata de dado enviado; a base da decisão é a dos Termos acima.

Estas são leituras de resumo das páginas, não parecer jurídico. Reavaliar se o jurídico autorizar por escrito e as políticas permitirem.

**Alternativa agregada interna (o que fazer em vez disso):** medir o funil no CRC, sem enviar nada a plataforma: cliques e leads por canal e por campanha (UTM/`gclid` guardados só no CRC, nunca devolvidos), com etapas (conversa recebida, agendamento, comparecimento) e contagens agregadas por período. Otimização de lance continua pelas conversões por clique já no contêiner (`generate_lead`), que passam pelo Consent Mode.

**Guarda:** `src/lib/analytics/sem-envio-offline.test.ts` reprova o build se o `src` ganhar chamada a upload de conversões do Ads, `/events` da Graph API (CAPI), carga `user_data`/`action_source` ou hash de e-mail/telefone/CPF. O `event_id` do `generate_lead` continua existindo só para deduplicação do Pixel (hoje desligado) e não alimenta nenhum envio de servidor.

## Rotas internas, `elementUrl` e contrato de privacidade (04/12/2026)

- **`/rh` e `/crc` não são medidas:** GTM, snippet de cliques anteriores à hidratação, `RastreioDeContato` e `rastrear()` calam-se nessas rotas (decisão pela URL em tempo de execução). `/rhum` e `/crc-vitrine` continuam medidas.
- **`gtm.elementUrl` do snippet sintético vai sem query** (sem `?text=`, sem telefone, sem `#`). O gatilho `wa.me|whatsapp` / `tel:` do Ads continua casando. O ouvinte nativo do GTM, depois que o `gtm.js` carrega, ainda envia a URL completa: restringir no contêiner (ver `SEGURANCA-LGPD.md`).
- **Contrato da versão de revisão de 12/12/2026.** Os eventos personalizados enviam o nome da ação, o canal de contato de vocabulário fechado e, no pedido de contato, um identificador aleatório exclusivo do evento. Parâmetros de campanha, identificadores de anúncio, endereço de página e texto de campos ficam fora da carga.
- **Anotação do snippet** (`gtm.elementUrl` agora sem query) não altera nenhum evento do dicionário abaixo.

## Dicionário de eventos do candidato de 12/12/2026

Fonte da verdade: `ESPECIFICACAO_DE_EVENTOS` em `src/lib/analytics/eventos.ts`. O teste `eventos-contrato.test.ts` falha se um evento ou parâmetro do código não aparecer nesta tabela, ou se a tabela citar um que o código não emite. Evento ou parâmetro novo = atualizar o código, esta tabela e passar pela revisão de privacidade.

**Regra de conversão:** `generate_lead` é a única conversão. Os demais são leitura de funil e não devem ser marcados como conversão em lugar nenhum.

**Destino:** todo evento entra no `dataLayer` (GTM → GA4/Ads, conforme o container). Só os que têm "Meta" na coluna vão ao Pixel, e só com o Pixel carregado (hoje desligado) e fora de páginas sensíveis.

**Consentimento:** todos. O Consent Mode v2 nasce negado no `<head>`; o Pixel nasce em `fbq('consent','revoke')`. Nada depende do aceite para o paciente falar com a clínica. Com o aceite, sobem `analytics_storage`, `ad_storage` e `ad_user_data`; **`ad_personalization` fica negado sempre** (desde 05/12/2026), para que o interesse por um tratamento não vire público de remarketing nem anúncio personalizado. Testes: `consentimento.test.ts` e `eventos-contrato.test.ts`.

| Evento           | Gatilho                                                                                                                          | Parâmetros no dataLayer                                                                                                                                                                                                    | Destino                                              | Não é enviado à Meta                           |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------- |
| `generate_lead`  | Clique em WhatsApp pedindo avaliação ou valores (`lead_stage=intencao`) ou envio do formulário (`lead_stage=formulario_enviado`) | `event_id`, `channel` | dataLayer; Meta `Lead` (só `channel`, com `eventID`) | tudo menos `channel`; nunca em página sensível |
| `contact_click`  | Clique em WhatsApp sem intenção comercial específica                                                                             | `channel` | dataLayer; Meta `Contact` (só `channel`)             | tudo menos `channel`; nunca em página sensível |
| `phone_click`    | Clique em link `tel:`                                                                                                            | `channel` | dataLayer; Meta `Contact` (só `channel`)             | tudo menos `channel`; nunca em página sensível |
| `treatment_view` | Abertura de página de tratamento (orgânica ou de anúncio), inclusive navegação interna                                           | Nenhum | dataLayer                                            | tudo (não existe `ViewContent`)                |
| `form_start`     | Primeiro foco em campo de formulário público                                                                                     | Nenhum | dataLayer                                            | tudo                                           |
| `form_submit`    | Envio de formulário público (acompanha `generate_lead`)                                                                          | Nenhum | dataLayer                                            | tudo                                           |
| `map_click`      | Clique em link do Google Maps                                                                                                    | Nenhum | dataLayer                                            | tudo                                           |
| `review_click`   | Clique no selo/link de avaliações                                                                                                | Nenhum | dataLayer                                            | tudo                                           |
| `career_view`    | Abertura de `/carreiras` ou de uma vaga                                                                                          | Nenhum | dataLayer                                            | tudo                                           |
| `career_apply`   | CTA para `/trabalhe-conosco` (`etapa=cta`) ou envio da candidatura (`etapa=submit`)                                              | Nenhum | dataLayer                                            | tudo                                           |

Outras entradas no `dataLayer` (não são `Evento`): `gtm.js` (início do container) e `jp_consentimento` (`jp_consentimento=aceito|recusado`, publicado depois do `consent update`).

### O que NUNCA é enviado

- Nome, telefone, e-mail, texto da mensagem do paciente ou qualquer campo digitado em formulário: nenhum evento os carrega (o formulário só informa o `id`/`name` dele).
- Dado clínico: sintoma, diagnóstico, resultado. O `treatment` é o slug da página visitada, só no `dataLayer`.
- À Meta: `treatment`, `pagina`, `rotulo`, `origem`, `landing_page`, UTMs e click ids. Lista de permitidos (`CAMPOS_PERMITIDOS_NA_META`): só `channel`.
- Ao Pixel, em `/conteudo`, `/tratamentos/*` e nas 8 URLs de anúncio: nem o script carrega (`decidirCargaDoPixel`), e `rastrear` não chama `fbq` ali. URL com `utm_term` (a palavra digitada na busca paga) também impede o carregamento.
- `autoConfig` do Pixel fica desligado antes do `init`: a Meta não lê rótulos de botão nem campos sozinha.

### Ordem dos scripts no `<head>` (testada em `scripts-ordem.test.ts`)

consentimento padrão negado → fila de cliques antes da hidratação → GTM (adiado) → Pixel.

### O que o repositório NÃO prova (AF-02)

O container GTM (`GTM-TV9TN55M`) não está versionado. Portanto, daqui, não é verificável que as tags de Ads/remarketing e Meta deixam de disparar em `/conteudo/*` e `/tratamentos/*`, nem que o container respeita o Consent Mode em todas as tags. Pendente, com acesso ao GTM: (1) exportar o container publicado para `docs/analytics/gtm-container.json`; (2) empurrar `jp_pagina_sensivel` no `dataLayer` a cada rota (alteração em `RastreioDeContato.tsx`, fora desta rodada) e usá-la como exceção nos gatilhos de remarketing e Meta; (3) decidir se `rotulo` (texto do botão, até 60 caracteres) deve sair dos eventos que não são `generate_lead`.

### Decisão do dono pendente: Lead da landing paga na Meta

Com a regra acima, o `generate_lead` feito em URL de anúncio **não** vai ao Pixel, para não mandar a URL do tratamento à Meta. Se a Meta virar canal pago, **não** usar a Conversions API para contornar essa regra: pelos Termos das Ferramentas de Negócios (ver a seção acima), dado de saúde não pode ir por CAPI. A opção é aceitar a medição agregada interna.
