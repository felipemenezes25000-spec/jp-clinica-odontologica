# Checklist único para a clínica

> Tudo o que o site só pode publicar depois de uma resposta da JP Clínica. Cada item traz a pergunta exata, por que importa, onde a resposta entra e o que continua retido até ela chegar. **Nada aqui está publicado nem aprovado**: sem resposta, o site não afirma.
>
> Fontes: `docs/auditoria/aeo-perguntas.json` (11 perguntas "BLOQUEADA PELA CLÍNICA"), `src/lib/conteudo/tratamentos-em-revisao.ts` (campos `{{PREENCHER}}`), `A_CONFIRMAR` e `CONVENIOS` em `src/lib/jp.ts`, `docs/auditoria/PENDENCIAS-EXTERNAS.md`. O teste `src/lib/aeo/visibilidade.test.ts` falha se uma pergunta bloqueada do mapa ou um `{{PREENCHER}}` ficar fora deste arquivo.
>
> Como responder: por escrito (WhatsApp ou e-mail), com o nome de quem respondeu e a data. Quem aprova o texto clínico é a responsável técnica (Dra. Juliana Pelisser Barbosa, CROSP 75.159); as respostas de fato (horário, estacionamento, convênio) são da clínica.

## Parte A. Texto clínico retido (duas perguntas com campo em branco)

### 1. Técnicas de clareamento

- **Pergunta exata:** "Quais técnicas de clareamento a JP realiza na clínica: caseiro, de consultório ou ambos?"
- **Campo em branco:** `{{PREENCHER: técnicas de clareamento realizadas na clínica (caseiro, de consultório ou ambos)}}`
- **Por que importa:** quem busca "clareamento dental" quer saber o que a clínica faz. O artigo sobre caseiro × consultório explica as duas técnicas em geral, sem afirmar qual a JP oferece.
- **Onde entra:** FAQ de `/tratamentos/clareamento-dental` ("Qual a diferença entre clareamento caseiro e de consultório?") e a resposta direta da mesma página.
- **Fica retido até a resposta:** essa pergunta de FAQ e a frase "A JP oferece ...". O mapa AEO continua tratando "Clareamento dental" sem afirmar técnica.

### 2. Acompanhante na consulta infantil

- **Pergunta exata:** "Qual é a regra da clínica para o responsável acompanhar a criança dentro do consultório infantil?"
- **Campo em branco:** `{{PREENCHER: política da JP sobre acompanhante dentro do consultório infantil}}`
- **Por que importa:** é a dúvida mais comum de pais de primeira consulta e muda a decisão de marcar.
- **Onde entra:** FAQ de `/tratamentos/odontopediatria` ("Os responsáveis podem acompanhar a consulta?").
- **Fica retido até a resposta:** essa pergunta inteira.

## Parte B. Perguntas do mapa AEO bloqueadas pela clínica

Cada linha abaixo é uma pergunta do mapa com cobertura "BLOQUEADA PELA CLÍNICA". O texto da pergunta é o do mapa.

### 3. Estacionamento

- **Pergunta exata:** "Tem estacionamento?" Se sim: próprio, conveniado ou só na rua? Gratuito ou pago? Qual o endereço do conveniado?
- **Por que importa:** é pergunta frequente de quem vem de carro e hoje o site não diz nada.
- **Onde entra:** `/como-chegar` e a FAQ "Onde fica a clínica".
- **Fica retido:** qualquer menção a estacionamento.

### 4. Atendimento no sábado

- **Pergunta exata:** "A JP abre sábado?" Se abrir: em quais sábados e em que horário?
- **Atenção:** a ficha do Perfil da Empresa registra, em 15/09/2026, a resposta "não atende aos sábados". O mapa mantém a pergunta bloqueada até a clínica reconfirmar por escrito, porque a resposta não está guardada com data e autoria.
- **Onde entra:** `CLINICA.horario`, `HORARIO_ESTRUTURADO` (JSON-LD) e `/como-chegar`.
- **Fica retido:** o site informa só segunda a sexta.

### 5. Exames na primeira consulta

- **Pergunta exata:** "Preciso levar exames na avaliação?" Há regra geral (por exemplo, radiografias recentes) ou só para implante?
- **Por que importa:** o paciente decide o que levar antes de vir.
- **Onde entra:** futuro conteúdo "Como é a primeira consulta" (a responsável técnica revisa); a página de implantes cobre só esse caso.
- **Fica retido:** qualquer regra geral de exames.

### 6. Transporte público e ônibus

- **Pergunta exata:** "Como chegar à JP Clínica de transporte público?" Quais linhas de ônibus (ou estação) a clínica recomenda?
- **Por que importa:** parte do público não dirige.
- **Onde entra:** `/como-chegar` (hoje só leva ao Google Maps no modo transporte público e ao site da SPTrans, sem afirmar linhas).
- **Fica retido:** nomes e números de linhas.
- **Relacionado:** a referência "obras da futura estação Penteado do metrô" precisa ser trocada quando a estação abrir (previsão informada: fim de 2026; o teste vence em 01/02/2027).

### 7. Urgência sem hora marcada e por convênio

- **Pergunta exata:** "A urgência é atendida sem hora marcada? Quem tem convênio é atendido na urgência pelo plano?"
- **Já confirmado (04/12/2026, Felipe):** a clínica atende urgência de segunda a sexta, das 9h às 18h, com contato inicial pelo WhatsApp.
- **Onde entra:** `/urgencia-odontologica` (texto aprovado pela RT, que não muda sem nova aprovação). A resposta nova entraria como frase própria, aprovada à parte.
- **Fica retido:** qualquer afirmação sobre "sem hora marcada" ou convênio na urgência.

### 8. Acessibilidade para cadeirantes

- **Pergunta exata:** "A clínica tem acessibilidade para cadeirantes?" O que exatamente existe: entrada sem degraus, banheiro adaptado, transferência da cadeira odontológica?
- **Itens de `A_CONFIRMAR` (jp.ts) que dependem desta resposta:**
  - "Atendimento sem transferência da cadeira de rodas": falta a confirmação da Ana sobre os mecanismos de adaptação da cadeira odontológica.
  - "Banheiro adaptado e entrada sem degraus, ditos com essas palavras": a clínica respondeu sim às duas perguntas e acrescentou que há barras; confirmar o que é cada "sim".
- **Onde entra:** `ATENDIMENTO` em `jp.ts` (home) e a FAQ sobre necessidades especiais.
- **Fica retido:** frases como "sem precisar sair da cadeira de rodas".

### 9. Atendimento em inglês

- **Pergunta exata:** "O atendimento em inglês é um compromisso da clínica (alguém atende e explica em inglês) ou apenas inglês básico?"
- **Item de `A_CONFIRMAR`:** "Atendimento em inglês" (a clínica informou inglês básico).
- **Onde entra:** `ATENDIMENTO` e, se aprovado, o JSON-LD.
- **Fica retido:** qualquer menção a inglês.

### 10. Alinhadores da marca Invisalign e facetas

- **Pergunta exata (alinhadores):** "A clínica tem credenciamento documental para alinhadores da marca Invisalign?" Item de `A_CONFIRMAR`: "Alinhadores da marca Invisalign". Sem contrato, o site diz apenas "alinhadores transparentes".
- **Pergunta exata (facetas):** "A clínica faz facetas? De qual material: porcelana, resina ou ambos?"
- **Situação:** "Facetas" e "Alinhadores transparentes" entraram no site em 15/09/2026 (commit `0cc478a`) na lista de áreas atendidas (`CUIDADOS_COMPLEMENTARES`), a partir do questionário respondido pela Dra. Juliana naquele dia. Não há página nem texto clínico sobre eles. O mapa AEO foi corrigido para refletir isso (a linha de facetas deixou de dizer que "não constam entre os serviços").
- **Perguntas do mapa envolvidas:** "Faceta dental é a mesma coisa que lente de contato?" (lacuna de conteúdo, que a RT pode redigir) e "Resina ou faceta de porcelana?" (bloqueada: depende do material).
- **Onde entra:** futuro conteúdo em `/conteudo` e `/tratamentos/ortodontia` (alinhadores).
- **Fica retido:** a comparação entre materiais e qualquer marca de alinhador. A lista de áreas atendidas mantém "Facetas" e "Alinhadores transparentes" até alguém dizer que estão errados.

### 11. Preço e parcelamento

- **Perguntas exatas do mapa:** "Quanto custa um implante dentário?", "Quanto custa um aparelho ortodôntico?", "Quanto custa clareamento dental?", "Dá para parcelar o tratamento?" e "Quais as formas de pagamento?"
- **Decisão já registrada:** o site não publica valores nem formas de pagamento (item 2.4, aprovado pelo Felipe em 04/12/2026); diz apenas "Informações sobre pagamento na recepção." As condições (6x sem juros, até 24x com juros) ficam só como roteiro da recepção.
- **O que a clínica precisa confirmar:** (a) que a política de orçamento é "só após avaliação, não por mensagem ou telefone" (texto `quantoCusta` retido em `tratamentos-em-revisao.ts`); (b) qual é o canal para quem pergunta valor (WhatsApp, telefone, presencial).
- **Onde entra:** bloco "quanto custa" de cada tratamento e a FAQ.
- **Fica retido:** o texto `quantoCusta` de todos os tratamentos e qualquer número.

## Parte C. Decisões e conferências de cadastro

### 12. Lista vigente de convênios (site 8 × CRC 6)

- **Pergunta exata:** "Qual é a lista oficial e vigente de convênios aceitos?"
- **Hoje:** o site usa `CONVENIOS_SITE` (8): SulAmérica, Porto Seguro, Bradesco, OdontoPrev, Dental Par, Rede Brazil Dental, **Sempre Odonto** e **Odonto Empresas** (as duas últimas acrescentadas em 16/09/2026). O CRC usa `CONVENIOS` (6), sem essas duas.
- **Por que importa:** o site e o atendimento não podem dar respostas diferentes. As perguntas do mapa sobre OdontoPrev e SulAmérica dependem de a lista estar certa.
- **Onde entra:** seção de convênios, FAQ, JSON-LD, `llms.txt` e, depois, a unificação das duas constantes.
- **Fica retido:** a unificação das listas.

### 13. Nome e CRO de quem faz harmonização orofacial (opcional)

- **Pergunta exata:** "Quem realiza harmonização orofacial na JP? Podemos divulgar nome e CRO (e o registro de especialidade, se houver)?"
- **Por que importa:** a FAQ publicada explica que o profissional deve ser habilitado (Res. CFO 198/2019), mas não nomeia ninguém.
- **Onde entra:** `/tratamentos/harmonizacao-orofacial`.
- **Fica retido:** nomear o profissional. Se a clínica preferir não divulgar, nada muda.

### 14. Vínculo do artigo de canal com um tratamento

- **Pergunta exata (para a RT):** "O artigo sobre tratamento de canal fica ligado à página de Restaurações, ou a clínica autoriza criar uma página de endodontia?"
- **Hoje:** o artigo está ligado a `restauracoes` (`tratamentoRelacionado`) e não existe página de endodontia (`/tratamentos/endodontia` responde 404).
- **Fica retido:** a página de endodontia e a pergunta "Tratamento de canal na Freguesia do Ó" continuam parciais.

### 15. Título aprovado da urgência × H1

- **Pergunta exata (para o Felipe):** "Usamos o título aprovado 'Urgência odontológica: o que fazer e quando procurar atendimento' como subtítulo visível, ou o campo é aposentado?"
- **Hoje:** o título aprovado (63 caracteres, travado em teste) não aparece; o H1 da rota é "Urgência odontológica na Vila Bruna, região da Freguesia do Ó" e o `title` usa o título local (limite de 60 caracteres).
- **Onde entra:** `/urgencia-odontologica`, como `h2` ou subtítulo, sem mexer no H1 nem no `title`.
- **Fica retido:** a exibição do título aprovado.

### 16. Vila Cruz das Almas como região atendida

- **Pergunta exata:** "A clínica quer atender e divulgar a Vila Cruz das Almas como região atendida?"
- **Hoje:** o site lista como regiões atendidas só Freguesia do Ó, Cachoeirinha e Pirituba (informadas pela clínica em 15/09/2026). Não há registro de Vila Cruz das Almas no código nem nas docs; o item entra aqui para a clínica decidir.
- **Onde entra:** `CLINICA.regioes` (alimenta `areaServed` do JSON-LD e `/como-chegar`) e, se houver distância medida, `BAIRROS_PROXIMOS`.
- **Fica retido:** o bairro não é citado em nenhuma página.

### 17. Fotos de profissionais que saíram da equipe

- **Pergunta exata:** "As fotos de profissionais que saíram da clínica foram retiradas de todos os lugares onde a clínica as usa (Perfil da Empresa no Google, redes sociais, materiais)?"
- **Hoje:** o site já tirou quem saiu; o Perfil da Empresa ainda precisa ser conferido (pendência "fotos de quem saiu").
- **Onde entra:** Perfil da Empresa no Google (edição por quem administra o perfil).
- **Fica retido:** nada no site; é uma limpeza fora dele.

### 18. Dados do Perfil da Empresa que dependem da clínica

- **Pergunta exata:** "Confirmem os dados do Perfil da Empresa: descrição (a que diz '25 anos' deve dizer '24 anos'), categorias, link do site com marcação de origem (UTM), acento de 'Freguesia do Ó' no endereço, WhatsApp como telefone principal."
- **Onde entra:** Perfil da Empresa no Google (quem edita o perfil).
- **Fica retido:** a edição do perfil. Este repositório não altera a conta.

## Resumo para acompanhar

| Parte | Itens | O que destrava                                             |
| ----- | ----- | ---------------------------------------------------------- |
| A     | 1-2   | Duas perguntas de FAQ de tratamento                        |
| B     | 3-11  | Nove respostas de fato que o site hoje não afirma          |
| C     | 12-18 | Conferências de cadastro e decisões (clínica, RT e Felipe) |
