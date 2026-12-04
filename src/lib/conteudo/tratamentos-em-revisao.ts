/**
 * TEXTOS CLÍNICOS EM REVISÃO FORA DOS ARTIGOS (04/12/2026): resposta direta,
 * "quanto custa" (sem preço) e perguntas de cada tratamento, perguntas do tipo
 * "as pessoas também perguntam" para a FAQ, e o texto clínico da página de
 * urgência (o que é urgência, o que fazer até a consulta, sinais de alarme).
 *
 * Nada do site importa este arquivo: o texto não vai ao JavaScript público nem
 * ao ar antes de a responsável técnica aprovar. A página /urgencia-odontologica
 * publica hoje só o fato operacional (URGENCIA, contatos, endereço).
 *
 * Cada lote passou por um verificador (CFO, fatos de jp.ts, fontes com HTTP
 * 200). `preencher` lista o que depende de resposta da clínica.
 *
 * Para publicar: a RT aprova por escrito; o texto aprovado entra no lugar
 * próprio (jp.ts, tratamento/resumos.ts ou a rota) com o registro da
 * aprovação. `node scripts/exportar-rascunhos.mjs` leva este arquivo ao
 * documento de revisão.
 *
 * Sem imports com "@/" para o script de exportação ler direto pelo Node.
 */
export type ReferenciaEmRevisao = { titulo: string; url: string; fonte: string };

export type TratamentoEmRevisao = {
  /** Slug de TRATAMENTOS em jp.ts. */
  slug: string;
  respostaDireta: string;
  /** Do que depende o orçamento. Sem valor. */
  quantoCusta: string;
  perguntas: { q: string; a: string }[];
  referencias: ReferenciaEmRevisao[];
  preencher: string[];
};

export type UrgenciaEmRevisao = {
  titulo: string;
  respostaDireta: string;
  secoes: { titulo: string; texto: string }[];
  sinaisDeAlarme: string;
  referencias: ReferenciaEmRevisao[];
  preencher: string[];
};

export const TRATAMENTOS_EM_REVISAO: readonly TratamentoEmRevisao[] = [
  {
    slug: "limpeza-profilaxia",
    respostaDireta:
      "A limpeza profissional remove placa e tártaro, depósitos que a escovação em casa nem sempre alcança. Costuma ser indicada para quem quer manter a prevenção em dia ou tem acúmulo desses depósitos. Em geral, a consulta começa com o exame de dentes e gengiva, segue com a limpeza e termina com orientações de higiene.",
    quantoCusta:
      "O valor da limpeza depende do que a avaliação mostrar: a quantidade de placa e tártaro, o estado da gengiva, a presença de sensibilidade e a necessidade de mais de uma etapa ou de cuidados extras com a gengiva. Por isso o orçamento é feito depois da avaliação clínica na JP, e não por mensagem ou telefone. Assim, a informação que você recebe parte do seu caso e não de uma média.",
    perguntas: [
      {
        q: "A limpeza desgasta o dente?",
        a: "Não, esse não é o objetivo da limpeza. Ela remove placa e tártaro que ficam sobre os dentes e perto da gengiva. Se você sentir sensibilidade durante o atendimento, avise a equipe. A conduta é adaptada ao que for visto na avaliação dos seus dentes e da sua gengiva.",
      },
      {
        q: "Minha gengiva sangra ao escovar. Posso fazer a limpeza?",
        a: "O sangramento ao escovar pode ser sinal de inflamação na gengiva, muitas vezes ligada ao acúmulo de placa. A avaliação mostra se basta uma limpeza ou se é preciso outro cuidado. Continue escovando e usando fio dental e procure a clínica para avaliar o seu caso.",
      },
      {
        q: "Escovar bem em casa substitui a limpeza profissional?",
        a: "Não substitui. Escovação e fio dental removem a placa no dia a dia. Já o tártaro, que é a placa endurecida, só sai com limpeza feita por profissional. Por isso os dois cuidados se somam: o de casa mantém a rotina e o da clínica revisa o que a escova não alcança.",
      },
      {
        q: "Preciso me preparar para a consulta de limpeza?",
        a: "Em geral, basta escovar os dentes antes e contar à equipe sobre doenças, remédios em uso e incômodos, como sensibilidade ou sangramento na gengiva. Essas informações ajudam a avaliar dentes e gengiva com segurança e a adaptar a limpeza ao seu caso.",
      },
    ],
    referencias: [
      {
        titulo: "Gum disease (doença gengival): causas, diagnóstico e tratamento",
        url: "https://www.nidcr.nih.gov/health-info/gum-disease",
        fonte: "NIDCR / National Institutes of Health (EUA)",
      },
      {
        titulo: "Gum disease: treatment",
        url: "https://www.nhs.uk/conditions/gum-disease/treatment/",
        fonte: "NHS (Reino Unido)",
      },
      {
        titulo: "Take care of your teeth and gums",
        url: "https://www.nhs.uk/live-well/healthy-body/take-care-of-your-teeth-and-gums/",
        fonte: "NHS (Reino Unido)",
      },
    ],
    preencher: [],
  },
  {
    slug: "restauracoes",
    respostaDireta:
      "A restauração recompõe a parte do dente perdida por cárie ou fratura. Costuma ser indicada quando há perda de estrutura que precisa ser reconstruída para devolver forma e função. Em geral, o dentista remove o tecido comprometido, reconstrói o dente com um material adequado e confere a mordida ao final.",
    quantoCusta:
      "O valor de uma restauração muda conforme o tamanho da perda no dente, quantos dentes precisam de tratamento, a profundidade da cárie, a face do dente envolvida e o material indicado para o caso. Às vezes é preciso outro cuidado antes, como tratar a gengiva ou ajustar a mordida. Por isso o orçamento é feito depois da avaliação clínica na JP, quando a equipe consegue ver o que cada dente realmente precisa.",
    perguntas: [
      {
        q: "Qual é a diferença entre restauração e coroa?",
        a: "Restauração recompõe uma parte do dente que se perdeu, geralmente por cárie ou fratura. A coroa cobre o dente inteiro e costuma ser considerada quando a perda de estrutura é maior. Só o exame mostra qual é a indicação em cada caso, e o dentista explica a escolha.",
      },
      {
        q: "A restauração pode ficar da cor do dente?",
        a: "Existem materiais restauradores da cor do dente e outros de cor diferente. A escolha depende do dente tratado, do tamanho da perda e da indicação do dentista. Na avaliação, a equipe explica as opções possíveis para o seu caso, com as vantagens e os limites de cada uma.",
      },
      {
        q: "O dente restaurado pode ter cárie de novo?",
        a: "O dente restaurado continua sujeito à cárie, inclusive nas bordas da restauração. Escovar com creme dental com flúor, limpar entre os dentes todos os dias e manter as consultas de revisão ajuda a acompanhar a restauração e a perceber problemas cedo.",
      },
      {
        q: "É normal sentir sensibilidade depois da restauração?",
        a: "Pode haver sensibilidade ao frio, ao calor ou ao mastigar depois do atendimento. Se ela continuar, ou se a mordida parecer alta, avise a clínica para revisar a restauração. Só a avaliação mostra a causa e define se é preciso algum ajuste.",
      },
    ],
    referencias: [
      {
        titulo: "Tooth decay (cárie): tratamento e prevenção",
        url: "https://www.nidcr.nih.gov/health-info/tooth-decay",
        fonte: "NIDCR / National Institutes of Health (EUA)",
      },
      {
        titulo: "Cavities (cáries)",
        url: "https://www.mouthhealthy.org/all-topics-a-z/cavities",
        fonte: "MouthHealthy / American Dental Association",
      },
      {
        titulo: "Tooth decay",
        url: "https://www.nhs.uk/conditions/tooth-decay/",
        fonte: "NHS (Reino Unido)",
      },
    ],
    preencher: [],
  },
  {
    slug: "proteses-dentarias",
    respostaDireta:
      "Prótese dentária é a peça que substitui um ou mais dentes ausentes. Pode ser fixa, presa a dentes ou implantes, ou removível, que o paciente retira para higienizar. Em geral, o processo reúne avaliação, escolha da solução, provas de adaptação e entrega com orientações de uso e higiene.",
    quantoCusta:
      "O valor de uma prótese depende do tipo escolhido (fixa ou removível), de quantos dentes precisam ser repostos, do material indicado e da necessidade de preparar os dentes de apoio ou tratar antes a gengiva e os dentes que ficam. O número de provas também pesa. Por isso o orçamento é feito depois da avaliação clínica na JP, quando a equipe apresenta as possibilidades adequadas ao seu caso.",
    perguntas: [
      {
        q: "Qual é a diferença entre prótese fixa e removível?",
        a: "A prótese fixa fica presa a dentes ou a implantes e não é retirada pelo paciente. A removível é colocada e tirada da boca, por exemplo para a limpeza. A escolha depende de quantos dentes faltam, da saúde dos dentes e da gengiva e das prioridades de cada pessoa.",
      },
      {
        q: "Como limpar a prótese?",
        a: "A prótese removível costuma ser limpa fora da boca, com escova macia e o produto indicado pelo dentista. Gengiva, língua e dentes que restam também precisam de escovação. A fixa pede higiene entre os dentes e sob a peça, com fio ou escova indicados pela equipe.",
      },
      {
        q: "É normal a prótese incomodar no começo?",
        a: "É comum haver um período de adaptação, com sensação de peça estranha e mudança ao falar e mastigar. Se algum ponto machucar, avise a clínica para que seja ajustado. Não lixe nem tente corrigir a prótese por conta própria, pois isso pode piorar o encaixe.",
      },
      {
        q: "Minha prótese antiga está frouxa. Dá para revisar?",
        a: "Com o tempo a boca muda, e uma prótese antiga pode ficar frouxa, machucar ou dificultar a mastigação. Esses sinais merecem avaliação. Conforme o caso, a equipe pode indicar ajuste, reparo ou uma nova prótese, depois de examinar a prótese e os tecidos da boca.",
      },
    ],
    referencias: [
      {
        titulo: "Dentures (dentaduras): para que servem e alternativas",
        url: "https://www.nhs.uk/conditions/dentures/",
        fonte: "NHS (Reino Unido)",
      },
      {
        titulo: "Dentures",
        url: "https://www.mouthhealthy.org/all-topics-a-z/dentures",
        fonte: "MouthHealthy / American Dental Association",
      },
      {
        titulo: "Bridges (pontes fixas)",
        url: "https://www.mouthhealthy.org/all-topics-a-z/bridges",
        fonte: "MouthHealthy / American Dental Association",
      },
    ],
    preencher: [],
  },
  {
    slug: "implantes-dentarios",
    respostaDireta:
      "O implante dentário é um pino colocado no osso do maxilar para substituir a raiz de um dente ausente e apoiar uma prótese. Costuma ser considerado após avaliação e exames. Em geral, o processo passa por planejamento, colocação, cicatrização do osso e fase protética.",
    quantoCusta:
      "O valor de um tratamento com implante varia com o número de dentes a repor, a condição do osso e da gengiva, os exames necessários, a necessidade de preparo prévio da região e o tipo de prótese que vai sobre o implante. A saúde geral também entra no planejamento. Por isso o orçamento é feito depois da avaliação clínica na JP, com o plano do seu caso já definido, e não por mensagem ou telefone.",
    perguntas: [
      {
        q: "Qual é a diferença entre implante e prótese?",
        a: "O implante é o pino colocado no osso do maxilar, que faz o papel de raiz. A prótese, como a coroa de um dente só, é a parte que substitui o dente visível e fica apoiada nele. São partes diferentes, que se completam no mesmo tratamento de reabilitação.",
      },
      {
        q: "Como o implante fica firme no osso?",
        a: "Depois que o implante é colocado, o osso cresce ao redor dele e o mantém no lugar. Esse processo se chama osseointegração e leva um tempo que varia de pessoa para pessoa. A equipe define, caso a caso, o momento certo de colocar a parte protética.",
      },
      {
        q: "Diabetes ou cigarro impedem o implante?",
        a: "Doenças crônicas, como diabetes, e o uso de tabaco podem atrapalhar a cicatrização. Isso não define sozinho se o implante é possível. Avise a equipe sobre seu histórico de saúde e hábitos, pois a indicação é feita caso a caso, às vezes com apoio do seu médico.",
      },
      {
        q: "O implante precisa de cuidados e retornos depois de pronto?",
        a: "Sim. O implante precisa de higiene cuidadosa, com escovação e limpeza entre os dentes e ao redor da prótese, como a equipe orientar. Os retornos permitem revisar a gengiva, a mordida e a prótese. Cada caso pede cuidados específicos, explicados no acompanhamento.",
      },
    ],
    referencias: [
      {
        titulo: "Implants (implantes dentários)",
        url: "https://www.mouthhealthy.org/all-topics-a-z/implants",
        fonte: "MouthHealthy / American Dental Association",
      },
      {
        titulo: "Dentures: alternativas, incluindo implantes e pontes",
        url: "https://www.nhs.uk/conditions/dentures/",
        fonte: "NHS (Reino Unido)",
      },
      {
        titulo: "Crowns (coroas)",
        url: "https://www.mouthhealthy.org/all-topics-a-z/crowns",
        fonte: "MouthHealthy / American Dental Association",
      },
    ],
    preencher: [],
  },
  {
    slug: "clareamento-dental",
    respostaDireta:
      "O clareamento dental usa um gel clareador para deixar os dentes naturais com um tom mais claro. Costuma ser indicado para quem tem dentes manchados ou escurecidos e saúde bucal em dia. O dentista examina dentes e gengiva, define a técnica e orienta os cuidados durante o processo.",
    quantoCusta:
      "O valor do clareamento depende de fatores clínicos: a condição dos dentes e da gengiva, o tipo de mancha, a técnica indicada para o caso, o tempo de acompanhamento e se há outros cuidados a fazer antes, como tratar uma cárie. Por isso não há como informar um valor sem examinar a boca. O orçamento é feito depois da avaliação clínica na JP, com a explicação do plano.",
    perguntas: [
      {
        q: "O clareamento causa sensibilidade?",
        a: "Pode causar. Fontes de saúde citam sensibilidade a alimentos frios e doces e irritação na gengiva por um período curto. Por isso o dentista avalia dentes e gengiva antes e orienta como proteger a região. Se o incômodo continuar, fale com a equipe. Cada pessoa reage de um jeito.",
      },
      {
        q: "Clareamento funciona em coroa, faceta ou restauração?",
        a: "Não. O clareamento só muda a cor do dente natural. Restaurações, coroas e facetas não clareiam, então podem ficar com tom diferente do resto. Por isso o dentista examina a boca antes e explica se o clareamento faz sentido para o seu caso.",
      },
      {
        q: "Qual a diferença entre clareamento caseiro e de consultório?",
        a: "No caseiro, o dentista prepara moldeiras e orienta o uso em casa por um período. No de consultório, o gel é aplicado pelo dentista na clínica. A JP oferece {{PREENCHER: técnicas de clareamento realizadas na clínica (caseiro, de consultório ou ambos)}}. A escolha depende da avaliação.",
      },
      {
        q: "O clareamento dura para sempre?",
        a: "Não. Fontes de saúde explicam que o efeito não é permanente e que hábitos como café, chá, vinho tinto e cigarro podem escurecer os dentes de novo. O dentista orienta os cuidados de manutenção e diz quando faz sentido reavaliar o caso.",
      },
    ],
    referencias: [
      {
        titulo: "Teeth whitening - NHS",
        url: "https://www.nhs.uk/tests-and-treatments/teeth-whitening/",
        fonte: "NHS (Reino Unido)",
      },
      {
        titulo: "Teeth Whitening - MouthHealthy",
        url: "https://www.mouthhealthy.org/all-topics-a-z/teeth-whitening",
        fonte: "ADA (Associação Dentária Americana)",
      },
    ],
    preencher: [
      "{{PREENCHER: técnicas de clareamento realizadas na clínica (caseiro, de consultório ou ambos)}}",
    ],
  },
  {
    slug: "ortodontia",
    respostaDireta:
      "A ortodontia reposiciona os dentes e ajusta a relação entre as arcadas, com aparelhos fixos ou removíveis. Costuma ser indicada para dentes tortos, apinhados ou espaçados e para alterações de mordida, em crianças e adultos. Começa por avaliação e planejamento, seguidos de consultas periódicas e, no fim, contenção.",
    quantoCusta:
      "O valor da ortodontia varia conforme o diagnóstico, a complexidade do caso, o tipo de aparelho indicado, o tempo de acompanhamento e a necessidade de exames de documentação. Casos diferentes pedem planos diferentes, por isso não dá para informar um valor sem avaliar a boca. O orçamento é feito depois da avaliação clínica na JP, junto com a explicação do plano de tratamento.",
    perguntas: [
      {
        q: "Com que idade a criança deve ser avaliada?",
        a: "Alterações de mordida costumam ficar visíveis entre 6 e 12 anos, e o tratamento muitas vezes começa entre 8 e 14, segundo a ADA. Cada criança tem seu ritmo. A avaliação com o dentista mostra se já é hora de tratar ou só de acompanhar.",
      },
      {
        q: "Preciso usar contenção depois de tirar o aparelho?",
        a: "Em geral, sim. A contenção é um dispositivo que ajuda a manter os dentes na nova posição, porque eles podem voltar a se mover. O dentista explica qual tipo usar e por quanto tempo, de acordo com o seu caso.",
      },
      {
        q: "Aparelho incomoda?",
        a: "Nos primeiros dias, os dentes podem ficar doloridos e a pessoa pode precisar de comida mais macia. Isso costuma diminuir com o tempo. Se a dor durar mais do que o esperado ou o aparelho machucar ou quebrar, procure a clínica para avaliar.",
      },
      {
        q: "Como cuidar dos dentes com aparelho?",
        a: "A higiene pede mais atenção: escovar com pasta com flúor, limpar entre os dentes e em volta do aparelho e manter as consultas. Alimentos duros ou pegajosos podem quebrar o aparelho, e muito açúcar favorece cárie. O dentista dá orientações para o seu caso.",
      },
    ],
    referencias: [
      {
        titulo: "Braces - NHS",
        url: "https://www.nhs.uk/tests-and-treatments/braces/",
        fonte: "NHS (Reino Unido)",
      },
      {
        titulo: "Braces - MouthHealthy",
        url: "https://www.mouthhealthy.org/all-topics-a-z/braces",
        fonte: "ADA (Associação Dentária Americana)",
      },
    ],
    preencher: [],
  },
  {
    slug: "odontopediatria",
    respostaDireta:
      "A odontopediatria cuida da saúde bucal de bebês e crianças, com foco em prevenção, orientação aos responsáveis e adaptação gradual à consulta. Costuma ser indicada desde os primeiros dentes e nas fases de troca. O atendimento respeita o tempo e a idade da criança.",
    quantoCusta:
      "O valor do atendimento infantil depende de fatores clínicos: a idade e a fase de desenvolvimento, a colaboração da criança, o que a avaliação encontrar, como cárie ou hábitos que afetam os dentes, e a quantidade de consultas necessárias. Por isso não há como informar um valor antes de examinar a criança. O orçamento é feito depois da avaliação clínica na JP.",
    perguntas: [
      {
        q: "Dente de leite precisa de cuidado se vai cair?",
        a: "Sim. Os dentes de leite ajudam a mastigar, a falar e a guardar espaço para os dentes permanentes. Cárie neles pode causar dor e afetar os dentes que vêm depois. Por isso a higiene e as consultas de rotina importam desde cedo.",
      },
      {
        q: "Quando começar a escovar os dentes do bebê?",
        a: "Assim que o primeiro dente aparecer, em geral por volta dos 6 meses. Os responsáveis escovam com escova macia e uma quantidade muito pequena de pasta com flúor, do tamanho de um grão de arroz. A equipe mostra como fazer na consulta.",
      },
      {
        q: "Chupeta e chupar o dedo prejudicam os dentes?",
        a: "Podem afetar a posição dos dentes quando o hábito é intenso ou continua por muito tempo. Muitas crianças abandonam por volta de 2 a 4 anos. Se notar mudanças nos dentes ou tiver dúvida, converse com o dentista, que orienta como ajudar a criança.",
      },
      {
        q: "Os responsáveis podem acompanhar a consulta?",
        a: "Muitos responsáveis querem ficar perto da criança, e a conversa com a equipe ajuda a combinar como será em cada fase. Sobre a entrada na sala de atendimento, a regra da clínica é {{PREENCHER: política da JP sobre acompanhante dentro do consultório infantil}}. Pergunte ao agendar para saber como será.",
      },
    ],
    referencias: [
      {
        titulo: "Children's teeth - NHS",
        url: "https://www.nhs.uk/live-well/healthy-teeth-and-gums/taking-care-of-childrens-teeth/",
        fonte: "NHS (Reino Unido)",
      },
      {
        titulo: "Baby Teeth - MouthHealthy",
        url: "https://www.mouthhealthy.org/all-topics-a-z/baby-teeth",
        fonte: "ADA (Associação Dentária Americana)",
      },
      {
        titulo: "Thumbsucking - MouthHealthy",
        url: "https://www.mouthhealthy.org/all-topics-a-z/thumbsucking",
        fonte: "ADA (Associação Dentária Americana)",
      },
    ],
    preencher: ["{{PREENCHER: política da JP sobre acompanhante dentro do consultório infantil}}"],
  },
  {
    slug: "harmonizacao-orofacial",
    respostaDireta:
      "A harmonização orofacial reúne procedimentos que atuam na estética e na função do rosto, como toxina botulínica (botox), preenchimento e skinbooster. Só é indicada após avaliação individual, e a decisão considera anatomia, saúde e expectativas. Todo procedimento tem riscos, que devem ser explicados antes.",
    quantoCusta:
      "O valor depende de fatores clínicos: quais procedimentos foram indicados, a área tratada, a quantidade e o tipo de produto, a necessidade de retornos e o que a avaliação do rosto mostrar. Por isso não há como informar um valor antes da consulta. O orçamento é feito depois da avaliação clínica na JP, com explicação sobre indicação, produtos e riscos.",
    perguntas: [
      {
        q: "Quem pode fazer harmonização orofacial?",
        a: "Deve ser um profissional habilitado, com registro ativo no conselho da categoria. A Resolução CFO 198/2019 reconhece a harmonização orofacial como especialidade odontológica e trata da formação. Pergunte sobre a formação do profissional e confira o registro dele no CROSP antes de decidir.",
      },
      {
        q: "Harmonização orofacial tem riscos?",
        a: "Sim. Todo procedimento estético tem riscos, inclusive os injetáveis, e pode causar complicações se não for bem indicado ou bem feito. O resultado também pode não ser o esperado. Por isso é importante perguntar sobre os produtos usados e o que pode dar errado.",
      },
      {
        q: "O que perguntar antes de fazer um procedimento facial?",
        a: "Pergunte por que está indicado, quais produtos serão usados, quais os riscos e como é o acompanhamento depois. Pesquise o profissional e tenha cuidado com propaganda em redes sociais, pois influenciadores costumam ser pagos para divulgar. Anote as dúvidas e leve para a consulta.",
      },
      {
        q: "Preciso decidir na primeira consulta?",
        a: "Não. A primeira conversa serve para avaliação, esclarecer dúvidas e entender se há indicação. Fontes de saúde recomendam tomar tempo para decidir e pensar com calma antes de fazer qualquer procedimento estético. Não há obrigação de fechar nada no mesmo dia.",
      },
    ],
    referencias: [
      {
        titulo: "Resolução CFO 198/2019 - perguntas e respostas",
        url: "https://website.cfo.org.br/resolucao-cfo-198-2019/",
        fonte: "CFO (Conselho Federal de Odontologia)",
      },
      {
        titulo: "Before you have a cosmetic procedure - NHS",
        url: "https://www.nhs.uk/tests-and-treatments/cosmetic-procedures/advice/before-you-have-a-cosmetic-procedure/",
        fonte: "NHS (Reino Unido)",
      },
    ],
    preencher: [],
  },
];

/** Perguntas comuns de busca, para a FAQ do site depois de aprovadas. */
export const FAQ_EM_REVISAO: readonly { q: string; a: string }[] = [
  {
    q: "Qual o valor de uma consulta no dentista?",
    a: "O valor muda de clínica para clínica e depende do que a pessoa precisa: só avaliação, exames como radiografia, ou já algum procedimento. Por isso o site não informa valores. Na JP Clínica, a avaliação define o plano de tratamento, e o dentista explica o que será feito antes de qualquer decisão.",
  },
  {
    q: "Como saber se um dentista é bom?",
    a: "Comece pelo registro: todo dentista precisa de inscrição ativa no CRO, que você consulta no site do CRO-SP. Veja também quem é o responsável técnico da clínica, se o plano é explicado com clareza antes de começar e o que outros pacientes dizem nas avaliações públicas, como as do Google. Quem explica e tira dúvidas merece atenção.",
  },
  {
    q: "Onde encontro dentista pelo SUS?",
    a: "A porta de entrada é a Unidade Básica de Saúde (UBS) do seu bairro, que costuma ter equipe de saúde bucal. Se for preciso, a UBS encaminha para um Centro de Especialidades Odontológicas (CEO), dentro do programa Brasil Sorridente. A JP Clínica é uma clínica privada e não faz parte da rede pública de saúde.",
  },
  {
    q: "Quanto custa colocar um dente?",
    a: "Depende do caso. Pode ser um implante, uma prótese ou outro tipo de reposição, e há fatores como a quantidade de dentes, a condição do osso e da gengiva, a necessidade de enxerto e os materiais usados. Só o exame mostra o caminho indicado. Na JP Clínica, a avaliação define o plano de tratamento.",
  },
];

export const URGENCIA_EM_REVISAO: UrgenciaEmRevisao = {
  titulo: "Urgência odontológica: o que fazer e quando procurar atendimento",
  respostaDireta:
    "Urgência odontológica é dor forte que não passa, inchaço no rosto, dente quebrado ou que saiu do lugar, sangramento que não para ou restauração que soltou causando dor. A JP Clínica atende urgência odontológica de segunda a sexta, das 9h às 18h. Chame primeiro pelo WhatsApp (11) 97616-5117. Se houver inchaço que dificulta respirar ou engolir, procure um pronto-socorro na hora.",
  secoes: [
    {
      titulo: "O que costuma ser urgência",
      texto:
        "Dor de dente forte, que acorda a pessoa ou não melhora. Inchaço na gengiva, no rosto ou no pescoço. Dente quebrado, trincado ou que saiu do lugar depois de uma batida. Sangramento na boca que continua. Restauração, coroa ou prótese que soltou e machuca. Gosto ruim na boca com pus. Em muitos desses casos a causa é cárie profunda, infecção na raiz ou na gengiva, ou trauma. Só o exame com o dentista mostra o que está acontecendo.",
    },
    {
      titulo: "O que fazer até ser atendido",
      texto:
        "Coma alimentos macios e evite mastigar do lado que dói. Evite comida muito doce, quente ou gelada. Escove os dentes com escova macia, com cuidado. Enxaguar a boca com água morna e sal pode aliviar; crianças não devem fazer isso, porque podem engolir. Não fure nem mexa no inchaço. Não use remédio por conta própria: se precisar de algo para a dor, pergunte a um farmacêutico ou médico, que consideram sua idade e seus outros problemas de saúde. Se um dente saiu inteiro após uma batida, pegue-o pela coroa (a parte branca), sem esfregar a raiz, e procure atendimento o quanto antes. Se a ajuda demorar, guardar o dente em leite costuma ser recomendado até chegar ao dentista.",
    },
    {
      titulo: "Quando a dor ou o inchaço não podem esperar",
      texto:
        "Fique atento a dor que dura mais de 2 dias, que não melhora com analgésico ou que vem com febre, gosto ruim, gengiva vermelha ou dor ao morder. Esses sinais pedem avaliação do dentista sem demora. Inchaço que cresce, que chega perto do olho ou do pescoço, ou que atrapalha respirar, engolir ou falar é mais sério e exige serviço de urgência médica.",
    },
    {
      titulo: "Atendimento na JP",
      texto:
        "A JP Clínica atende urgência odontológica de segunda a sexta, das 9h às 18h. O contato principal é o WhatsApp (11) 97616-5117: descreva o que está sentindo para a recepção orientar o atendimento. O telefone fixo (11) 3975-9902 é o canal secundário. A clínica fica na R. Rio Verde, 1029, Vila Bruna, Freguesia do Ó, São Paulo. A conduta de cada caso é definida pelo dentista, depois do exame.",
    },
    {
      titulo: "Fora do horário",
      texto:
        "Fora do horário de atendimento da clínica, se a dor estiver forte ou houver inchaço, procure uma UPA ou um pronto-socorro. Se houver dificuldade para respirar ou engolir, inchaço que se espalha pelo rosto ou pescoço, desmaio ou trauma grave, ligue para o SAMU, no 192. Depois, procure o dentista para tratar a causa, já que o pronto-socorro costuma aliviar o quadro, mas nem sempre trata o dente.",
    },
  ],
  sinaisDeAlarme:
    "Procure um pronto-socorro ou ligue para o SAMU (192) sem esperar a clínica abrir se houver: inchaço no rosto, na boca ou no pescoço que dificulte respirar, engolir ou falar; inchaço ou dor no olho; dificuldade de abrir a boca; febre alta junto com dor ou inchaço; sangramento que não para; ou batida forte na cabeça ou no rosto, com desmaio, tontura ou vômito.",
  referencias: [
    {
      titulo: "Toothache (dor de dente): quando procurar dentista e quando ir ao pronto-socorro",
      url: "https://www.nhs.uk/conditions/toothache/",
      fonte: "NHS (Reino Unido)",
    },
    {
      titulo: "Dental abscess (abscesso dentário): sintomas e sinais de alerta",
      url: "https://www.nhs.uk/conditions/dental-abscess/",
      fonte: "NHS (Reino Unido)",
    },
    {
      titulo: "Dental emergencies (emergências odontológicas, incluindo dente que saiu)",
      url: "https://www.mouthhealthy.org/dental-care/dental-emergencies/",
      fonte: "ADA, Mouth Healthy",
    },
    {
      titulo: "SAMU 192",
      url: "https://www.gov.br/saude/pt-br/composicao/saes/samu-192",
      fonte: "Ministério da Saúde",
    },
  ],
  preencher: [
    "Confirmar com a clínica se o atendimento de urgência exige agendamento pelo WhatsApp ou aceita paciente sem hora marcada; o texto apenas orienta chamar antes.",
    "Resolvido em 04/12/2026: o site separa o horário de urgência (URGENCIA em jp.ts, segunda a sexta, 09:00 às 18:00) do horário da clínica (08:00 às 18:00).",
    "Confirmar se a clínica atende urgência de convênio e particular, ou só de um deles; o texto não afirma nada.",
    "Se a clínica quiser citar uma UPA ou pronto-socorro da região, o dono precisa informar e confirmar; o texto cita só orientação genérica.",
    "Fontes: dor de dente, abscesso e dente avulsionado estão em inglês (NHS e ADA), sem equivalente em português com as mesmas orientações. A responsável técnica pode indicar fonte do CFO. As 4 URLs responderam 200 e os títulos batem (gov.br só com User-Agent de navegador).",
    "O texto cita enxágue com água e sal e leite para dente avulsionado, apoiados em NHS e ADA; a Dra. Juliana deve revisar essas duas condutas.",
    "Aprovação da Dra. Juliana Pelisser Barbosa (CROSP 75.159) pendente antes de publicar.",
  ],
};
