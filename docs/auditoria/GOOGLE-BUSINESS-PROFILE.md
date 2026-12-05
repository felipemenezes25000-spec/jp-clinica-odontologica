# Google Business Profile

> Atualizado em 05/12/2026 (conferência ao vivo, seção abaixo). Rodada anterior (02/12, sem acesso): `historico/`.

## Conferido ao vivo em 05/12/2026 (pedido do Felipe: corrigir o perfil e as fotos de quem saiu)

Conta proprietária (`authuser=0`), editor `business.google.com/local/business/10306166380811721376/editprofile/info` e gerenciador de fotos na Busca. **Nada precisou ser alterado:**

| Item do checklist     | Na ficha em 05/12/2026                                                                                                                                                                             | Situação                                                                                                                  |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Descrição             | "cuida de sorrisos desde 2002"; RT com CROSP; horário de segunda a sexta, 8h–18h                                                                                                                   | ok (o "Há 25 anos" já não existe)                                                                                         |
| Site                  | `https://www.jpclinicaodontologica.com.br/?utm_source=google&utm_medium=gbp&utm_campaign=perfil_da_empresa&utm_content=site`                                                                       | ok                                                                                                                        |
| Agendamentos          | link `wa.me` (WhatsApp)                                                                                                                                                                            | mantido: a marcação é pelo WhatsApp; trocar pelo site acrescentaria um passo                                              |
| Categorias            | principal Clínica odontológica; secundárias Dentista, Endodontista, Cirurgião dentista, Ortodontista, Prostodontista, Dentista cosmético, Clínica de implante dentário, Clínica de odontopediatria | ok                                                                                                                        |
| Telefone principal    | (11) 97616-5117 (WhatsApp); fixo (11) 3975-9902                                                                                                                                                    | ok                                                                                                                        |
| Fotos de quem saiu    | 25 fotos enviadas pela empresa (capa, logotipo, fachada, consultórios, sala de espera, quadro infantil, pia, cartaz de produto) e Street View; nenhuma pessoa da equipe                            | **nada a remover**: não há foto de ninguém da equipe, de quem saiu nem de quem está                                       |
| Postagens e produtos  | nenhuma postagem; 1 produto ("Ortodontia para Alinhamento do Sorriso") com imagem de família de banco, sem equipe                                                                                  | nada a remover                                                                                                            |
| Endereço              | "Rua Rio Verde 1029 - Freguesia do Ò" (acento grave)                                                                                                                                               | **fica como está** (decisão do Felipe no chat em 05/12/2026): editar o endereço pode mandar a ficha para nova verificação |
| Fotos da equipe atual | não há                                                                                                                                                                                             | opcional, só com autorização de cada retratado (retratos 600x728 em `src/assets`)                                         |

## Conferido ao vivo em 04/12/2026 (Felipe liberou o navegador)

Nada foi **alterado** no perfil. Só leitura, na conta Google que é proprietária da ficha.

| Campo                   | Na ficha (04/12/2026)                                        | No site (`jp.ts`)                                                         | Situação                                                                                                    |
| ----------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Verificação             | Perfil verificado                                            | —                                                                         | ok                                                                                                          |
| Nome                    | JP Clínica Integrada Odontológica                            | igual                                                                     | ok                                                                                                          |
| Categoria principal     | Clínica odontológica                                         | `Dentist` + `MedicalClinic` no JSON-LD                                    | ok (avaliar "Dentista" como secundária)                                                                     |
| Endereço                | R. Rio Verde, 1029 — Freguesia do Ó, São Paulo-SP, 02934-201 | R. Rio Verde, 1029 — Vila Bruna, 02934-201                                | mesmo endereço; o Google exibe o distrito (Freguesia do Ó), o site o bairro (Vila Bruna)                    |
| Telefone principal      | (11) 97616-5117 (o WhatsApp)                                 | principal = WhatsApp (11) 97616-5117; fixo (11) 3975-9902 como secundário | **alinhado** (decisão de 04/12/2026: o WhatsApp é o principal nos dois lados); conferência ao vivo de 04/12 |
| Site                    | jpclinicaodontologica.com.br (sem UTM)                       | —                                                                         | pendente: usar a UTM do `docs/GOOGLE-PERFIL-DA-EMPRESA.md` §7 (`utm_medium=gbp`), padrão único              |
| Horário                 | abre às 08:00                                                | segunda a sexta, 08:00–18:00                                              | ok no que foi visível                                                                                       |
| Avaliações              | 4,6 ★ — 215 avaliações (216 mais cedo no mesmo dia)          | `AVALIACOES` (nota e total)                                               | o total oscila; nunca vira `aggregateRating`                                                                |
| Atributos               | acolhe a comunidade LGBTQ+; empresa de empreendedoras        | —                                                                         | só no perfil                                                                                                |
| Visualizações do perfil | 2.407 (painel do proprietário)                               | —                                                                         | dado do painel, sem período informado na tela                                                               |

Identificadores (também em `PERFIL_GOOGLE`, `src/lib/jp.ts`):

- CID `6648580948861687252` → https://maps.google.com/?cid=6648580948861687252
- Place ID `ChIJf3Vtyg_5zpQR1JVUtSWBRFw`; Knowledge Graph `/g/1vp709rq`
- Link de avaliação: https://g.page/r/CdSVVLUlgURcEBM/review (com **L** minúsculo; a variante com I maiúsculo cai na home do Google). Uso sugerido: mensagem pós-consulta da recepção, para **todos** os pacientes, sem filtro por satisfação e sem recompensa.

## O que o site passou a fazer com isso

- JSON-LD da clínica: `hasMap` aponta para a ficha por CID (antes: uma busca por endereço) e `sameAs` inclui a ficha. É o sinal que liga o site à entidade do Maps para o Google e para as IAs.
- Nota e total **não** entram em marcação: avaliação de terceiros em dado estruturado próprio é "autosservida" para a política do Google.

## Concorrência vista na ficha ("Lugares também pesquisados")

Clínica Passioli (4,9 · 241), JP ODONTO – Unidade Lapa (3,2 · 113; nome parecido, outra empresa — ver desambiguação), C&P Odontologia (4,9 · 123).

## Checklist para quem edita o perfil (não feito — exige decisão da clínica)

1. Descrição: conferir "Há 25 anos" → **24 anos** (fundação 17/08/2002; confirmado pela clínica).
2. ~~Telefone principal~~ **resolvido em 04/12/2026**: WhatsApp (11) 97616-5117 principal na ficha, em `jp.ts` e no JSON-LD; fixo secundário. Nada a decidir.
3. Categorias secundárias só para o que é prestado (ex.: "Dentista"; "Odontopediatra" só se houver profissional que se apresente assim).
4. Site e Agendamentos com a UTM única do §7 de `docs/GOOGLE-PERFIL-DA-EMPRESA.md` (`utm_source=google&utm_medium=gbp&utm_campaign=perfil_da_empresa&utm_content=site|agendamento`). **Não** usar `utm_medium=organic`: cairia no canal de busca orgânica do GA4 e contaminaria o relatório de SEO. O canonical da home com UTM já sai limpo em produção (conferido em 04/12/2026).
5. Serviços = 8 tratamentos com página + cuidados complementares; cada um com link para `/tratamentos/<slug>`.
6. Fotos reais de `src/assets` (fachada 2026, consultórios, equipe atual); remover fotos de quem saiu.
7. Acessibilidade: só "estrutura acessível com barras de apoio" (confirmado). Entrada sem degrau e cadeira sem transferência seguem em `A_CONFIRMAR`.
8. Avaliações: responder todas, sem dado de saúde; nunca pedir só a satisfeitos nem oferecer recompensa.
9. Perguntas e respostas: semear com `FAQ_SITE` (mesmo texto do site).

## Diff proposto da ficha (nada foi alterado; só proposta)

Ninguém alterou a ficha. Cada linha precisa de aprovação da clínica antes de editar; depois da edição, registrar print antes/depois e a data.

| Campo                  | Valor atual (ficha)            | Valor proposto                                                                                                                                                   | Evidência                                                                                  | Responsável                  |
| ---------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------- |
| Descrição (idade)      | "Há 25 anos"                   | "Desde 2002" ou "24 anos", sem dizer "neste endereço"                                                                                                            | fundação 17/08/2002 (`HISTORIA` em `jp.ts`); a clínica está na Vila Bruna só desde 01/2024 | Clínica aprova; Felipe edita |
| Site                   | sem UTM                        | `https://www.jpclinicaodontologica.com.br/?utm_source=google&utm_medium=gbp&utm_campaign=perfil_da_empresa&utm_content=site`                                     | `docs/GOOGLE-PERFIL-DA-EMPRESA.md` §7; canonical limpo em produção                         | Felipe                       |
| Agendamentos           | vazio/sem UTM                  | mesma URL com `utm_content=agendamento`                                                                                                                          | idem                                                                                       | Felipe                       |
| Telefone principal     | (11) 97616-5117                | sem mudança (já alinhado)                                                                                                                                        | conferência de 04/12/2026                                                                  | —                            |
| Categorias secundárias | só "Clínica odontológica" lida | "Dentista"; "Odontopediatra" só com profissional que se apresente assim                                                                                          | `jp.ts` (`Dentist` + `MedicalClinic` no JSON-LD)                                           | Clínica decide               |
| Fotos                  | não inventariadas              | remover fotos de quem saiu (equipe mudou em 03/10, 30/10, 16/11, 17/11 e 20/11) e subir fachada 2026, consultórios e equipe atual com autorização dos retratados | `src/assets`                                                                               | Clínica + Felipe             |
| Serviços               | não conferidos                 | os 8 tratamentos com link para `/tratamentos/<slug>`                                                                                                             | `jp.ts`                                                                                    | Felipe                       |
| Perguntas e respostas  | não conferidas                 | semear com `FAQ_SITE`                                                                                                                                            | `jp.ts`                                                                                    | Felipe                       |

### Diretórios (NAP correto: R. Rio Verde, 1029, Vila Bruna, Freguesia do Ó, São Paulo-SP, 02934-201; WhatsApp (11) 97616-5117; fixo (11) 3975-9902)

| Diretório                   | NAP exibido hoje                                           | Proposto                                                                                   | Evidência                                     | Responsável                        |
| --------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------- | ---------------------------------- |
| dentmap (2 perfis)          | não registrado; um perfil cita profissional fora da equipe | reivindicar e corrigir NAP e equipe                                                        | busca de 04/12/2026; `PENDENCIAS-EXTERNAS.md` | Felipe, com autorização da clínica |
| jpodonto.codental.site      | desconhecido                                               | abrir (só leitura) e registrar se é perfil de OUTRA empresa (JP Odonto) com o NAP trocado  | aparece na busca por "telefone" da JP         | Felipe (leitura)                   |
| Waze                        | não registrado                                             | conferir NAP                                                                               | busca de 04/12/2026                           | Felipe                             |
| Serasa / encontreumdentista | não registrado                                             | conferir NAP; o segundo cita a Dra. Juliana                                                | busca de 04/12/2026                           | Felipe                             |
| Bing Places / Webmaster     | inexistente                                                | criar com conta Microsoft DA JP (o Chrome está logado em conta de outro cliente: não usar) | `STATUS-IMPLEMENTACAO.md`                     | Felipe                             |

Coluna "NAP exibido hoje" fica "não registrado" até alguém abrir cada perfil e anexar print: este documento não inventa o que não viu.
