# Pauta editorial — textos clínicos

> Pauta E-05 da auditoria de SEO/AEO. Base: `docs/auditoria/aeo-perguntas.json` (perguntas reais do paciente, por estágio). Os textos aguardando revisão estão em `src/lib/conteudo/em-revisao.ts` (o site não carrega esse arquivo), os já aprovados em `rascunhos.ts`, e o documento de revisão em `docs/conteudo/RASCUNHOS-PARA-REVISAO.md` (gerado por `node scripts/exportar-rascunhos.mjs`).
>
> **Nada aqui está no ar.** Só vai ao site o texto cuja versão exata foi aprovada por escrito pela responsável técnica (Dra. Juliana Pelisser Barbosa, CROSP 75.159) e registrada em `src/lib/conteudo/aprovacoes.ts`. Os seis rascunhos novos estão **AGUARDANDO REVISÃO**.

## Textos já publicados (aprovados em 03/12/2026)

| Pergunta                                              | Slug                     |
| ----------------------------------------------------- | ------------------------ |
| Quando é preciso fazer tratamento de canal?           | `tratamento-de-canal`    |
| Gengiva sangrando ao escovar é normal?                | `gengiva-sangrando`      |
| Todo siso precisa ser extraído?                       | `siso-precisa-extrair`   |
| Qual a diferença entre dentadura e prótese protocolo? | `dentadura-ou-protocolo` |
| Dor na mandíbula pode ser DTM?                        | `dor-na-mandibula-dtm`   |

## Rascunhos novos para revisão

| Pergunta(s) do mapa                                                                                           | Rascunho                    | URL futura (só após aprovação)        | Status             |
| ------------------------------------------------------------------------------------------------------------- | --------------------------- | ------------------------------------- | ------------------ |
| Dor de dente à noite: o que fazer? (descoberta)                                                               | `dor-de-dente-a-noite`      | `/conteudo/dor-de-dente-a-noite`      | Aguardando revisão |
| Mau hálito pode ser problema na gengiva? (descoberta)                                                         | `mau-halito-gengiva`        | `/conteudo/mau-halito-gengiva`        | Aguardando revisão |
| Ranger os dentes à noite faz mal? (descoberta); Bruxismo acontece só dormindo? (relacionada ao artigo de DTM) | `ranger-os-dentes-bruxismo` | `/conteudo/ranger-os-dentes-bruxismo` | Aguardando revisão |
| Boca seca aumenta o risco de cárie? (descoberta)                                                              | `boca-seca-carie`           | `/conteudo/boca-seca-carie`           | Aguardando revisão |
| Gestante pode ir ao dentista? (consideração)                                                                  | `gestante-no-dentista`      | `/conteudo/gestante-no-dentista`      | Aguardando revisão |
| Dente de leite com cárie precisa tratar? (descoberta; a página de odontopediatria não responde)               | `carie-no-dente-de-leite`   | `/conteudo/carie-no-dente-de-leite`   | Aguardando revisão |

Critérios de escolha: pergunta sem resposta pública no mapa, sem repetir os cinco artigos nem as páginas de tratamento, e com fonte oficial ou científica que sustente o texto. URLs abertas em 04/12/2026 (NHS, MedlinePlus, NIDCR/NIH, ADA, Ministério da Saúde, BVS APS, Manual MSD); a correspondência de cada frase com a fonte deve ser conferida pela revisora. Frases sensíveis, com a origem verificada nesta rodada: quantidade de creme dental infantil, posição da gestante na cadeira, função da placa no bruxismo e prazo de 2 dias para a dor de dente (ver pontos abaixo).

### Pontos para a revisora olhar com atenção

- **`dor-de-dente-a-noite`**: o prazo "mais de 2 dias" segue o NHS (toothache); a seção "Por que parece pior à noite?" é deliberadamente genérica (nenhuma das fontes explica o mecanismo); corte se preferir. Não há indicação de medicamento nem de dose. Os sinais de alerta (inchaço, febre, dificuldade para engolir ou respirar) vêm do NHS e do Manual MSD.
- **`gestante-no-dentista`**: a base é a diretriz do Ministério da Saúde (2022) e a ADA; a frase sobre radiografia é da ADA, não da diretriz brasileira. A frase sobre a posição na cadeira (decúbito lateral esquerdo ou almofada no lado direito; decúbito dorsal a 90 graus não recomendado no terceiro trimestre) NÃO está na página da ADA: vem da própria diretriz do Ministério da Saúde (2022, versão resumida, seção "Posicionamento da gestante na cadeira odontológica"), conferida abrindo o PDF. Pode-se citar a página exata ao aprovar. A pergunta relacionada "Gestante pode fazer radiografia?" e a de cuidados com o bebê ainda não têm texto próprio.
- **`ranger-os-dentes-bruxismo`**: complementa o artigo de DTM sem repetir a conduta de placa e fisioterapia; confirmar o tom sobre a placa. A frase "separa os dentes, protege contra o desgaste e pode reduzir a atividade dos músculos" segue o NIDCR ("may reduce muscle activity"). A versão anterior, que dizia que a placa não faz a pessoa deixar de apertar e que outros métodos foram pouco estudados, não constava no NIDCR nem no NHS e foi suavizada; MedlinePlus diz apenas que a placa ajuda a minimizar os efeitos do ranger e que, em alguns casos, os sintomas voltam ao parar de usá-la. Revisora: decidir se acrescenta essa ressalva.
- **`carie-no-dente-de-leite`**: as opções de conduta (acompanhar, restaurar, tratar a polpa, extrair) são gerais; a revisora pode ajustar ao protocolo da clínica. As fontes confirmam a importância dos dentes de leite, o conselho de procurar o dentista logo e a escovação com flúor. Quantidade de creme dental: a página do Ministério da Saúde (saúde bucal na primeira infância) diz "menos de um grão de arroz" sem distinguir idades; o NHS diz um grão de arroz até 3 anos e uma ervilha dos 3 aos 6. O texto cita os dois e a divergência deve ser resolvida pela revisora. Não foi encontrada, nesta rodada, diretriz nacional que defina a quantidade por faixa etária; falta essa referência nacional.
- Nenhum texto cita preço, plano, prazo, resultado ou comparação com outros profissionais.

## Backlog: perguntas ainda sem texto

Ainda sem rascunho por falta de espaço neste lote, mas viáveis só com fonte oficial: retração gengival (tem tratamento?), periodontite (o que é), tratamento de canal dói?, como é feita a extração do siso e cuidados depois, clareamento enfraquece os dentes?, contenção depois do aparelho, como limpar aparelho fixo, faceta e lente de contato dental.

## Lacunas que dependem de informação da clínica (não foram escritas)

Estas perguntas só podem ser respondidas com um fato da clínica que não consta em `src/lib/jp.ts`. Escrever sobre elas sem confirmação seria inventar.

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
