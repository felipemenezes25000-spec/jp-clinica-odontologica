# 07 — Instagram e Facebook

> Auditoria de 02/12/2026, branch `claude/auditoria-360`, base `3aa056e` (main). Só registra como feito o que está no diff e foi executado; o resto aparece como pendência.

`social/instagram/` tem 858 arquivos: estratégia, calendário de 30 dias, legendas, hashtags, roteiros de reels, stories, destaques e exports PNG/MP4. **Nada foi publicado nem apagado.**

## Pessoas fora da equipe atual do site

Os commits `b7f231e` (Dr. Matheus Fraga) e `386de4d` (Felipe Mendes e Vitor Mendes) os retiraram do site, mas eles continuam no material social:

| Pessoa                      | Onde ainda aparece                                                                                                                                                                                                                                                                                                                                        |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Matheus Fraga               | `source/dados-jp.json`, `source/manifests/{28-dst-equipe,62-equipe,70-story-templates}.json`, `source/scripts/montar-entrega.mjs`, `exports/highlights/equipe/jp_ig_dst_equipe_04_matheus_fraga.png`, CALENDAR-30D, CAPTIONS, SHOT-LIST, ASSET-MANIFEST, RELATORIO-FINAL, ORDEM_DE_PUBLICACAO_JP, `content/{stories,statics,highlights}`, ORGANICO-X-PAGO |
| Felipe Mendes, Vitor Mendes | `source/dados-jp.json`                                                                                                                                                                                                                                                                                                                                    |
| Guilherme Fazzato           | `source/dados-jp.json`. Ainda está no site; a branch `codex/remover-guilherme` não foi mesclada.                                                                                                                                                                                                                                                          |

**Ação humana:** confirmar a equipe atual. Depois, remover essas pessoas de `dados-jp.json` e dos manifests, regenerar os exports e despublicar o destaque "Equipe" antigo, se já estiver no ar.

## Outras verificações

- Telefones: só os dois números oficiais (`dados-jp.json` e `PROFILE.md`).
- `source/ultimo-render-video.json` contém `1120000000`. Parece um número de render ou placeholder, não telefone, mas convém conferir.
- Fotos de pacientes e rostos de terceiros: não auditei imagem por imagem (são centenas de PNGs). Antes de publicar, cada peça com rosto precisa de autorização de uso de imagem registrada.
- O calendário existente segue válido como estrutura (pilares, formatos e objetivos em CONTENT-STRATEGY e CALENDAR-30D), mas as datas e a equipe precisam ser revistas antes do uso.

## Segunda rodada

`dados-jp.json` foi regenerado e agora a equipe tem Ana Beatriz, Hugo Leonardo, Leonardo Aversa, Daniela Morello Braga e Natália Lopes. **Continuam pendentes**: regenerar os exports (`renderizar.mjs` e `montar-entrega.mjs`), que dependem de toolchain de vídeo e fotos novas, e revisar os .md editoriais que citam Matheus Fraga. O PNG `jp_ig_dst_equipe_04_matheus_fraga.png` não deve ser publicado.
