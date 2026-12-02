# 03 — AEO/GEO

> Auditoria de 02/12/2026, branch `claude/auditoria-360`, base `3aa056e` (main). Só registra como feito o que está no diff e foi executado; o resto aparece como pendência.

## O que já existe e dá base factual às IAs

- Uma entidade só (`#clinica`, agora `Dentist` + `MedicalClinic`), `WebSite #site` e páginas `MedicalWebPage` ligadas por `provider` e `isPartOf`, com `BreadcrumbList`.
- O FAQ do JSON-LD sai do mesmo `FAQ_SITE` renderizado em `FaqSection.tsx`, e há teste garantindo isso. Nada é marcado sem estar visível.
- A história (fundação em 2002, o nome Sempre Sorrindo até 2020, a mudança de Pirituba para a Vila Bruna em 2024), a responsável técnica e o gestor estão documentados na fonte única.

Nenhum arquivo isolado (schema, `llms.txt`) garante citação por IA. Não criei `llms.txt`.

## Perguntas de entidade e onde a resposta está

| Pergunta           | Fonte no site                         | Situação                                        |
| ------------------ | ------------------------------------- | ----------------------------------------------- |
| Quem é / onde fica | home, rodapé, JSON-LD                 | ok                                              |
| Desde quando       | seção de história, `foundingDate`     | ok. O perfil do Google diverge (25 × 24).       |
| Profissionais / RT | seção de equipe, `employee` da RT     | ok. A presença do Guilherme está pendente.      |
| Serviços           | 8 páginas e `CUIDADOS_COMPLEMENTARES` | ok                                              |
| Convênios          | lista em `jp.ts`                      | Validar com a clínica periodicamente            |
| Como agendar       | CTA de WhatsApp                       | ok. O texto não promete agendamento confirmado. |

## Plano editorial (não executado: depende de revisão clínica)

Um artigo por tema: implantes, próteses, ortodontia, limpeza, clareamento, restaurações, odontopediatria, harmonização orofacial, endodontia, periodontia e DTM (este com a fisioterapeuta da equipe). Cada um seguindo a estrutura pedida: pergunta, resposta direta, explicação, indicações, limitações, cuidados, FAQ, fontes (CFO, ADA, Ministério da Saúde), autor e revisor **reais** e data real.

Nenhum texto clínico foi escrito nesta sessão. Publicar conteúdo de saúde sem revisão de um cirurgião-dentista habilitado violaria a própria missão. As pautas devem partir de dúvidas reais registradas pela recepção (o CRC guarda conversas e pode alimentar isso sem expor pacientes).

Monitoramento: ver `MONITORAMENTO-AEO-GEO.md`.
