# Autoridade clínica (E-E-A-T)

> Rodada de 03/12/2026 sobre a `main` em `0b81749` (PR #14), branch `claude/finalizacao-360`. Versões anteriores: `historico/`.

## Infraestrutura (implementada)

`src/lib/conteudo/artigos.ts`: tipo `Artigo` (pergunta, resposta direta, seções, quando procurar avaliação, limitações, perguntas relacionadas, referências, autor, revisor, publicadoEm, revisadoEm) e `validarArtigo`, que reprova: revisor que não seja dentista com CRO da equipe de `jp.ts`; autor fora da equipe; menos de 2 referências https; datas inválidas/futuras; linguagem vedada pela Res. CFO 196/2019. `ARTIGOS` está **vazio**.

## Fluxo de aprovação

1. Marketing escolhe a pergunta (aeo-perguntas.json, "sem página").
2. Rascunho com fontes (CFO, CRO-SP, Ministério da Saúde, ANVISA, PubMed/revisões).
3. Dentista da equipe revisa e **aprova por escrito** (e-mail/WhatsApp guardado) → nome exato de jp.ts em `revisor`.
4. RT ciente. 5. PR com o artigo; o teste valida; só então publicar.

## Prioridade (pelo dado de busca)

1. Prótese protocolo / dentadura × protocolo (há carrossel c03). 2. Tratamento de canal (reel R09). 3. Gengiva sangrando/periodontite (R13). 4. Siso (R12). 5. DTM (fisioterapeuta na equipe + dentista).

## Pendência de rota

Ao aprovar o primeiro artigo: criar `/conteudo/$slug` lendo `ARTIGOS`, incluir no sitemap (teste de sitemap precisará da lista) e no llms.txt.

## 03/12/2026 — rascunhos para revisão

5 rascunhos em `src/lib/conteudo/rascunhos.ts` (canal, gengiva sangrando, siso, dentadura × protocolo, DTM), com referências do Ministério da Saúde, SES-DF, SES-MG, Cochrane e SciELO/BVS. **Não publicados.** Documento para a revisora: `docs/conteudo/RASCUNHOS-PARA-REVISAO.md` (`node scripts/exportar-rascunhos.mjs`).

O contrato aceita agora **revisora externa** à equipe (`revisorExterno: { nome, registro: "CRO-SP …" }`), que aparece no JSON-LD só como autora/revisora do artigo, não como funcionária. Publicar = preencher nome, CRO e datas reais da aprovação e mover para `ARTIGOS`; falta também a rota `/conteudo/$slug` (criar junto com o 1º artigo aprovado).
