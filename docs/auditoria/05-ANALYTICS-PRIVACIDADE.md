# 05 — Analytics e privacidade

> Auditoria de 02/12/2026, branch `claude/auditoria-360`, base `3aa056e` (main). Só registra como feito o que está no diff e foi executado; o resto aparece como pendência.

## Fluxo de dados atual

1. **Consentimento** (`AvisoDeCookies` e `scripts.ts`): Consent Mode v2 começa `denied` em `ad_storage`, `analytics_storage`, `ad_user_data` e `ad_personalization`. O Pixel recebe `fbq('consent','revoke')` antes do `init` sem aceite.
2. **Eventos** (`eventos.ts`): um clique gera no máximo um evento, e há teste para isso. Os eventos são `generate_lead`, `contact_click`, `phone_click`, `treatment_view`, `form_start`, `form_submit`, `map_click`, `review_click`, `career_view` e `career_apply`.
3. **Destinos:** `dataLayer` (GTM → GA4/Ads) com a carga completa. Meta Pixel só para Lead, Contact e ViewContent.

## Mudança feita: minimização para a Meta (D-03)

Antes, a Meta recebia `treatment` (por exemplo "implantes-dentarios"), `pagina`, `rotulo`, `origem`, `landing_page`, UTMs (o `utm_term` é a busca digitada) e gclid/fbclid. Agora `cargaParaMeta` usa uma lista de **permitidos**: hoje só `channel`. O `eventID` continua indo à parte, para deduplicação futura com a CAPI. Os nomes dos eventos e o `dataLayer` **não mudaram**, então as conversões existentes continuam compatíveis.

**Impacto em campanha:** a Meta deixa de receber o tratamento como parâmetro. Público ou conversão personalizada baseada em `treatment` deixa de funcionar. Isso é intencional: segmentar por interesse em procedimento de saúde é exatamente o risco.

## Riscos remanescentes (decisão humana)

- **URL automática do Pixel.** O `PageView` do `init` e os eventos levam a URL da página (`/implante-dentario` e similares). Isso não se remove com parâmetro de evento. As opções são não carregar o Pixel nas páginas de tratamento ou aceitar o risco com base jurídica documentada. A LGPD classifica dado de saúde como sensível (art. 5º, II, e art. 11). Consentimento para cookies não equivale automaticamente a consentimento específico para esse tratamento.
- **GA4/Ads via GTM.** A carga completa, com `treatment`, vai ao `dataLayer`. O que o GTM repassa depende do container, que não está no repositório. Auditar no GTM quais tags leem `treatment` e se alguma lista de remarketing é montada a partir dele (as políticas de anúncios personalizados do Google restringem categorias de saúde).
- **Nomenclatura.** `generate_lead` no clique é intenção. Proposta de migração em duas fases, que exige autorização: (1) criar `whatsapp_intent` em paralelo a `generate_lead` por algumas semanas e comparar; (2) definir lead real como mensagem recebida no CRC (que já recebe o webhook do WhatsApp), enviada por CAPI ou import offline. Agendamento, comparecimento e receita só fazem sentido como importação offline a partir do CRC, nunca no navegador.
- **Política de cookies:** não alterei.

## Testes

`src/lib/analytics/*.test.ts` (existentes), mais `carga-meta.test.ts` (novo, com 2 casos) e o E2E `trafego-pago.spec.ts`, que verifica a contagem de eventos no navegador.
