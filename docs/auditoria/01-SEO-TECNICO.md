# 01 — SEO técnico

> Auditoria de 02/12/2026, branch `claude/auditoria-360`, base `3aa056e` (main). Só registra como feito o que está no diff e foi executado; o resto aparece como pendência.

## Metadados medidos (build local, 390 px)

| Rota                             | Title                                                         | Desc. (car.) | H1  | Canonical                        | robots         |
| -------------------------------- | ------------------------------------------------------------- | ------------ | --- | -------------------------------- | -------------- |
| /                                | Dentista na Freguesia do Ó \| JP Clínica Odontológica         | 143          | 1   | /                                | —              |
| /tratamentos/implantes-dentarios | Implantes dentários na Freguesia do Ó \| JP Clínica           | 146          | 1   | própria                          | —              |
| /tratamentos/ortodontia          | Aparelhos e ortodontia na Freguesia do Ó \| JP Clínica        | 153          | 1   | própria                          | —              |
| /tratamentos/odontopediatria     | Odontopediatria na Freguesia do Ó \| JP Clínica Odontológica  | 153          | 1   | própria                          | —              |
| /implante-dentario               | Implante dentário na Freguesia do Ó \| JP Clínica             | 137          | 1   | /tratamentos/implantes-dentarios | noindex,follow |
| /clareamento-dental              | Clareamento dental na Freguesia do Ó \| JP Clínica            | 144          | 1   | /tratamentos/clareamento-dental  | noindex,follow |
| /limpeza-dental                  | Limpeza dental na Freguesia do Ó \| JP Clínica Odontológica   | 147          | 1   | /tratamentos/limpeza-profilaxia  | —              |
| /politica-de-privacidade         | Política de Privacidade \| JP Clínica Integrada Odontológica  | 149          | 1   | própria                          | —              |
| /carreiras                       | Vagas de emprego na Freguesia do Ó \| JP Clínica Odontológica | 121          | 1   | própria                          | —              |

Nenhuma imagem sem `alt` nessas rotas. O 404 responde HTTP 404, tanto em produção quanto localmente.

## Indexação: o que mudou

- `/crc-vitrine` recebeu `noindex, nofollow` (antes respondia 200 sem diretiva).
- `src/lib/sitemap.test.ts` amarra `public/sitemap.xml` às rotas reais. Exige exatamente home, `/politica-de-privacidade`, `/carreiras` e um `/tratamentos/<slug>` por item de `TRATAMENTOS`. Também proíbe rotas internas e as landings de anúncio, que têm canonical para outra URL. Optei pelo teste, e não por um gerador: o XML atual está correto, e um gerador no build exigiria mudar o pipeline de deploy sem ganho mensurável.
- As vagas (`/carreiras/<slug>`) continuam fora do sitemap de propósito. O comentário no XML explica.

## Decisão pendente: noindex + canonical

As landings `/implante-dentario` e `/clareamento-dental` combinam `noindex` com canonical para a página orgânica, e as outras cinco usam só canonical. O Google desaconselha misturar os dois sinais. O risco prático é baixo, mas o padrão deveria ser um só. Recomendação: só canonical, como nas outras cinco, a menos que a equipe de mídia queira as duas URLs fora do índice por outro motivo.

## Performance (Lighthouse 12, laboratório)

| Alvo                                           | Perf | A11y | BP  | SEO | LCP   | CLS   | TBT    |
| ---------------------------------------------- | ---- | ---- | --- | --- | ----- | ----- | ------ |
| PROD mobile /                                  | 75   | 100  | 100 | 100 | 3,6 s | 0     | 410 ms |
| PROD mobile /tratamentos/implantes-dentarios   | 77   | 100  | 100 | 100 | 3,3 s | 0     | 520 ms |
| local desktop /                                | 86   | 100  | 100 | 100 | 1,9 s | 0,004 | 0 ms   |
| local desktop /tratamentos/implantes-dentarios | 94   | 100  | 100 | 100 | 1,4 s | 0     | 0 ms   |
| local desktop /implante-dentario               | 95   | 100  | 100 | 69* | 1,3 s | 0     | 0 ms   |

\* O SEO 69 vem do `noindex`, que é intencional.

Os números locais em mobile (LCP de 6,8 a 9,2 s) **não são representativos**. O servidor node local não comprime (o Lighthouse aponta 635 KiB economizáveis com compressão), e a Vercel comprime. Para mobile, valem as medições de produção acima.

Decomposição do LCP em produção na home: TTFB 854 ms, atraso de carga 1,5 s, carga 540 ms e render 712 ms. A imagem do LCP já tem `preload` com `fetchpriority=high` e pesa 77 KB. O ganho restante exige reduzir JS inicial e TBT (`unused-javascript`: cerca de 162 KiB), o que mexe em hidratação e animações. Não fiz isso sem uma medição de campo que justifique o risco.

**Pendente:** obter p75 real no CrUX ou no relatório de Core Web Vitals do Search Console. Lab não é p75.
