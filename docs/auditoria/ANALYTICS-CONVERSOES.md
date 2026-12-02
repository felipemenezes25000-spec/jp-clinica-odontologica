# Analytics e conversões

> Rodada de 02/12/2026 sobre a `main` em `b108aea` (PR #13). Evidência entre parênteses. Documentos das rodadas anteriores: `historico/2026-12-02-rodadas-1-a-3/`.

| Etapa                                     | Onde é medida hoje                                         | Situação                |
| ----------------------------------------- | ---------------------------------------------------------- | ----------------------- |
| Visualização de página                    | GA4 via GTM; Pixel PageView                                | ok (com consentimento)  |
| Visualização de tratamento                | `treatment_view`                                           | ok                      |
| Clique no WhatsApp                        | `generate_lead` (`lead_stage=intencao`) ou `contact_click` | **novo: lead_stage**    |
| Formulário enviado                        | `generate_lead` (`lead_stage=formulario_enviado`)          | **novo**                |
| Conversa recebida                         | CRC (webhook WhatsApp)                                     | não volta para Ads/Meta |
| Agendamento / comparecimento / tratamento | CRC                                                        | não volta para Ads/Meta |

**Por que não renomeei `generate_lead`:** a conversão do Google Ads está configurada sobre ele; renomear apaga o histórico de otimização. `lead_stage` permite, no GA4, separar intenção de recebimento já agora.

**Próximo passo (autorização):** conversões offline a partir do CRC (Google Ads: upload por gclid/gbraid; Meta: CAPI com `event_id` já gerado no navegador), enviando só identificador de clique e etapa — **nunca** tratamento, nome ou telefone.

Meta recebe só `channel` (lista de permitidos, teste). `lead_stage` não vai para a Meta.
