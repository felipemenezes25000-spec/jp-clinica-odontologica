# 06 — Google Ads e Meta Ads

> Auditoria de 02/12/2026, branch `claude/auditoria-360`, base `3aa056e` (main). Só registra como feito o que está no diff e foi executado; o resto aparece como pendência.

Sem acesso às contas. **Nada foi criado, pausado ou alterado e nenhum orçamento foi gasto.**

## O que o repositório tem

- Landings: `/implante-dentario` e `/clareamento-dental` (noindex mais canonical), além de `/limpeza-dental`, `/ortodontia`, `/odontopediatria`, `/protese-dentaria`, `/restauracao-dentaria` e `/harmonizacao-facial` (canonical). O E2E garante que cada uma tem CTA de WhatsApp com a mensagem do tratamento, sem desvio para outro tratamento e com um evento por clique.
- Atribuição first-touch por sessão (`atribuicao.ts`: UTMs, gclid, gbraid, wbraid, fbclid e landing), anexada só ao `generate_lead` no `dataLayer`.
- Documentos existentes: `docs/ANUNCIAR.md` e `docs/PROMPT_DEFINITIVO_TRAFEGO_PAGO_IMPLANTES_JP.md`.

## Checklist para quem tem acesso

1. **Google Ads:** confirmar que a conversão primária é `generate_lead` e que `contact_click`, `phone_click` e os demais estão como secundários ou observação. Isso evita contagem dupla.
2. Geografia por raio a partir da R. Rio Verde, 1029, com a opção "Presença" (não "interesse").
3. Negativas: emprego/vaga (o site tem `/carreiras`), "grátis", "faculdade" e "curso".
4. **Remarketing:** não montar público de quem visitou página de tratamento. As políticas de saúde do Google e da Meta restringem isso, e a mudança D-03 já tira o tratamento do Pixel.
5. Anúncios: sem promessa de resultado, sem antes e depois e sem preço promocional. Identificar a RT e o CRO-PJ conforme a Resolução CFO 196/2019.
6. Relatório mensal: cliques, `generate_lead` (intenção), conversas recebidas no CRC e agendamentos. Os dois últimos vêm do CRC, não da plataforma.
