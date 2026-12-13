# QA — E2E público e conferências desta rodada (13/12/2026)

Ambiente: Windows 11, Node 24.14, Playwright do `package-lock.json` (desktop Chrome + Pixel 7), build de produção local (`NITRO_PRESET=node-server`, sem banco, sem GTM/Pixel), `node_modules` de `npm ci`.

## E2E público (`npx playwright test --config playwright.publico.config.ts`)

| Execução              | Código                                                                         | Passou | Pulou | Falhou |
| --------------------- | ------------------------------------------------------------------------------ | ------ | ----- | ------ |
| 1ª, suíte completa    | com as mudanças                                                                | 364    | 65    | 3      |
| Só os 3 que falharam  | `HEAD` limpo (mudanças afastadas com `git stash` só dos arquivos desta rodada) | 14     | 0     | 0      |
| Só os 3 que falharam  | com as mudanças                                                                | 14     | 0     | 0      |
| 2ª, suíte completa    | com as mudanças                                                                | 366    | 65    | 1      |
| Só o que falhou na 2ª | com as mudanças                                                                | 1      | 1     | 0      |

As 3 falhas da 1ª execução estão em rotas do TanStack que esta rodada não toca:

- `hidratacao-tardia.spec.ts:140`, desktop e celular: o link de WhatsApp do topo de `/implante-dentario` não ficou visível em 10 s.
- `movimento-reduzido.spec.ts:124`, celular, em `/tratamentos/ortodontia`.

Isolados, os mesmos testes passam com e sem as mudanças. Na 2ª execução completa, os três passaram, e falhou outro: `faq-visivel.spec.ts:79`, no desktop, por tempo esgotado ("Tearing down request exceeded the test timeout of 45000ms"). Ele falhou enquanto o Lighthouse rodava contra o mesmo servidor local e passa isolado. Nenhuma falha se repetiu entre as execuções, e todas foram de tempo sob carga. A conclusão é que não há regressão. Vale repetir a suíte no CI (Linux), que é o ambiente de referência.

## Conferências do catálogo e da produção

- `olympus/validate.py`: 276 títulos únicos, dados estruturados e links locais válidos.
- Varredura do catálogo (273 páginas): nenhum salto na ordem dos títulos depois da correção (antes: `/conteudo`, `/tratamentos`, `/duvidas`).
- `scripts/auditar-seo.mjs` em produção: 275 de 275 canônicas auditadas, sem problema de SEO. Houve 5 falhas de rede em `og:image`, e as 5 imagens responderam 200 quando conferidas depois.
