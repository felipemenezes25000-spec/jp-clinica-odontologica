# Acessibilidade

> Rodada de 03/12/2026 · base `main` em `ef465ee` (PR #15, em produção) · branch `claude/engenharia-performance`.
> Ampliação de 04/12/2026 (trilha G do encerramento) · base `3783ed0`.

- Automático (rodadas anteriores, mantido): axe-core WCAG 2.0/2.1/2.2 A/AA sem violações em 10 rotas; Tab percorre sem foco invisível; skip link é o primeiro foco; Lighthouse a11y 100.
- Rodada de 03/12: a imagem do topo ganhou `srcset` sem mudar `alt`.
- **Não feito:** NVDA/VoiceOver com pessoa; zoom 200%/400% manual com leitor de tela; leitura de formulários por leitor de tela. Lighthouse/axe não comprovam conformidade.

## O que a ampliação de 04/12/2026 automatizou

Tudo em `e2e/publico/` (rodam em `npm run e2e:site`, nos projetos desktop e Pixel 7). É verificação de navegador automatizada: **não é teste com leitor de tela e não declara conformidade WCAG**.

| Arquivo                           | O que mede                                                                                                                                                                                                                                                                                                                                                                                                     |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `acessibilidade-publica.spec.ts`  | axe (WCAG 2.0/2.1/2.2 A e AA, falha em critical/serious) em 15 rotas, agora com `/urgencia-odontologica`, `/como-chegar`, `/sobre`, `/tratamentos`, `/tratamentos/clareamento-dental`, `/clareamento-dental`, `/carreiras` e `/trabalhe-conosco`; mais a home com a faixa de cookies visível e, no celular, o menu aberto em `/`, `/tratamentos/ortodontia` e `/conteudo`. Nenhuma regra do axe foi desligada. |
| `acessibilidade-ampliada.spec.ts` | foco visível (contorno ou sombra) em cada parada do Tab; skip link; um `main`, `banner`, `contentinfo` e `h1` por página; `nav` nomeadas; controles sem nome acessível; no painel móvel, foco inicial, Tab e Shift+Tab que não escapam, Escape devolvendo o foco ao botão; altura mínima dos alvos de contato.                                                                                                 |
| `movimento-reduzido.spec.ts`      | com `prefers-reduced-motion: reduce`: blocos `data-entra` visíveis sem rolar, nenhuma animação infinita, nenhum vídeo tocando; sem a preferência: animação que não termina exige botão de pausa.                                                                                                                                                                                                               |
| `reflow.spec.ts`                  | 320 px (400% de zoom em 1280) e 640 px (200%): sem rolagem horizontal e sem texto cortado, medido **por elemento** porque `overflow-x: hidden` no corpo da página (`styles.css`) mascara vazamento.                                                                                                                                                                                                            |
| `hidratacao-tardia.spec.ts`       | a home com o JS retido: telefone e WhatsApp nativos antes do React, um único evento de contato depois, rolagem preservada, menu e consentimento depois de hidratar, sem JS o contato continua acessível.                                                                                                                                                                                                       |

## Achados reais da ampliação (corrigidos)

- `/trabalhe-conosco` (celular): o link "Ver vagas" da barra de candidatura escondia o texto abaixo de 640 px e o ícone é decorativo, então o link ficava sem nome acessível (axe `link-name`, serious). Recebeu `aria-label="Ver vagas"`, sem mudar o visual.
- `/urgencia-odontologica` (320 px): a grade de cartões e o botão "Como chegar e pontos de referência" (sem quebra de linha) alargavam a página para 405 px e geravam rolagem horizontal. A grade passou a `grid-cols-1` e o botão quebra linha no celular.
- Teste do atalho "Pular para o conteúdo": o `<main>` não recebe foco, então a verificação passou a ser que o próximo Tab cai dentro do conteúdo.

## Roteiro manual de leitor de tela (NÃO EXECUTADO)

**Nenhum passo abaixo foi executado por leitor de tela real nesta rodada.** É o roteiro para a pessoa que for testar. Enquanto a tabela de execução estiver em branco, não há alegação de conformidade.

Preparação: NVDA no Windows (Chrome ou Firefox) e VoiceOver no iPhone (Safari) e no macOS (Safari); página em pt-BR; usar nome e telefone fictícios; não concluir o envio do WhatsApp com dado real. Teclas do NVDA: H (próximo título), D (próximo marco), K (próximo link), F (próximo campo), B (botão), Tab, Insert+F7 (listas de elementos). VoiceOver no iPhone: deslizar para a direita, rotor de títulos, links e marcos.

### Jornada A — ligar ou chamar no WhatsApp pela home

1. Abrir a home; o primeiro Tab deve anunciar "Pular para o conteúdo".
2. D até o marco principal e H até o título principal; o H1 descreve a clínica.
3. K (ou rotor de links) até o telefone e o WhatsApp do topo: o nome precisa ser entendível sem contexto (ligar para a clínica; WhatsApp com destino claro e aviso de nova aba).
4. Ativar o WhatsApp: abre uma vez, sem foco ou aviso confuso.
5. Voltar; recusar cookies pela faixa (anunciada como pergunta pendente, não modal) e conferir que o foco do usuário não foi roubado.
6. Repetir com o telefone: o sistema oferece a ligação.
7. Anotar se algo foi lido duas vezes ou ficou mudo.

### Jornada B — menu e navegação no celular

1. Rotor de botões até "Abrir menu": deve dizer recolhido/expandido (`aria-expanded`).
2. Ativar logo depois de carregar a página, sem esperar (o toque dado antes da hidratação agora é lembrado e aplicado: anotar se o menu respondeu uma vez só).
3. Com o menu aberto, o foco vai ao primeiro item e Tab/deslizar não escapa para o conteúdo de trás; a página atual é anunciada como atual.
4. Escape (teclado) ou "Fechar menu" fecha e devolve o foco ao botão.
5. Escolher "Tratamentos" e conferir o título da nova página.

### Jornada C — tratamento, dúvida e avaliação

1. Abrir `/tratamentos/implantes-dentarios`; H lê a hierarquia sem pular níveis.
2. Ir às perguntas frequentes e ao bloco "Dúvidas de saúde bucal sobre ..."; os links leem a pergunta inteira.
3. Abrir um artigo; conferir título, quem revisou (revisora e CRO), data, "quando procurar avaliação" e as referências como lista de links.
4. Voltar ao tratamento e ativar o CTA de agendar.
5. Imagens decorativas não geram ruído (alt vazio onde decorativo).

### Jornada D — formulário de contato

1. F até "Seu nome" e "Telefone com DDD": rótulo, tipo e dica lidos.
2. Enviar vazio: o foco vai ao primeiro campo com erro e a mensagem é lida junto do campo (`aria-describedby`).
3. Preencher com dados fictícios e enviar: anotar se há aviso de que o WhatsApp abriu em outra aba.
4. Com o JS atrasado (recarregar e tentar enviar de imediato), o botão deve estar desabilitado e anunciado como tal.

### Jornada E — urgência e mapa

1. `/urgencia-odontologica`: horário de urgência e telefone logo no começo da leitura.
2. Lista de sinais de alarme lida como lista.
3. `/como-chegar`: endereço, link de rota e mapa; o mapa não pode ser a única forma de obter o endereço.
4. Repetir com zoom de 200% e 400% e com tamanho de texto grande do sistema.

### Tabela de execução (em branco até a pessoa testar)

| Data | Pessoa | Leitor e versão | Navegador | SO  | Jornada e passo | Resultado (passou, falhou, observação) | Achado e trecho lido |
| ---- | ------ | --------------- | --------- | --- | --------------- | -------------------------------------- | -------------------- |
|      |        |                 |           |     |                 |                                        |                      |
|      |        |                 |           |     |                 |                                        |                      |
|      |        |                 |           |     |                 |                                        |                      |
|      |        |                 |           |     |                 |                                        |                      |

## Decisão em aberto: anúncio do envio do formulário

Hoje o formulário de contato **não anuncia o sucesso do envio** a leitor de tela: não há região de status (`role="status"` ou `aria-live`) para isso, e o envio abre o WhatsApp em outra aba. Os erros de validação já são ligados aos campos por `aria-describedby`/`aria-invalid` e o foco vai ao primeiro campo inválido.

Decisão: **não** acrescentar uma região `aria-live="polite"` antes do teste real com leitor de tela (Jornada D, passo 3). Motivo: ao abrir uma nova aba, o leitor já anuncia a troca de contexto, e uma região viva extra pode duplicar o anúncio. Depois do teste, se o envio ficar mudo, entra a região polite, com texto curto e sem dado do paciente.
