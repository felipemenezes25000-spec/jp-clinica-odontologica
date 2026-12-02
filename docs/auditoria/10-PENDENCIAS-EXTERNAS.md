# 10 — Pendências externas

| #   | Pendência                                                                        | Depende de                        | Tipo                   |
| --- | -------------------------------------------------------------------------------- | --------------------------------- | ---------------------- |
| 1   | Push da branch, PR e deploy                                                      | Credencial do GitHub e aprovação  | Autorização            |
| 2   | Confirmar cabeçalhos em produção após o deploy (`curl -I`)                       | Deploy                            | Validação externa      |
| 3   | Guilherme Fazzato continua na equipe? (branch `codex/remover-guilherme`)         | Clínica                           | Informação             |
| 4   | Equipe atual para limpar `social/instagram`                                      | Clínica                           | Informação             |
| 5   | Corrigir "Há 25 anos" no Perfil da Empresa e auditar a ficha                     | Acesso ao GBP                     | Autorização            |
| 6   | Conferir a nota e o total de avaliações (`AVALIACOES`)                           | GBP                               | Informação             |
| 7   | CRO-PJ 4491: confirmar em documento oficial                                      | Clínica / CRO-SP                  | Informação             |
| 8   | Decisão sobre o Pixel nas páginas de tratamento (URL automática)                 | Clínica + jurídico (LGPD art. 11) | Autorização            |
| 9   | Auditoria do container GTM (o que lê `treatment`) e das conversões no Google Ads | Acesso a GTM, GA4 e Ads           | Autorização            |
| 10  | Migração de `generate_lead` para lead real via CRC                               | Aprovação e conta Meta/Ads        | Autorização            |
| 11  | p75 real de Core Web Vitals                                                      | Search Console / CrUX             | Informação             |
| 12  | Revisão clínica de qualquer conteúdo editorial novo                              | Cirurgião-dentista habilitado     | Aprovação profissional |
| 13  | Testes manuais de teclado e leitor de tela                                       | Pessoa testando                   | Validação              |
| 14  | Rich Results Test do Google                                                      | Interface web                     | Validação              |
| 15  | Política de cookies e consentimento específico para dado de saúde                | Jurídico                          | Autorização            |

| 16 | Limite de taxa em /api/crc/lead | Decisão de armazenamento (KV/Postgres) | Autorização |
| 17 | Regenerar exports do Instagram sem ex-integrantes | Toolchain de render e aprovação | Autorização |
| 18 | Rodar a consulta de RLS no Supabase de produção | Acesso ao banco | Autorização |

O item 3 (Guilherme) foi resolvido: removido a pedido do usuário em 02/12/2026.
