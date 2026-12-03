# Performance

> Rodada de 02/12/2026 sobre a `main` em `b108aea` (PR #13). Evidência entre parênteses. Documentos das rodadas anteriores: `historico/2026-12-02-rodadas-1-a-3/`.

- Dado de campo: **indisponível** (PageSpeed Insights API sem cota nesta sessão; sem Search Console). Sem ele não há como afirmar p75.
- Lab em produção (rodada anterior): mobile LCP 3,3–3,6 s, TBT 410–520 ms, CLS 0. Desktop LCP 1,4–1,9 s.
- Nenhuma mudança de performance nesta rodada: as alavancas restantes (JS inicial ~162 KiB não usado, hidratação, animações de entrada) mexem no comportamento visual e devem ser guiadas por dado de campo.
- Ação: habilitar relatório de Core Web Vitals no Search Console; se p75 de LCP mobile > 2,5 s, atacar primeiro o JS da home (Lenis/Embla carregados sob demanda).
