# Analytics e conversões

> Rodada de 03/12/2026 sobre a `main` em `0b81749` (PR #14), branch `claude/finalizacao-360`. Versões anteriores: `historico/`.

## Medido em produção (03/12)

- GTM `GTM-TV9TN55M` e GA4 `G-523WBTJLEP` ativos; Google Ads (`AW-…`) via Consent Mode — com consentimento recusado, só pings sem cookie (`ccm/collect`).
- **Nenhuma requisição ao Meta Pixel** em produção: `VITE_META_PIXEL_ID` não está configurado (ou o Pixel está desligado). Toda a minimização para a Meta está pronta para quando for ligado.

## Mudança desta rodada

GTM adiado: `gtm.start` gravado na hora; `gtm.js` pedido após `load` (ociosidade, teto 1,5 s) ou na 1ª interação. Eventos ficam na fila do `dataLayer`. Risco: visitas que saem em <1,5 s sem tocar em nada podem não ser contadas. **Comparar sessões GA4 das duas semanas antes e depois.**

## Funil

Visualização (GA4) → treatment_view → clique (`generate_lead`, lead_stage=intencao / contact_click) → formulário (lead_stage=formulario_enviado) → conversa recebida (CRC) → agendamento → comparecimento → tratamento (CRC). As 4 últimas etapas só existem no CRC.

## Conversões offline (arquitetura proposta, não implementada)

CRC guarda `gclid/gbraid/wbraid` (já capturados na atribuição) por conversa → job diário envia ao Google Ads só {click id, nome da etapa, data, valor opcional agregado}. Meta: CAPI com `event_id` + `fbclid`. Nada clínico, nome, telefone ou tratamento. Requer: base legal (jurídico), autorização, credenciais das contas.
