# Pauta editorial — textos clínicos

> Pauta E-05 da auditoria de SEO/AEO. Base: `docs/auditoria/aeo-perguntas.json` (perguntas reais do paciente, por estágio). Os textos aguardando revisão ficam em `src/lib/conteudo/em-revisao.ts` (o site não carrega esse arquivo; vazio desde 05/12/2026), os já aprovados em `src/lib/conteudo/textos/<slug>.ts` (listados em `rascunhos.ts`), e o documento de revisão em `docs/conteudo/RASCUNHOS-PARA-REVISAO.md` (gerado por `node scripts/exportar-rascunhos.mjs`).
>
> Atualizado em 05/12/2026. **Só está no ar o texto cuja versão exata foi aprovada por escrito pela responsável técnica (Dra. Juliana Pelisser Barbosa, CROSP 75.159) e registrada em `src/lib/conteudo/aprovacoes.ts`.** Hoje são 19 artigos publicados (contagem de `rascunhos.ts` e `aprovacoes.ts`) e nenhum aguardando revisão em `em-revisao.ts` (os 5 foram aprovados em 05/12/2026). Estado de produção vigente: `docs/auditoria/STATUS-IMPLEMENTACAO.md`.

## Textos já publicados

Aprovados em 03/12/2026 (5):

| Pergunta                                              | Slug                     |
| ----------------------------------------------------- | ------------------------ |
| Quando é preciso fazer tratamento de canal?           | `tratamento-de-canal`    |
| Gengiva sangrando ao escovar é normal?                | `gengiva-sangrando`      |
| Todo siso precisa ser extraído?                       | `siso-precisa-extrair`   |
| Qual a diferença entre dentadura e prótese protocolo? | `dentadura-ou-protocolo` |
| Dor na mandíbula pode ser DTM?                        | `dor-na-mandibula-dtm`   |

Aprovados em 04/12/2026 (9):

| Pergunta(s) do mapa                                                                                           | Slug                                    |
| ------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Dor de dente à noite: o que fazer? (descoberta)                                                               | `dor-de-dente-a-noite`                  |
| Mau hálito pode ser problema na gengiva? (descoberta)                                                         | `mau-halito-gengiva`                    |
| Ranger os dentes à noite faz mal? (descoberta); Bruxismo acontece só dormindo? (relacionada ao artigo de DTM) | `ranger-os-dentes-bruxismo`             |
| Boca seca aumenta o risco de cárie? (descoberta)                                                              | `boca-seca-carie`                       |
| Gestante pode ir ao dentista? (consideração)                                                                  | `gestante-no-dentista`                  |
| Dente de leite com cárie precisa tratar? (descoberta)                                                         | `carie-no-dente-de-leite`               |
| O que muda o orçamento de um implante dentário?                                                               | `quanto-custa-implante-dentario`        |
| Como saber se um dentista é bom?                                                                              | `como-saber-se-um-dentista-e-bom`       |
| Clareamento caseiro ou no consultório: qual a diferença?                                                      | `clareamento-caseiro-ou-no-consultorio` |

O de clareamento foi aprovado junto com a confirmação das respostas da clínica (ver `RT_E_CLINICA_04_12_2026` em `aprovacoes.ts`).

## Aprovados pela RT em 05/12/2026 e publicados (antes em `em-revisao.ts`)

Aprovados sem alterações pela RT em 05/12/2026 (`RT_05_12_2026` em `aprovacoes.ts`); cada texto está em `src/lib/conteudo/textos/<slug>.ts` e no ar em `/conteudo/<slug>`.

| Pergunta                                                           | Rascunho                                | Status             |
| ------------------------------------------------------------------ | --------------------------------------- | ------------------ |
| Como funciona o implante dentário e a cirurgia dói?                | `implante-dentario-como-funciona-e-dor` | Publicado em 05/12 |
| Quais cuidados tomar depois de colocar um implante dentário?       | `cuidados-depois-do-implante-dentario`  | Publicado em 05/12 |
| Por que o dente fica sensível ao gelado?                           | `dente-sensivel-ao-gelado`              | Publicado em 05/12 |
| Por que o dente fica amarelado e o clareamento enfraquece o dente? | `dente-amarelado-e-clareamento`         | Publicado em 05/12 |
| Retração gengival tem tratamento?                                  | `retracao-gengival-tem-tratamento`      | Publicado em 05/12 |

Critérios de escolha: pergunta sem resposta pública no mapa, sem repetir os artigos nem as páginas de tratamento, e com fonte oficial ou científica que sustente o texto. A correspondência de cada frase com a fonte deve ser conferida pela revisora (`FONTES-DOS-RASCUNHOS.md`).

### Pontos de atenção dos 6 rascunhos de 04/12/2026 (hoje aprovados; histórico)

Os seis textos abaixo constam como aprovados em 04/12/2026 (`aprovacoes.ts`). Os pontos ficam registrados porque explicam a origem de frases sensíveis; se a RT mudou algo ao aprovar, vale a versão aprovada, não esta nota. Nenhum texto aprovado foi alterado nesta atualização.

- **`dor-de-dente-a-noite`**: o prazo "mais de 2 dias" segue o NHS (toothache); a seção "Por que parece pior à noite?" é deliberadamente genérica (nenhuma das fontes explica o mecanismo); corte se preferir. Não há indicação de medicamento nem de dose. Os sinais de alerta (inchaço, febre, dificuldade para engolir ou respirar) vêm do NHS e do Manual MSD.
- **`gestante-no-dentista`**: a base é a diretriz do Ministério da Saúde (2022) e a ADA; a frase sobre radiografia é da ADA, não da diretriz brasileira. A frase sobre a posição na cadeira (decúbito lateral esquerdo ou almofada no lado direito; decúbito dorsal a 90 graus não recomendado no terceiro trimestre) NÃO está na página da ADA: vem da própria diretriz do Ministério da Saúde (2022, versão resumida, seção "Posicionamento da gestante na cadeira odontológica"), conferida abrindo o PDF. Pode-se citar a página exata ao aprovar. A pergunta relacionada "Gestante pode fazer radiografia?" e a de cuidados com o bebê ainda não têm texto próprio.
- **`ranger-os-dentes-bruxismo`**: complementa o artigo de DTM sem repetir a conduta de placa e fisioterapia; confirmar o tom sobre a placa. A frase "separa os dentes, protege contra o desgaste e pode reduzir a atividade dos músculos" segue o NIDCR ("may reduce muscle activity"). A versão anterior, que dizia que a placa não faz a pessoa deixar de apertar e que outros métodos foram pouco estudados, não constava no NIDCR nem no NHS e foi suavizada; MedlinePlus diz apenas que a placa ajuda a minimizar os efeitos do ranger e que, em alguns casos, os sintomas voltam ao parar de usá-la. Revisora: decidir se acrescenta essa ressalva.
- **`carie-no-dente-de-leite`**: as opções de conduta (acompanhar, restaurar, tratar a polpa, extrair) são gerais; a revisora pode ajustar ao protocolo da clínica. As fontes confirmam a importância dos dentes de leite, o conselho de procurar o dentista logo e a escovação com flúor. Quantidade de creme dental: a página do Ministério da Saúde (saúde bucal na primeira infância) diz "menos de um grão de arroz" sem distinguir idades; o NHS diz um grão de arroz até 3 anos e uma ervilha dos 3 aos 6. O texto cita os dois e a divergência deve ser resolvida pela revisora. Não foi encontrada, nesta rodada, diretriz nacional que defina a quantidade por faixa etária; falta essa referência nacional.
- Nenhum texto cita preço, plano, prazo, resultado ou comparação com outros profissionais.

## Backlog: perguntas ainda sem texto

Ainda sem rascunho por falta de espaço neste lote, mas viáveis só com fonte oficial: periodontite (o que é), tratamento de canal dói?, como é feita a extração do siso e cuidados depois, contenção depois do aparelho, como limpar aparelho fixo, faceta e lente de contato dental.

## Lacunas que dependem de informação da clínica (não foram escritas)

Tabela de 04/12/2026; o estado vigente de cada pergunta está em `aeo-perguntas.json` (por exemplo, urgência já tem página própria, `/urgencia-odontologica`, com texto aprovado). Estas perguntas só podem ser respondidas com um fato da clínica que não consta em `src/lib/jp.ts`. Escrever sobre elas sem confirmação seria inventar.

| Pergunta do mapa                                               | O que falta saber                                                                    |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Tem estacionamento?                                            | Se há estacionamento próprio, conveniado ou apenas vaga na rua.                      |
| Como chegar de transporte público?                             | Linhas de ônibus e pontos de referência confirmados pela clínica.                    |
| A clínica tem acessibilidade para cadeirantes?                 | Rampa, porta, banheiro e elevador, conforme a estrutura real.                        |
| Atende urgência odontológica?                                  | Se atende, em que dias e horários e como funciona o primeiro contato.                |
| Preciso levar exames na avaliação?                             | Rotina de primeira consulta: o que a clínica pede ou dispensa.                       |
| Dá para parcelar o tratamento? / Quais as formas de pagamento? | Condições reais de pagamento e parcelamento.                                         |
| A JP Clínica é a mesma coisa que a JP Odonto?                  | Posição oficial da clínica.                                                          |
| Quais convênios aceita (OdontoPrev, SulAmérica)?               | Lista confirmada e vigente; hoje depende do cadastro em `jp.ts`.                     |
| Harmonização orofacial e alinhadores de marca específica       | Marcas e técnicas realmente usadas (a clínica ainda não confirmou).                  |
| Faceta ou lente de contato dental                              | Quais materiais e técnicas a clínica oferece, antes de qualquer texto de comparação. |
| Resina ou faceta de porcelana?                                 | Mesma dependência: serviço e materiais confirmados.                                  |

## Como aprovar

1. Rode `node scripts/exportar-rascunhos.mjs` e envie `docs/conteudo/RASCUNHOS-PARA-REVISAO.md` à revisora.
2. Ela devolve, por escrito, nome completo, CRO, data e a **versão** de cada texto aprovado, com as correções que fizer.
3. Aplique as correções em `em-revisao.ts` (isso muda a versão) e regere o documento.
4. Com a versão final aprovada, **mova** o texto de `em-revisao.ts` para `rascunhos.ts` (mover não muda a versão) e acrescente a linha em `aprovacoes.ts`. Nunca registre aprovação que não aconteceu.
