# Google Business Profile

> Atualizado em 04/12/2026 (missão final). Rodada anterior (02/12, sem acesso): `historico/`.

## Conferido ao vivo em 04/12/2026 (Felipe liberou o navegador)

Nada foi **alterado** no perfil. Só leitura, na conta Google que é proprietária da ficha.

| Campo                   | Na ficha (04/12/2026)                                        | No site (`jp.ts`)                                  | Situação                                                                                 |
| ----------------------- | ------------------------------------------------------------ | -------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Verificação             | Perfil verificado                                            | —                                                  | ok                                                                                       |
| Nome                    | JP Clínica Integrada Odontológica                            | igual                                              | ok                                                                                       |
| Categoria principal     | Clínica odontológica                                         | `Dentist` + `MedicalClinic` no JSON-LD             | ok (avaliar "Dentista" como secundária)                                                  |
| Endereço                | R. Rio Verde, 1029 — Freguesia do Ó, São Paulo-SP, 02934-201 | R. Rio Verde, 1029 — Vila Bruna, 02934-201         | mesmo endereço; o Google exibe o distrito (Freguesia do Ó), o site o bairro (Vila Bruna) |
| Telefone principal      | (11) 97616-5117 (o WhatsApp)                                 | telefone (11) 3975-9902 + WhatsApp (11) 97616-5117 | **divergência de NAP**: decidir com a clínica qual é o principal na ficha e no JSON-LD   |
| Site                    | jpclinicaodontologica.com.br (sem UTM)                       | —                                                  | sugerir UTM `utm_source=google&utm_medium=organic&utm_campaign=gbp`                      |
| Horário                 | abre às 08:00                                                | segunda a sexta, 08:00–18:00                       | ok no que foi visível                                                                    |
| Avaliações              | 4,6 ★ — 215 avaliações (216 mais cedo no mesmo dia)          | `AVALIACOES` (nota e total)                        | o total oscila; nunca vira `aggregateRating`                                             |
| Atributos               | acolhe a comunidade LGBTQ+; empresa de empreendedoras        | —                                                  | só no perfil                                                                             |
| Visualizações do perfil | 2.407 (painel do proprietário)                               | —                                                  | dado do painel, sem período informado na tela                                            |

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
2. Telefone principal: decidir entre fixo e WhatsApp e alinhar ficha + `jp.ts` + JSON-LD.
3. Categorias secundárias só para o que é prestado (ex.: "Dentista"; "Odontopediatra" só se houver profissional que se apresente assim).
4. Site com UTM (item acima) para separar o tráfego da ficha no GA4.
5. Serviços = 8 tratamentos com página + cuidados complementares; cada um com link para `/tratamentos/<slug>`.
6. Fotos reais de `src/assets` (fachada 2026, consultórios, equipe atual); remover fotos de quem saiu.
7. Acessibilidade: só "estrutura acessível com barras de apoio" (confirmado). Entrada sem degrau e cadeira sem transferência seguem em `A_CONFIRMAR`.
8. Avaliações: responder todas, sem dado de saúde; nunca pedir só a satisfeitos nem oferecer recompensa.
9. Perguntas e respostas: semear com `FAQ_SITE` (mesmo texto do site).
