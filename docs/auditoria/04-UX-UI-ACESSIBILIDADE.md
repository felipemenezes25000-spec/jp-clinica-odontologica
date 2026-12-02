# 04 — UX/UI e acessibilidade

> Auditoria de 02/12/2026, branch `claude/auditoria-360`, base `3aa056e` (main). Só registra como feito o que está no diff e foi executado; o resto aparece como pendência.

## Executado

- **axe-core** (`@axe-core/playwright`, tags wcag2a, wcag2aa, wcag21a, wcag21aa e wcag22aa), Chromium a 390 px: 0 violações em /, 3 páginas de tratamento, 3 landings, política de privacidade, /carreiras e 404.
- **Lighthouse acessibilidade:** 100 nas 5 medições.
- **Overflow horizontal** em 360, 390, 430, 768, 1024, 1440 e 1920 px nas mesmas 10 rotas: só aparece `scrollWidth` 20 px maior em 1024 px em /tratamentos/ortodontia, /tratamentos/odontopediatria e /limpeza-dental. A causa são os slides do carrossel de avaliações. O `body` tem `overflow-x: hidden`, então não há rolagem visível (D-17).
- **E2E público** (96 casos, desktop e mobile): menu móvel, CTA fixo, landings enxutas e formulário.

## Não executado nesta sessão

- Testes manuais de teclado e com leitor de tela (NVDA, VoiceOver). O axe não basta para declarar conformidade WCAG 2.2 AA. Isso fica como pendência humana.
- Revisão visual comparada por screenshot. Não houve mudança visual neste trabalho, então não havia regressão a comparar.

Nenhuma mudança de UI foi feita: não encontrei defeito comprovado que a justificasse.

## Segunda rodada

- **Teclado (Playwright, Tab ×40):** em /@390, /@1440, /tratamentos/implantes-dentarios@390 e /implante-dentario@390, o primeiro Tab é "Pular para o conteúdo". Nenhum elemento focado ficou sem indicador visível nem invisível.
- **Links:** varredura a partir de / (12 páginas internas). Todas respondem 200 e nenhum link vazio foi encontrado. Externos: só `wa.me` e Google Maps.
- **Screenshots** em 360, 390, 430, 768, 1024, 1440 e 1920 px (home e implantes): encontrado e corrigido o D-19.
- **Leitor de tela real (NVDA/VoiceOver):** continua pendente.
