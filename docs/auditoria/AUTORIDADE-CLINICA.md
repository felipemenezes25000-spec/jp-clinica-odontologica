# Autoridade clínica (E-E-A-T)

> Atualizado em 05/12/2026 (missão de encerramento). Estado de produção vigente: `STATUS-IMPLEMENTACAO.md`. Estado de cada item: `MATRIZ-ENCERRAMENTO.md`; pendências humanas: quadro único em `ENCERRAMENTO-FINAL.md`. Versões anteriores: `historico/`.

## Infraestrutura (implementada)

`src/lib/conteudo/artigos.ts`: tipo `Artigo` (pergunta, resposta direta, seções, quando procurar avaliação, limitações, perguntas relacionadas, referências, autor, revisor, publicadoEm, revisadoEm) e `validarArtigo`, que reprova: revisor que não seja dentista com CRO da equipe de `jp.ts`; autor fora da equipe; menos de 2 referências https; datas inválidas/futuras (comparadas no fuso de São Paulo); `revisadoEm` anterior a `publicadoEm`; `tratamentoRelacionado` fora de `TRATAMENTOS`; linguagem vedada pela Res. CFO 196/2019. `ARTIGOS` tem **19 artigos publicados** (5 desde o PR #18, em 03/12/2026; 9 aprovados em 04/12/2026; 5 aprovados em 05/12/2026; contagem conferida em `rascunhos.ts` e `aprovacoes.ts` em 05/12/2026). Cada texto fica em `src/lib/conteudo/textos/<slug>.ts` e chega ao navegador num pacote próprio (`carregar-artigo.ts`), servidos em `/conteudo/$slug`, no sitemap e no llms.txt.

## Fluxo de aprovação — POR VERSÃO (desde 03/12/2026, commit cf1c3d5)

A auditoria de 03/12 achou que qualquer rascunho novo iria ao ar sozinho. Agora **só a versão exata aprovada** publica:

1. Marketing escolhe a pergunta (`aeo-perguntas.json`, cobertura LACUNA/PARCIAL).
2. Rascunho com fontes em `src/lib/conteudo/em-revisao.ts`, arquivo que o site não importa: texto não aprovado não vai nem no JavaScript público (Ministério da Saúde, secretarias, NHS, NIH, Cochrane, SciELO/BVS).
3. `node scripts/exportar-rascunhos.mjs` gera o documento de revisão com a **versão** (hash cyrb53 do texto) de cada rascunho.
4. A dentista revisora devolve **por escrito** nome, CRO, data e a versão aprovada.
5. O texto é movido para `src/lib/conteudo/rascunhos.ts` (mover não muda a versão) e acrescenta-se uma linha em `src/lib/conteudo/aprovacoes.ts` (só acrescentar; nunca editar linha antiga). `ARTIGOS` inclui apenas rascunho cuja versão atual tem linha ali.
6. Qualquer edição posterior no texto muda a versão: o artigo **sai do ar** até nova aprovação. Testes em `artigos.test.ts` garantem isso.

## Prioridade (pelo dado de busca)

1. Prótese protocolo / dentadura × protocolo (há carrossel c03). 2. Tratamento de canal (reel R09). 3. Gengiva sangrando/periodontite (R13). 4. Siso (R12). 5. DTM (fisioterapeuta na equipe + dentista).

## Rota e malha (feito)

`/conteudo/$slug` e `/conteudo` existem desde o PR #18. Em 04/12/2026: trilha visível + BreadcrumbList; CTA de contato neutro (sem citar o tema clínico na mensagem do WhatsApp); bloco "Dúvidas de saúde bucal sobre <tratamento>" na página do tratamento quando há artigo relacionado; JSON-LD com `dateModified` = data da revisão aprovada (nunca "hoje") e a clínica como nó (nome, telefone, endereço).

## 03/12/2026 — rascunhos para revisão (histórico)

5 rascunhos (canal, gengiva sangrando, siso, dentadura × protocolo, DTM), com referências do Ministério da Saúde, SES-DF, SES-MG, Cochrane e SciELO/BVS. Foram aprovados pela RT em 03/12/2026 e estão publicados (ver `aprovacoes.ts`). Documento para a revisora: `docs/conteudo/RASCUNHOS-PARA-REVISAO.md` (`node scripts/exportar-rascunhos.mjs`).

O contrato aceita **revisora externa** à equipe (`revisorExterno: { nome, registro: "CRO-SP …" }`), que aparece no JSON-LD só como autora/revisora do artigo, não como funcionária.

## 04/12/2026 — 6 rascunhos das lacunas do mapa de 101 perguntas (hoje publicados)

Dor de dente à noite, mau hálito, boca seca, bruxismo, gestante no dentista e cárie no dente de leite. A revisão adversarial achou frases sem respaldo exato na fonte (quantidade de creme dental em criança, posição da gestante na cadeira, efeito da placa no bruxismo); foram corrigidas ou sinalizadas à revisora. Os seis foram aprovados pela RT em 04/12/2026 e estão em `rascunhos.ts`, com linha em `aprovacoes.ts`, junto com mais três: custo do implante, como saber se um dentista é bom e clareamento caseiro × consultório. Total publicado: 14. Pauta e pontos de atenção: `docs/conteudo/PAUTA-EDITORIAL.md`.

## Aguardando a RT (5 textos, fora do JavaScript público)

`src/lib/conteudo/em-revisao.ts` tem 5 textos **sem aprovação registrada**, que o site não importa: implante (como funciona e dor), cuidados depois do implante, dente sensível ao gelado, dente amarelado e clareamento, retração gengival. A RT precisa revisar cada um e devolver nome, CRO, data e versão. Enquanto isso, nenhum deles vai ao ar nem ao bundle.

Pendente com a RT: confirmar se o artigo de canal deve continuar ligado a "Restaurações" (o site não tem página de endodontia); o bloco de dúvidas da página de restaurações passou a exibir essa relação.
