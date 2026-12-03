# Estratégia AEO/GEO

> Rodada de 02/12/2026 sobre a `main` em `b108aea` (PR #13). Evidência entre parênteses. Documentos das rodadas anteriores: `historico/2026-12-02-rodadas-1-a-3/`.

## Princípio

Nenhum arquivo garante citação por IA. O que aumenta a chance é: **fatos consistentes em vários lugares**, **conteúdo que responde a pergunta inteira em HTML**, **autoria verificável** e **menções externas**. O site já tem os dois primeiros parcialmente; o terceiro depende de revisão clínica; o quarto, de trabalho fora do site.

## Entidade (implementado)

`#clinica` (Dentist + MedicalClinic) ← `#site` (publisher) ← `#pagina` (about/mainEntity); `#pessoa-*` (worksFor ↔ employee, founder); `/tratamentos/<slug>#pagina` (MedicalWebPage, provider #clinica, isPartOf #site, breadcrumb). Fonte única: `src/lib/jp.ts`. Testes impedem: entidade duplicada, Person sem pessoa visível, registro diferente de jp.ts, avaliação/revisor fabricados.

## Crawlers (implementado)

| Robô                                                                                       | Finalidade                  | Decisão                                                                                                     |
| ------------------------------------------------------------------------------------------ | --------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Googlebot, Bingbot                                                                         | busca                       | liberado, exceto /rh e /api/                                                                                |
| OAI-SearchBot, ChatGPT-User, PerplexityBot, Perplexity-User, Claude-SearchBot, Claude-User | busca/acesso a pedido em IA | liberado, exceto /rh e /api/                                                                                |
| GPTBot, ClaudeBot, Google-Extended, CCBot                                                  | treinamento                 | liberado (conteúdo é institucional público) — **decisão da clínica**; para bloquear, `Disallow: /` no bloco |

/crc, /crc-vitrine, /crc-institucional e /trabalhe-conosco não são bloqueadas no robots porque enviam `noindex` e o robô precisa ler a página.

## Desambiguação

"JP Odonto" (jpodonto.com.br) aparece na busca pelo nome. Mitigação feita: `alternateName`, CNPJ e CRO-PJ no schema, llms.txt com razão social. Afirmar "não somos a JP Odonto" no site **só com confirmação da clínica**.

## Inventário de perguntas (52)

| Pergunta                                                    | Intenção        | Estágio      | Página                                             | Situação                                                                                                    |
| ----------------------------------------------------------- | --------------- | ------------ | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Quanto custa um implante dentário?                          | comercial       | decisão      | /tratamentos/implantes-dentarios                   | Depende de avaliação; sem preço publicado (decisão da clínica)                                              |
| Como funciona a avaliação para implante?                    | comercial       | decisão      | /tratamentos/implantes-dentarios                   | Coberta nas etapas da página                                                                                |
| Implante dói?                                               | informacional   | consideração | /tratamentos/implantes-dentarios                   | Reel R01 existe; texto no site exige revisão clínica                                                        |
| Quanto tempo leva um implante?                              | informacional   | consideração | /tratamentos/implantes-dentarios                   | Verificar FAQ da página                                                                                     |
| Qual a diferença entre prótese e implante?                  | informacional   | consideração | /tratamentos/proteses-dentarias                    | Carrossel c02 existe; página precisa revisão                                                                |
| Dentadura é a única opção para quem perdeu todos os dentes? | informacional   | consideração | /tratamentos/proteses-dentarias                    | Reel R03 / carrossel c03                                                                                    |
| O que é protocolo dentário?                                 | informacional   | descoberta   | /tratamentos/proteses-dentarias                    | Lacuna — pedir texto revisado                                                                               |
| Perdi um dente, o que fazer?                                | informacional   | descoberta   | /tratamentos/implantes-dentarios                   | Reel R02; lacuna em texto                                                                                   |
| Quanto tempo demora um tratamento ortodôntico?              | informacional   | consideração | /tratamentos/ortodontia                            | Verificar FAQ                                                                                               |
| Aparelho ou alinhador transparente?                         | informacional   | consideração | /tratamentos/ortodontia                            | Carrossel c07 / reel R04                                                                                    |
| Adulto pode usar aparelho?                                  | informacional   | consideração | /tratamentos/ortodontia                            | Lacuna                                                                                                      |
| Com que idade levar a criança ao dentista?                  | informacional   | descoberta   | /tratamentos/odontopediatria                       | Verificar FAQ                                                                                               |
| Como é o atendimento odontológico infantil na JP?           | comercial       | decisão      | /tratamentos/odontopediatria                       | Página existe                                                                                               |
| A JP usa sedação com óxido nitroso em crianças?             | comercial       | decisão      | / (FAQ)                                            | Sim, só crianças (jp.ts, 17/11/2026)                                                                        |
| Clareamento enfraquece os dentes?                           | informacional   | consideração | /tratamentos/clareamento-dental                    | Reel R05                                                                                                    |
| Como funciona o clareamento dental?                         | informacional   | consideração | /tratamentos/clareamento-dental                    | Página existe                                                                                               |
| Clareamento de consultório ou caseiro?                      | informacional   | consideração | /tratamentos/clareamento-dental                    | Verificar                                                                                                   |
| Quando é necessário tratamento de canal?                    | informacional   | descoberta   | sem página (endodontia em CUIDADOS_COMPLEMENTARES) | Lacuna de página                                                                                            |
| Tratamento de canal dói?                                    | informacional   | consideração | sem página                                         | Reel R09                                                                                                    |
| Gengiva sangrando é normal?                                 | informacional   | descoberta   | sem página (periodontia)                           | Reel R13                                                                                                    |
| Como identificar problemas na gengiva?                      | informacional   | descoberta   | sem página                                         | Lacuna                                                                                                      |
| Retração gengival tem tratamento?                           | informacional   | descoberta   | sem página                                         | Reel R11                                                                                                    |
| Sensibilidade nos dentes é cárie?                           | informacional   | descoberta   | /tratamentos/restauracoes                          | Reel R10                                                                                                    |
| Quando trocar uma restauração antiga?                       | informacional   | consideração | /tratamentos/restauracoes                          | Verificar                                                                                                   |
| Restauração de resina dura quanto tempo?                    | informacional   | consideração | /tratamentos/restauracoes                          | Exige revisão clínica                                                                                       |
| De quanto em quanto tempo fazer limpeza?                    | informacional   | descoberta   | /tratamentos/limpeza-profilaxia                    | Verificar FAQ                                                                                               |
| Limpeza dental remove tártaro?                              | informacional   | descoberta   | /tratamentos/limpeza-profilaxia                    | Verificar                                                                                                   |
| Todo siso precisa ser extraído?                             | informacional   | descoberta   | sem página                                         | Reel R12                                                                                                    |
| Bruxismo acontece só dormindo?                              | informacional   | descoberta   | sem página (DTM)                                   | Reel R08                                                                                                    |
| Dor na mandíbula pode ser DTM?                              | informacional   | descoberta   | sem página                                         | Fisioterapeuta de ATM na equipe; lacuna                                                                     |
| O que é harmonização orofacial?                             | informacional   | descoberta   | /tratamentos/harmonizacao-orofacial                | Página existe; atenção a promessas                                                                          |
| Boca seca aumenta cárie?                                    | informacional   | descoberta   | sem página                                         | Reel R14                                                                                                    |
| Quando procurar um dentista com urgência?                   | informacional   | descoberta   | / (FAQ)                                            | Clínica não declara pronto-atendimento — não afirmar                                                        |
| Dentista na Freguesia do Ó                                  | local           | decisão      | /                                                  | JP 4º no teste (ver monitoramento)                                                                          |
| Clínica odontológica na Vila Bruna                          | local           | decisão      | /                                                  | JP 1º no teste                                                                                              |
| Dentista perto da Av. Edgar Facó                            | local           | decisão      | / (Como chegar)                                    | Referência visível no site                                                                                  |
| Dentista em Pirituba                                        | local           | decisão      | /                                                  | JP ausente no teste; história em Pirituba até 2023                                                          |
| Dentista na Brasilândia                                     | local           | decisão      | —                                                  | Não declarada como região atendida; não criar página                                                        |
| Implante dentário na Freguesia do Ó                         | local+comercial | decisão      | /tratamentos/implantes-dentarios                   | JP ausente no teste                                                                                         |
| Ortodontista na Freguesia do Ó                              | local+comercial | decisão      | /tratamentos/ortodontia                            | JP 2º (home)                                                                                                |
| Odontopediatra na Freguesia do Ó                            | local+comercial | decisão      | /tratamentos/odontopediatria                       | JP 6º                                                                                                       |
| Clareamento na Freguesia do Ó                               | local+comercial | decisão      | /tratamentos/clareamento-dental                    | JP 7º                                                                                                       |
| Prótese dentária na Freguesia do Ó                          | local+comercial | decisão      | /tratamentos/proteses-dentarias                    | JP ausente                                                                                                  |
| A JP aceita convênio?                                       | navegacional    | decisão      | / (Convênios)                                      | Lista em jp.ts                                                                                              |
| Quais as formas de pagamento da JP?                         | navegacional    | decisão      | / (FAQ)                                            | Formas sem condições (publicarCondicoes=false)                                                              |
| Qual o horário da JP Clínica?                               | navegacional    | decisão      | /, llms.txt, JSON-LD                               | Consistente                                                                                                 |
| Como agendar na JP Clínica?                                 | navegacional    | decisão      | / (FAQ)                                            | WhatsApp/telefone/form                                                                                      |
| Quem é a responsável técnica da JP?                         | navegacional    | confiança    | / (história), JSON-LD Person                       | Dra. Juliana, CROSP 75.159                                                                                  |
| Quais dentistas atendem na JP?                              | navegacional    | confiança    | / (equipe), JSON-LD                                | 5 com CRO                                                                                                   |
| A JP Clínica é a mesma coisa que a JP Odonto?               | navegacional    | confiança    | —                                                  | Risco de confusão (jpodonto.com.br aparece nas buscas da marca); resposta depende de confirmação da clínica |
| Há quanto tempo a JP existe?                                | navegacional    | confiança    | / (história)                                       | 24 anos; GBP diz 25 — corrigir GBP                                                                          |
| A JP atende pacientes com necessidades especiais?           | comercial       | decisão      | / (CUIDADOS_COMPLEMENTARES)                        | Declarado; detalhe de acessibilidade em A_CONFIRMAR                                                         |

## Padrão editorial para cada resposta nova

Pergunta → resposta direta (2–3 frases) → explicação → quando é indicado → como é a avaliação na JP → etapas → limitações (revisadas) → perguntas relacionadas → fontes (CFO, CRO-SP, Ministério da Saúde, ANVISA, literatura) → próximo passo. Autor e revisor **reais**, com CRO, e datas reais.

## Fluxo de aprovação clínica (obrigatório antes de publicar)

1. Rascunho (marketing) a partir da pergunta real, sem promessa, sem preço.
2. Revisão de um cirurgião-dentista da equipe → registra nome, CRO e data no próprio arquivo.
3. Responsável técnica aprova (Resolução CFO 196/2019).
4. Só então o `reviewedBy`/`lastReviewed` entra no JSON-LD — hoje um teste **proíbe** esses campos justamente para impedir revisão inventada; ao criar o primeiro artigo revisado, o teste deve passar a exigir que eles apontem para um `#pessoa-*` existente.

## Prioridade de conteúdo (pelo dado de busca)

1. **Implantes e próteses**: JP ausente nas duas buscas locais; maior valor comercial.
2. **Pirituba**: ausente; a clínica tem história real lá (até 2023) — conteúdo verdadeiro possível na página de história, não página de bairro.
3. Canal, gengiva, siso, DTM: há reels; falta texto indexável.
