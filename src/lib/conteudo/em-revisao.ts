/**
 * TEXTOS CLÍNICOS EM REVISÃO — redigidos, ainda sem aprovação registrada.
 *
 * Ficam fora de rascunhos.ts de propósito: nada do site importa este arquivo,
 * então o texto não entra no JavaScript público enquanto não for aprovado
 * (rascunhos.ts vai para o cliente junto com artigos.ts).
 *
 * Para publicar um deles: a revisora aprova a versão (`node
 * scripts/exportar-rascunhos.mjs` mostra a versão de cada texto), o texto é
 * MOVIDO daqui para RASCUNHOS e a linha de aprovação entra em aprovacoes.ts.
 * Mover não muda a versão. O teste de artigos falha se um texto daqui tiver
 * aprovação vigente sem ter sido movido.
 *
 * Sem preço, sem promessa de resultado (Res. CFO 196/2019).
 * Sem imports com "@/" para o script de exportação ler direto pelo Node.
 */
import type { Rascunho } from "./rascunhos";

export const EM_REVISAO: readonly Rascunho[] = [
  {
    slug: "dor-de-dente-a-noite",
    pergunta: "Dor de dente à noite: o que pode ser e o que fazer?",
    respostaDireta:
      "Dor de dente que aparece ou piora à noite costuma ter origem em cárie profunda, restauração quebrada, trinca, infecção na raiz ou na gengiva, siso nascendo ou ranger dos dentes. A hora da dor não indica a causa: só o exame mostra, e dor que persiste por mais de 2 dias pede avaliação do dentista.",
    secoes: [
      {
        titulo: "O que costuma estar por trás",
        texto:
          "Cárie que chegou perto ou dentro da polpa (o interior do dente), restauração quebrada ou solta, dente trincado, infecção na raiz (abscesso), gengiva inflamada, siso que não terminou de nascer e o ranger dos dentes durante o sono. Dor espontânea, que acorda a pessoa ou continua depois de passar o estímulo, costuma indicar que a polpa está comprometida e merece avaliação mais rápida do que um desconforto passageiro.",
      },
      {
        titulo: "Por que parece pior à noite?",
        texto:
          "É um relato muito comum. Costuma-se explicar pelo fato de a pessoa estar deitada e sem distrações, o que torna a dor mais perceptível. A hora em que a dor aparece não diz qual é a causa nem a gravidade; o que decide é o exame com o dentista, geralmente com radiografia.",
      },
      {
        titulo: "O que fazer enquanto não consegue atendimento",
        texto:
          "Comer alimentos macios, escovar com escova macia e cuidado, evitar mastigar do lado que dói e evitar alimentos muito doces, quentes ou gelados. Sobre remédio para a dor, converse com um dentista, médico ou farmacêutico: a escolha depende da idade, de outras doenças, de gravidez e de outros medicamentos em uso. Esses cuidados aliviam, mas não tratam a causa.",
      },
    ],
    quandoProcurarAvaliacao:
      "Procure atendimento sem demora se a dor vier com inchaço no rosto, na mandíbula ou no pescoço, febre, pus, dificuldade para abrir a boca, engolir ou respirar, ou inchaço perto do olho: são sinais de que a infecção pode estar se espalhando e o caso deve ser visto de imediato, em serviço de urgência se necessário. Dor que dura mais de 2 dias, que acorda a pessoa ou que piora ao mastigar também deve ser avaliada pelo dentista.",
    limitacoes:
      "Texto informativo, que não substitui o exame e não permite diagnóstico à distância: a mesma dor pode vir de causas muito diferentes. Não traz indicação de medicamento nem de dose. Dor que some sozinha não quer dizer que o problema passou — infecção na raiz pode ficar silenciosa.",
    perguntasRelacionadas: [
      "Dor de dente à noite: o que fazer?",
      "Quando é preciso fazer tratamento de canal?",
      "Dente sensível ao gelado: o que pode ser?",
    ],
    referencias: [
      {
        titulo: "Toothache — NHS",
        url: "https://www.nhs.uk/conditions/toothache/",
        fonte: "NHS",
      },
      {
        titulo: "Dor de dente — Manual MSD, versão para a família",
        url: "https://www.msdmanuals.com/pt/casa/dist%C3%BArbios-da-boca-e-dos-dentes/sintomas-de-doen%C3%A7as-dentais-e-orais/dor-de-dente",
        fonte: "Manual MSD",
      },
    ],
    tratamentoRelacionado: "restauracoes",
  },
  {
    slug: "mau-halito-gengiva",
    pergunta: "Mau hálito pode ser problema na gengiva?",
    respostaDireta:
      "Pode. Na maior parte dos casos o mau hálito (halitose) vem da própria boca: placa e inflamação na gengiva, cáries, restaurações ou próteses mal adaptadas e, muito comumente, a saburra, a camada de bactérias sobre a língua. Causas fora da boca existem, mas são menos frequentes. A avaliação do dentista é o primeiro passo.",
    secoes: [
      {
        titulo: "O que costuma causar mau hálito",
        texto:
          "A grande maioria dos casos tem origem na cavidade oral. As causas mais citadas são a saburra lingual e as doenças da gengiva, como gengivite e periodontite, além de cáries, restos de alimento retidos entre os dentes e próteses ou restaurações mal adaptadas. Boca seca, tabagismo e alguns alimentos também influenciam. Causas respiratórias (como sinusite) e digestivas são menos comuns.",
      },
      {
        titulo: "Como o dentista investiga",
        texto:
          "A avaliação olha a gengiva (inclusive com medição das bolsas ao redor dos dentes), a língua, as cáries e o encaixe de restaurações e próteses, e pergunta sobre hábitos, medicamentos e sintomas de nariz, garganta e estômago. Quando a boca não explica o problema, o paciente pode ser encaminhado a um médico para investigar outras origens.",
      },
      {
        titulo: "O que ajuda no dia a dia",
        texto:
          "Escovar os dentes e a língua, usar fio dental ou escovas interdentais e fazer a limpeza profissional na periodicidade indicada pelo dentista. Enxaguantes podem ser auxiliares, mas não resolvem a causa se a gengiva ou um dente estiver doente: o essencial é tratar a origem do problema.",
      },
    ],
    quandoProcurarAvaliacao:
      "Quando o mau hálito dura mais de algumas semanas apesar de boa higiene, vem junto com gengiva que sangra, inchada ou com pus, ou com dente solto. Procure um médico se houver febre, secreção no nariz ou na garganta, ou sintomas fora da boca; e o dentista logo se aparecer uma mancha de aspecto anormal na boca.",
    limitacoes:
      "Texto informativo, que não substitui o exame: o cheiro não permite saber a causa à distância. Algumas pessoas sentem um odor que os outros não percebem, e o dentista ajuda a separar uma situação da outra.",
    perguntasRelacionadas: [
      "Gengiva sangrando ao escovar é normal?",
      "Boca seca aumenta o risco de cárie?",
      "De quanto em quanto tempo fazer limpeza?",
    ],
    referencias: [
      {
        titulo: "Bad breath — NHS",
        url: "https://www.nhs.uk/conditions/bad-breath/",
        fonte: "NHS",
      },
      {
        titulo: "Como devemos tratar a halitose? — BVS Atenção Primária à Saúde",
        url: "https://aps-repo.bvs.br/aps/como-devemos-tratar-a-halitose/",
        fonte: "BVS APS",
      },
      {
        titulo: "Mau hálito — Manual MSD, versão para a família",
        url: "https://www.msdmanuals.com/pt/casa/dist%C3%BArbios-da-boca-e-dos-dentes/sintomas-de-doen%C3%A7as-dentais-e-orais/mau-h%C3%A1lito",
        fonte: "Manual MSD",
      },
    ],
    tratamentoRelacionado: "limpeza-profilaxia",
  },
  {
    slug: "ranger-os-dentes-bruxismo",
    pergunta: "Ranger ou apertar os dentes faz mal?",
    respostaDireta:
      "Pode fazer. O bruxismo é o ato de ranger ou apertar os dentes, acordado ou dormindo. Casos leves às vezes não precisam de tratamento, mas o hábito pode desgastar, trincar ou quebrar dentes e causar dor na mandíbula e dor de cabeça. Como muita gente não percebe que faz isso, o dentista costuma ser quem identifica os sinais.",
    secoes: [
      {
        titulo: "Por que as pessoas rangem ou apertam os dentes",
        texto:
          "Não há uma causa única. Estresse e tensão emocional estão entre os fatores mais associados, junto com genética, tabagismo, álcool e cafeína, problemas do sono e o efeito colateral de alguns medicamentos. O bruxismo pode acontecer durante o dia, quando a pessoa aperta os dentes sem perceber, e durante o sono.",
      },
      {
        titulo: "Sinais que o dentista procura",
        texto:
          "Dentes desgastados, lascados ou trincados, sensibilidade, músculos da face doloridos ou cansados ao acordar, dor de cabeça e dor na região da mandíbula. Quem divide o quarto com outra pessoa às vezes ouve o ranger. Em crianças o hábito também ocorre e merece avaliação se houver dor ou desgaste.",
      },
      {
        titulo: "O que costuma ser feito",
        texto:
          "O cuidado se concentra em reduzir o dano e os sintomas: tomar consciência do hábito e manter os dentes levemente separados durante o dia, cuidar do estresse e do sono, rever cafeína, álcool e cigarro e, quando indicado, usar uma placa de proteção feita pelo dentista. Dentes danificados podem precisar de reparo. A placa separa os dentes, o que protege contra o desgaste, e pode reduzir a atividade dos músculos ligada ao ranger e apertar.",
      },
    ],
    quandoProcurarAvaliacao:
      "Quando houver dor na mandíbula, no rosto ou no ouvido, dor de cabeça ao acordar, dentes desgastados, lascados ou sensíveis, estalos ou travamento da mandíbula, ou se alguém notar que você range os dentes dormindo. Procure o dentista logo se tiver dificuldade para abrir a boca ou para comer.",
    limitacoes:
      "Texto informativo, que não substitui o exame. O mesmo sintoma pode ter outras causas (inclusive problemas da articulação da mandíbula, de ouvido ou de seios da face), e por isso o diagnóstico é clínico.",
    perguntasRelacionadas: [
      "Dor na mandíbula pode ser DTM?",
      "Bruxismo acontece só dormindo?",
      "Fisioterapia ajuda na DTM?",
    ],
    referencias: [
      {
        titulo: "Teeth grinding (bruxism) — NHS",
        url: "https://www.nhs.uk/conditions/teeth-grinding/",
        fonte: "NHS",
      },
      {
        titulo: "Bruxism — National Institute of Dental and Craniofacial Research (NIH)",
        url: "https://www.nidcr.nih.gov/health-info/bruxism",
        fonte: "NIDCR/NIH",
      },
      {
        titulo: "Bruxism — MedlinePlus (NIH)",
        url: "https://medlineplus.gov/ency/article/001413.htm",
        fonte: "MedlinePlus",
      },
    ],
  },
  {
    slug: "boca-seca-carie",
    pergunta: "Boca seca aumenta o risco de cárie?",
    respostaDireta:
      "Sim. A saliva lava restos de alimento e contém minerais que ajudam o esmalte a se recuperar. Com pouca saliva, o risco de cárie e de infecções na boca aumenta. A boca seca tem causas variadas, como medicamentos e doenças, e vale investigar a origem e reforçar a prevenção com o dentista.",
    secoes: [
      {
        titulo: "O que a saliva faz pelos dentes",
        texto:
          "Ela remove partículas de alimento, ajuda a reduzir a acidez que as bactérias produzem depois das refeições e traz minerais que ajudam a repor os que o esmalte perdeu. Quando o fluxo cai, essa proteção funciona pior e a cárie aparece com mais facilidade. A secura durante a noite pesa especialmente.",
      },
      {
        titulo: "Por que a boca fica seca",
        texto:
          "Medicamentos são a causa mais comum, pois muitos remédios de uso contínuo reduzem a saliva. Também entram radioterapia de cabeça e pescoço, algumas doenças como diabetes e síndrome de Sjögren, respiração pela boca, desidratação, cigarro e álcool. Quem usa remédio de uso contínuo não deve suspendê-lo por conta própria: a conversa é com o médico que o prescreveu.",
      },
      {
        titulo: "Como o dentista ajuda",
        texto:
          "Avalia o risco de cárie, orienta o uso de flúor, a higiene e a redução de açúcar e de bebidas ácidas, e define a frequência das consultas de acompanhamento. Beber água ao longo do dia e mastigar chiclete sem açúcar podem estimular a saliva em parte das pessoas. Em alguns casos é preciso envolver o médico para investigar a causa.",
      },
    ],
    quandoProcurarAvaliacao:
      "Quando a sensação de boca seca persistir por semanas, vier com dificuldade para falar, mastigar ou engolir, dor ou feridas na boca, gengiva vermelha ou inchada, manchas brancas, ou quando cáries aparecerem em pessoa que antes quase não tinha. Quem faz radioterapia ou usa muitos medicamentos deve avisar o dentista.",
    limitacoes:
      "Texto informativo, sem indicação de medicamento ou produto específico. A boca seca pode refletir uma doença que precisa de investigação médica. Escovar bem reduz, mas não elimina o risco quando a saliva é pouca.",
    perguntasRelacionadas: [
      "Mau hálito pode ser problema na gengiva?",
      "De quanto em quanto tempo fazer limpeza?",
      "Dente sensível ao gelado: o que pode ser?",
    ],
    referencias: [
      {
        titulo: "Dry mouth — NHS",
        url: "https://www.nhs.uk/conditions/dry-mouth/",
        fonte: "NHS",
      },
      {
        titulo: "Dry Mouth — MedlinePlus (NIH)",
        url: "https://medlineplus.gov/drymouth.html",
        fonte: "MedlinePlus",
      },
      {
        titulo: "Boca seca — Manual MSD, versão para a família",
        url: "https://www.msdmanuals.com/pt/casa/dist%C3%BArbios-da-boca-e-dos-dentes/sintomas-de-doen%C3%A7as-dentais-e-orais/boca-seca",
        fonte: "Manual MSD",
      },
    ],
    tratamentoRelacionado: "limpeza-profilaxia",
  },
  {
    slug: "gestante-no-dentista",
    pergunta: "Gestante pode ir ao dentista?",
    respostaDireta:
      "Pode e deve. O Ministério da Saúde orienta que a consulta odontológica faça parte do pré-natal e que os tratamentos de rotina não sejam limitados a um trimestre específico: o dentista avalia o risco e o benefício de cada procedimento junto com a gestante. Dor, sangramento da gengiva e infecção não devem esperar o parto.",
    secoes: [
      {
        titulo: "Por que a consulta faz parte do pré-natal",
        texto:
          "As alterações hormonais da gravidez deixam a gengiva mais sujeita a inflamação e sangramento. A consulta também é o momento de orientar a higiene e a prevenção de cárie para a mãe e para o bebê. Estudos observacionais associam a doença da gengiva a desfechos desfavoráveis na gestação, mas isso não prova que uma cause a outra.",
      },
      {
        titulo: "Procedimentos, radiografia e posição na cadeira",
        texto:
          "A diretriz brasileira recomenda que os tratamentos odontológicos da atenção primária sejam realizados sem limitação de tipo ou de período da gestação, com avaliação cuidadosa pelo dentista. A Associação Dentária Americana (ADA) considera seguras as radiografias odontológicas em qualquer fase da gravidez quando necessárias. Na cadeira, a diretriz do Ministério da Saúde orienta que a gestante fique deitada de lado, sobre o lado esquerdo, ou com uma almofada de apoio nas costas, do lado direito. No terceiro trimestre, a posição deitada de barriga para cima, com o encosto a 90 graus, não é recomendada, principalmente sem esse apoio. Medicamentos e anestésicos são escolhidos pelo dentista conforme a gestação; avise sempre que estiver grávida e o que estiver tomando.",
      },
      {
        titulo: "Enjoo, vômito e cuidados em casa",
        texto:
          "O vômito frequente deixa ácido na boca e pode desgastar o esmalte. A orientação é não escovar logo depois de vomitar e, em vez disso, enxaguar a boca com a solução que o dentista indicar (a ADA cita bicarbonato diluído em água), escovando um pouco mais tarde. Manter a escovação com creme dental com flúor e o fio dental ajuda a controlar a gengivite.",
      },
    ],
    quandoProcurarAvaliacao:
      "Marque a consulta no começo do pré-natal. Procure o dentista sem esperar se houver dor de dente, gengiva que sangra com frequência, inchaço, pus ou febre, e avise também a equipe do pré-natal. Inchaço no rosto com febre ou dificuldade para engolir ou respirar pede atendimento de urgência.",
    limitacoes:
      "Texto informativo, sem indicação de medicamento. Gestação de alto risco ou outras doenças podem pedir cuidados adicionais, decididos junto com o obstetra ou a equipe do pré-natal. A informação não substitui a orientação personalizada do dentista e do médico.",
    perguntasRelacionadas: [
      "Gengiva sangrando ao escovar é normal?",
      "Gestante pode fazer radiografia?",
      "Cuidados com a boca do bebê desde o nascimento",
    ],
    referencias: [
      {
        titulo:
          "Diretriz para a prática clínica odontológica na atenção primária à saúde: tratamento em gestantes (versão resumida) — Ministério da Saúde, 2022",
        url: "https://www.gov.br/saude/pt-br/composicao/saps/brasil-sorridente/diretrizes-clinicas-para-a-aps/diretrizes-abordadas/pratica_odontologica_gestantes_versao_resumida.pdf",
        fonte: "Ministério da Saúde",
      },
      {
        titulo: "Pregnancy — American Dental Association",
        url: "https://www.ada.org/resources/ada-library/oral-health-topics/pregnancy",
        fonte: "ADA",
      },
    ],
    tratamentoRelacionado: "limpeza-profilaxia",
  },
  {
    slug: "carie-no-dente-de-leite",
    pergunta: "Dente de leite com cárie precisa tratar?",
    respostaDireta:
      "Em geral, sim. Os dentes de leite guardam espaço para os permanentes, e a cárie neles pode avançar, causar dor e infecção. Se houver suspeita de cárie, o recomendado é levar a criança ao dentista logo: ele define o tratamento conforme a idade, o tamanho da lesão e o tempo que falta para o dente cair.",
    secoes: [
      {
        titulo: "Por que dente de leite importa",
        texto:
          "A criança tem os 20 dentes de leite por volta dos 3 anos, e a troca começa em torno dos 6. Até lá, eles permitem mastigar e falar e guardam o espaço para os dentes permanentes. A cárie pode evoluir rapidamente na primeira infância; por isso o NHS recomenda procurar o dentista assim que houver suspeita, já que o tratamento precoce evita que ela piore.",
      },
      {
        titulo: "Como o dentista decide o que fazer",
        texto:
          "Depende da idade, do tamanho da cárie, de quanto falta para o dente cair e do comportamento da criança. Lesões pequenas às vezes podem ser acompanhadas e controladas com prevenção; outras pedem restauração, tratamento da polpa ou, em casos de infecção ou destruição grande, extração. A decisão é conversada com os responsáveis.",
      },
      {
        titulo: "Como prevenir em casa",
        texto:
          "Escovar pelo menos duas vezes ao dia desde o nascimento do primeiro dente, com a ajuda de um adulto, com escova macia e pequena e creme dental com flúor em pequena quantidade. O Ministério da Saúde cita menos de um grão de arroz desde o primeiro dente; o NHS (serviço de saúde do Reino Unido) indica uma fina camada, do tamanho de um grão de arroz, até os 3 anos, e uma quantidade do tamanho de uma ervilha dos 3 aos 6 anos. O adulto controla a quantidade e incentiva a criança a cuspir o excesso, sem enxaguar com água em seguida. Evitar alimentos e bebidas açucaradas, principalmente entre as refeições e na mamadeira, e levar a criança ao dentista desde os primeiros dentes.",
      },
    ],
    quandoProcurarAvaliacao:
      "Mancha branca ou escura em um dente, buraco visível, dor ao comer ou beber, criança que evita mastigar de um lado, gengiva inchada ou com uma bolinha perto do dente, mau hálito persistente. Inchaço no rosto ou febre junto com dor de dente pedem atendimento imediato.",
    limitacoes:
      "Texto informativo, que não substitui o exame da criança. Nem toda mancha é cárie, e a conduta varia com a idade e a cooperação do paciente. Este texto não traz indicação de medicamento ou de dose para crianças.",
    perguntasRelacionadas: [
      "Com que idade levar a criança ao dentista?",
      "Quando o dente de leite cai sozinho?",
      "Quantas vezes escovar os dentes da criança?",
    ],
    referencias: [
      {
        titulo: "Saúde bucal na primeira infância — Ministério da Saúde",
        url: "https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/s/saude-da-crianca/primeira-infancia/saude-bucal",
        fonte: "Ministério da Saúde",
      },
      {
        titulo: "How to take care of your baby or toddler's teeth — NHS Best Start in Life",
        url: "https://www.nhs.uk/best-start-in-life/how-to-take-care-of-your-baby-or-toddlers-teeth/",
        fonte: "NHS",
      },
    ],
    tratamentoRelacionado: "odontopediatria",
  },
  // Três textos de 04/12/2026 (pedidos no prompt de correções de SEO local):
  // redigidos e conferidos contra as fontes, sem aprovação ainda.
  {
    slug: "quanto-custa-implante-dentario",
    pergunta: "O que muda o orçamento de um implante dentário?",
    respostaDireta:
      "Não existe um valor único para o implante dentário, porque cada boca pede um plano diferente. O orçamento depende de fatores como exames, estado do osso e da gengiva, número de dentes, tipo de prótese e etapas extras. Por isso ele só é feito depois da avaliação.",
    secoes: [
      {
        titulo: "Por que não há um valor único",
        texto:
          "Implante não é um produto de prateleira. É um plano de tratamento com cirurgia, uma peça que fica no osso e uma prótese por cima. Cada pessoa chega com uma situação: um dente a repor ou vários, osso firme ou com pouca altura, gengiva saudável ou inflamada. Dar um valor sem examinar a boca seria apenas um palpite. Por isso este texto não traz valores: a odontologia tem regras éticas sobre como divulgar preços ao público, e o orçamento correto só sai depois do exame.",
      },
      {
        titulo: "O que costuma mudar o orçamento",
        texto:
          "Em geral, entram na conta: os exames de imagem e a avaliação inicial; a quantidade de dentes a repor; a necessidade de preparar o local antes, como tratar a gengiva ou reconstruir parte do osso; o tipo de prótese que será colocada sobre o implante (uma coroa, uma ponte ou uma prótese maior); os materiais usados; e os retornos de acompanhamento. Nem todo caso precisa de todas essas etapas. Quem diz quais fazem sentido é o dentista, depois de examinar.",
      },
      {
        titulo: "Como comparar orçamentos com cuidado",
        texto:
          "Peça o plano por escrito e confira se ele descreve o que está incluído: exames, cirurgia, prótese e retornos. Pergunte quais etapas podem ser necessárias além das previstas e o que acontece se o plano mudar no meio do caminho. Dois orçamentos só são comparáveis se falam da mesma coisa. Desconfie de valor dado por mensagem sem nenhum exame e de pressa para fechar.",
      },
      {
        titulo: "Existem outros caminhos",
        texto:
          "O implante é uma das formas de repor dente. Há também a prótese fixa (ponte) e a prótese removível. Cada opção tem vantagens, limites e cuidados diferentes, e a boa conversa de avaliação deve apresentar as alternativas, não só uma. A escolha considera saúde geral, hábitos como o cigarro, o osso disponível e o que a pessoa espera.",
      },
    ],
    quandoProcurarAvaliacao:
      "Procure o dentista se faltam um ou mais dentes, se a prótese que você usa machuca ou se solta, ou se há dor, pus ou inchaço perto de um dente comprometido. Dor forte, inchaço no rosto ou febre pedem atendimento sem demora.",
    limitacoes:
      "Este texto explica o que influencia o orçamento e não informa valores nem indica tratamento. Se o implante é possível e quais etapas ele exigirá só se define com exame clínico e de imagem. Doenças como diabetes sem controle e o uso de tabaco podem interferir na cicatrização.",
    perguntasRelacionadas: [
      "Quem pode colocar implante dentário?",
      "Implante, ponte ou prótese removível: qual a diferença?",
      "Quanto tempo leva um tratamento com implante?",
    ],
    referencias: [
      {
        titulo: "Implants (Implantes) - MouthHealthy, American Dental Association",
        url: "https://www.mouthhealthy.org/all-topics-a-z/implants",
        fonte: "ADA",
      },
      {
        titulo: "Dentures (Próteses dentárias) - NHS",
        url: "https://www.nhs.uk/conditions/dentures/",
        fonte: "NHS",
      },
      {
        titulo: "Conselho Federal de Odontologia (CFO)",
        url: "https://website.cfo.org.br/",
        fonte: "CFO",
      },
    ],
    tratamentoRelacionado: "implantes-dentarios",
  },
  {
    slug: "como-saber-se-um-dentista-e-bom",
    pergunta: "Como saber se um dentista é bom?",
    respostaDireta:
      "Não há teste único, mas dá para checar sinais objetivos: inscrição ativa no conselho regional (CRO), responsável técnico identificado, explicação clara do diagnóstico e das alternativas, cuidados de biossegurança visíveis e avaliações públicas lidas com senso crítico.",
    secoes: [
      {
        titulo: "Confira o registro no CRO",
        texto:
          "Todo dentista precisa estar inscrito no Conselho Regional de Odontologia do estado onde atende. A clínica, como empresa, também tem inscrição. O Conselho Federal de Odontologia mantém uma consulta pública de profissionais e entidades. Digite o nome ou o número e veja se a inscrição está ativa. A norma de publicidade da odontologia pede que o nome e o número do CRO apareçam em anúncios e materiais, então a ausência desse dado é um sinal de alerta. Procure também quem é o responsável técnico da clínica.",
      },
      {
        titulo: "Veja como o dentista conversa com você",
        texto:
          "Um bom atendimento começa por ouvir sua queixa e examinar antes de propor qualquer coisa. Depois, o dentista deve explicar o que encontrou, mostrar as opções (inclusive esperar ou tratar de forma mais simples, quando couber), falar dos riscos e dos cuidados em casa, e responder suas dúvidas sem pressa. Desconfie de quem promete resultado, impõe urgência para fechar ou não explica o motivo de cada etapa.",
      },
      {
        titulo: "Observe a biossegurança",
        texto:
          "Dá para notar sem ser da área: o profissional usa luvas, máscara e óculos, troca as luvas entre pacientes, os instrumentos saem de embalagens fechadas e a bancada é limpa entre um atendimento e outro. Você pode perguntar como os instrumentos são esterilizados. Clínicas sérias respondem com naturalidade.",
      },
      {
        titulo: "Leia as avaliações com senso crítico",
        texto:
          "Notas e comentários públicos ajudam, mas têm limite. Olhe o conjunto, não só a média: veja se há muitos relatos, se as opiniões são recentes e se citam situações concretas, como pontualidade, explicação e acompanhamento. Uma avaliação elogiosa não prova qualidade técnica, e uma crítica isolada não prova o contrário. Use esse dado junto com os outros, nunca sozinho.",
      },
    ],
    quandoProcurarAvaliacao:
      "Se você está com dor, inchaço, sangramento ou dente quebrado, procure um profissional inscrito sem esperar a pesquisa ficar completa. Se algo no atendimento parecer errado ou sem explicação, peça uma segunda opinião.",
    limitacoes:
      "Estes critérios mostram regularidade e boas práticas, mas não medem a qualidade técnica de um tratamento específico, que só aparece com o tempo. Eles servem para você escolher com mais informação, não para dar nota a nenhum profissional.",
    perguntasRelacionadas: [
      "Como consultar se o dentista está registrado no CRO?",
      "Vale pedir uma segunda opinião odontológica?",
      "O que perguntar na primeira consulta?",
    ],
    referencias: [
      {
        titulo: "Consulta de inscritos - Conselho Federal de Odontologia",
        url: "https://website.cfo.org.br/consulta-inscritos/",
        fonte: "CFO",
      },
      {
        titulo: "Busca por Profissionais - Conselho Federal de Odontologia",
        url: "https://website.cfo.org.br/busca-profissionais",
        fonte: "CFO",
      },
      {
        titulo: "How to find an NHS dentist (Como encontrar um dentista) - NHS",
        url: "https://www.nhs.uk/nhs-services/dentists/how-to-find-an-nhs-dentist/",
        fonte: "NHS",
      },
    ],
    tratamentoRelacionado: "limpeza-profilaxia",
  },
  {
    slug: "clareamento-caseiro-ou-no-consultorio",
    pergunta: "Clareamento caseiro ou no consultório: qual a diferença?",
    respostaDireta:
      "No clareamento caseiro supervisionado, o dentista prepara moldeiras e orienta o uso do gel em casa por um período combinado. No de consultório, o gel é aplicado na clínica, com proteção da gengiva. Os dois exigem avaliação antes, e a sensibilidade pode aparecer em ambos.",
    secoes: [
      {
        titulo: "Clareamento caseiro supervisionado",
        texto:
          "O dentista examina os dentes e a gengiva e, se houver indicação, faz moldeiras sob medida. Você recebe o gel, aprende o tempo de uso e como proteger a gengiva, e usa em casa durante um período combinado. Há retornos para acompanhar. Supervisionado quer dizer que o gel e a moldeira foram indicados para o seu caso e que alguém acompanha como a boca reage.",
      },
      {
        titulo: "Clareamento no consultório",
        texto:
          "Na clínica, o dentista isola e protege a gengiva e aplica o gel em concentração própria para uso profissional. Pode ser feito em uma ou mais sessões, conforme a indicação. A vantagem é o controle de quem aplica. O limite é o mesmo do caseiro: o efeito varia de pessoa para pessoa, e o tom que cada um alcança não pode ser prometido.",
      },
      {
        titulo: "Sensibilidade e outros efeitos",
        texto:
          "Os efeitos mais relatados nos dois tipos são sensibilidade ao frio ou ao doce e irritação na gengiva, em geral temporárias. Se incomodar, avise o dentista, que pode ajustar o tempo de uso ou orientar produtos para a sensibilidade. Clareamento age só em dentes naturais: restaurações, coroas e facetas não mudam de cor, e isso precisa entrar no planejamento.",
      },
      {
        titulo: "Produtos de farmácia e sem orientação",
        texto:
          "Kits comprados sem orientação e tratamentos feitos fora de um consultório odontológico não passam por avaliação da boca. Podem machucar a gengiva ou piorar a sensibilidade, e podem esconder problemas como cárie, que precisam de tratamento antes de clarear. Receitas caseiras da internet também não têm comprovação de segurança. Os serviços de saúde do Reino Unido e a Associação Dentária Americana apontam a avaliação e o acompanhamento por dentista como o caminho mais seguro.",
      },
    ],
    quandoProcurarAvaliacao:
      "Procure o dentista antes de clarear, para saber se os dentes e a gengiva estão aptos. Procure também se tiver dor forte, sensibilidade que não passa, gengiva branca, ferida ou inchada depois de qualquer produto clareador.",
    limitacoes:
      "Este texto compara os formatos de modo geral e não diz qual serve para você nem quantos tons os dentes vão clarear. Gestantes, lactantes, menores de idade e pessoas com cáries ou problemas na gengiva precisam de orientação específica antes de qualquer clareamento.",
    perguntasRelacionadas: [
      "Clareamento dental estraga o dente?",
      "Quem não deve fazer clareamento?",
      "O que fazer para diminuir a sensibilidade depois do clareamento?",
    ],
    referencias: [
      {
        titulo: "Teeth whitening (Clareamento dental) - NHS",
        url: "https://www.nhs.uk/conditions/teeth-whitening/",
        fonte: "NHS",
      },
      {
        titulo: "Whitening (Clareamento) - American Dental Association",
        url: "https://www.ada.org/resources/ada-library/oral-health-topics/whitening",
        fonte: "ADA",
      },
    ],
    tratamentoRelacionado: "clareamento-dental",
  },
];
