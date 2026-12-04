/**
 * TEXTOS CLÍNICOS JÁ APROVADOS ao menos uma vez (publicados ou fora do ar
 * por terem mudado depois da aprovação).
 *
 * Este arquivo vai para o JavaScript do site (artigos.ts o importa). Por isso
 * texto NOVO, ainda sem aprovação, fica em em-revisao.ts, que o site não
 * carrega, e só é movido para cá junto com a linha de aprovação.
 *
 * ESTAR AQUI NÃO PUBLICA NADA. Só vai ao ar o texto cuja VERSÃO (versao.ts)
 * tem uma aprovação registrada em aprovacoes.ts — é `ARTIGOS` (artigos.ts)
 * que cruza os dois.
 *
 * Mudar qualquer frase de um texto já publicado muda a versão: o artigo sai do
 * ar até nova aprovação, e o teste de artigos avisa antes do deploy.
 * Sem preço, sem promessa de resultado (Res. CFO 196/2019).
 *
 * Sem imports com "@/" para o script de exportação ler direto pelo Node.
 */
import type { Artigo } from "./artigos";

export type Rascunho = Omit<
  Artigo,
  "autor" | "revisor" | "revisorExterno" | "publicadoEm" | "revisadoEm"
>;

export const RASCUNHOS: readonly Rascunho[] = [
  {
    slug: "tratamento-de-canal",
    pergunta: "Quando é preciso fazer tratamento de canal?",
    respostaDireta:
      "O tratamento de canal (endodontia) é indicado quando a polpa — o tecido com nervos e vasos dentro do dente — está inflamada de forma irreversível ou infectada, em geral por cárie profunda, trinca ou trauma. Ele remove esse tecido, limpa e veda o interior do dente para tentar mantê-lo na boca.",
    secoes: [
      {
        titulo: "Sinais que costumam levar à avaliação",
        texto:
          "Dor espontânea ou que acorda a pessoa à noite, dor que continua depois de tomar algo gelado ou quente, dor ao mastigar, inchaço na gengiva ou no rosto e escurecimento do dente. Nenhum desses sinais, sozinho, confirma que o canal é necessário: às vezes a polpa ainda se recupera com uma restauração, e às vezes um dente que não dói já precisa de tratamento. Quem decide é o exame clínico com radiografia.",
      },
      {
        titulo: "Como é o tratamento",
        texto:
          "Com anestesia local, o dentista abre um acesso pela coroa do dente, remove a polpa, limpa e modela os canais e os preenche com um material próprio. Pode ser feito em uma ou mais sessões, dependendo do caso. Depois, o dente precisa de uma restauração final — muitas vezes uma coroa — porque o dente tratado tende a ficar mais frágil.",
      },
      {
        titulo: "E se não tratar?",
        texto:
          "Uma polpa infectada não se cura sozinha. A infecção pode avançar para o osso ao redor da raiz e formar abscesso. A alternativa ao canal costuma ser a extração, que depois exige pensar em como repor o dente.",
      },
    ],
    quandoProcurarAvaliacao:
      "Procure atendimento logo se houver dor forte e persistente, inchaço no rosto ou na gengiva, febre associada a dor de dente ou dificuldade para abrir a boca ou engolir — nesses casos, não espere.",
    limitacoes:
      "Este texto é informativo e não substitui o exame. Nem toda dor de dente é caso de canal, e nem todo dente pode ser mantido: trincas que chegam à raiz ou perda grande de estrutura podem tornar o tratamento inviável.",
    perguntasRelacionadas: [
      "Tratamento de canal dói?",
      "Canal ou extração: qual escolher?",
      "Dente com canal precisa de coroa?",
    ],
    referencias: [
      {
        titulo: "Protocolo de Endodontia — Secretaria de Estado de Saúde do Distrito Federal",
        url: "https://www.saude.df.gov.br/documents/37101/87400/Protocolo+de+Endodontia.pdf/8c925928-70eb-5b5e-a082-2a6328c6c7b2?t=1659977318621",
        fonte: "SES-DF",
      },
      {
        titulo: "Cadernos de Atenção Básica nº 17 — Saúde Bucal",
        url: "https://bvsms.saude.gov.br/bvs/publicacoes/abcad17.pdf",
        fonte: "Ministério da Saúde",
      },
    ],
    tratamentoRelacionado: "restauracoes",
  },
  {
    slug: "gengiva-sangrando",
    pergunta: "Gengiva sangrando ao escovar é normal?",
    respostaDireta:
      "Não. Gengiva saudável não sangra com escovação ou fio dental. Sangramento frequente costuma ser sinal de gengivite — inflamação causada pelo acúmulo de placa bacteriana — que tem tratamento e, no início, é reversível.",
    secoes: [
      {
        titulo: "Gengivite e periodontite",
        texto:
          "A gengivite atinge só a gengiva e regride com remoção da placa e do tártaro e com higiene adequada. Sem tratamento, pode evoluir para periodontite, em que a inflamação passa a destruir o osso e os tecidos que sustentam os dentes. A periodontite também tem tratamento, mas a perda de suporte que já aconteceu nem sempre volta.",
      },
      {
        titulo: "O que costuma acompanhar",
        texto:
          "Gengiva vermelha ou inchada, mau hálito persistente, gengiva que parece ter 'descido', dentes com sensação de mobilidade ou espaços novos entre eles. Tabagismo e diabetes aumentam o risco e podem mascarar o sangramento — por isso não sangrar não significa, sozinho, gengiva saudável.",
      },
      {
        titulo: "Como é o tratamento",
        texto:
          "Começa por uma avaliação periodontal (medição das bolsas ao redor dos dentes e, se preciso, radiografias), seguida de limpeza profissional — profilaxia ou raspagem, conforme o caso — e orientação de higiene. Casos avançados podem exigir etapas adicionais e acompanhamento periódico.",
      },
    ],
    quandoProcurarAvaliacao:
      "Se o sangramento se repete por mais de uma ou duas semanas mesmo escovando bem, ou se vier com dor, pus, mobilidade dos dentes ou gengiva retraída.",
    limitacoes:
      "Sangramento gengival também pode ter outras causas (alguns medicamentos, alterações hormonais, doenças do sangue). Só o exame diferencia. Este texto não substitui a avaliação.",
    perguntasRelacionadas: [
      "Limpeza dental remove tártaro?",
      "Retração gengival tem tratamento?",
      "De quanto em quanto tempo fazer limpeza?",
    ],
    referencias: [
      {
        titulo: "Protocolo de Periodontia — Secretaria de Estado de Saúde do Distrito Federal",
        url: "https://www.saude.df.gov.br/documents/37101/87400/Protocolo+de+Periodontia.pdf/0f27bbd7-df2b-a1f2-9e0a-baf2275dc886?t=1659977874029",
        fonte: "SES-DF",
      },
      {
        titulo: "Cadernos de Atenção Básica nº 17 — Saúde Bucal",
        url: "https://bvsms.saude.gov.br/bvs/publicacoes/abcad17.pdf",
        fonte: "Ministério da Saúde",
      },
    ],
    tratamentoRelacionado: "limpeza-profilaxia",
  },
  {
    slug: "siso-precisa-extrair",
    pergunta: "Todo siso precisa ser extraído?",
    respostaDireta:
      "Não. O siso (terceiro molar) que nasceu bem posicionado, consegue ser higienizado e não causa problema pode ser mantido. A extração é indicada quando há dor, infecção recorrente da gengiva ao redor, cárie que não dá para tratar, dano ao dente vizinho, cisto ou outra alteração vista no exame.",
    secoes: [
      {
        titulo: "Por que a decisão é individual",
        texto:
          "A literatura discute há décadas a extração 'preventiva' de sisos sem sintomas, e não há consenso de que ela traga benefício para todos. Por isso a decisão considera posição do dente, espaço disponível, idade, risco cirúrgico e o que aparece na radiografia panorâmica — e não uma regra única.",
      },
      {
        titulo: "Como é a extração",
        texto:
          "É uma cirurgia feita com anestesia local, de duração variável conforme a posição do dente. Dentes inclusos (dentro do osso) costumam exigir mais etapas. Inchaço e desconforto nos primeiros dias são esperados; o dentista orienta repouso, alimentação e higiene.",
      },
      {
        titulo: "Cuidados depois",
        texto:
          "Seguir a orientação escrita do dentista, evitar cuspir com força, fumar e usar canudo nos primeiros dias, e voltar se houver dor que piora depois do terceiro dia, febre ou sangramento que não para. O uso de antibiótico não é rotina para todos os casos — é decisão do profissional.",
      },
    ],
    quandoProcurarAvaliacao:
      "Dor no fundo da boca, gengiva inchada atrás do último dente, dificuldade para abrir a boca ou mau gosto persistente na região.",
    limitacoes:
      "Texto informativo. A indicação de extrair ou manter depende do exame clínico e de imagem, e os riscos da cirurgia variam de pessoa para pessoa.",
    perguntasRelacionadas: [
      "Siso nascendo dói: precisa tirar?",
      "Cuidados depois de extrair o siso",
      "Como é feita a extração do siso?",
    ],
    referencias: [
      {
        titulo:
          "Third molars: to extract or not to extract? — Dental Press Journal of Orthodontics (2015)",
        url: "https://www.scielo.br/j/dpjo/a/xVZzR8LpjqwdXnWhtr435GQ/?lang=pt",
        fonte: "SciELO",
      },
      {
        titulo: "Antibióticos para prevenir infecção após extração dentária — Cochrane",
        url: "https://www.cochrane.org/evidence/CD003811_are-antibiotics-effective-way-prevent-infection-following-tooth-removal",
        fonte: "Cochrane",
      },
    ],
  },
  {
    slug: "dentadura-ou-protocolo",
    pergunta: "Qual a diferença entre dentadura e prótese protocolo?",
    respostaDireta:
      "A dentadura (prótese total convencional) fica apoiada sobre a gengiva e é removível. A prótese protocolo é uma prótese total fixada sobre implantes, que só o dentista remove. Existe ainda a overdenture: removível, mas presa a implantes por encaixes. Cada opção tem indicações, etapas e custos diferentes.",
    secoes: [
      {
        titulo: "Dentadura convencional",
        texto:
          "Não exige cirurgia e é a opção mais rápida. Como se apoia só na gengiva e no osso, pode ter menos estabilidade — principalmente a inferior — e precisa de ajustes ao longo do tempo, porque o osso da região sem dentes tende a reabsorver.",
      },
      {
        titulo: "Overdenture e protocolo",
        texto:
          "As duas usam implantes. A overdenture se encaixa em poucos implantes e é retirada para limpeza; o protocolo é parafusado sobre implantes e não sai. Ambas costumam melhorar a estabilidade para mastigar e falar em relação à dentadura convencional, mas dependem de osso suficiente e de saúde geral compatível com cirurgia — o que só a avaliação define.",
      },
      {
        titulo: "Como se chega à escolha",
        texto:
          "Exame clínico, radiografias ou tomografia para medir o osso, conversa sobre expectativas, higiene e orçamento. Em alguns casos é preciso enxerto antes dos implantes. Higiene diária e consultas de manutenção são parte de qualquer das opções.",
      },
    ],
    quandoProcurarAvaliacao:
      "Quando a dentadura atual machuca, solta ao falar ou comer, ou quando há perda de vários dentes e a pessoa quer conhecer as alternativas.",
    limitacoes:
      "Texto informativo, sem valores: custo e prazo dependem do plano de cada paciente. Nem todo paciente é candidato a implantes.",
    perguntasRelacionadas: [
      "Implante ou prótese: qual a diferença?",
      "Idoso pode fazer implante?",
      "Como higienizar prótese protocolo?",
    ],
    referencias: [
      {
        titulo:
          "Comparação entre overdenture e prótese total fixa sobre implante: revisão de literatura — Archives of Health Investigation",
        url: "https://www.archhealthinvestigation.com.br/ArcHI/article/view/4659",
        fonte: "Archives of Health Investigation",
      },
      {
        titulo: "Cadernos de Atenção Básica nº 17 — Saúde Bucal",
        url: "https://bvsms.saude.gov.br/bvs/publicacoes/abcad17.pdf",
        fonte: "Ministério da Saúde",
      },
    ],
    tratamentoRelacionado: "proteses-dentarias",
  },
  {
    slug: "dor-na-mandibula-dtm",
    pergunta: "Dor na mandíbula pode ser DTM?",
    respostaDireta:
      "Pode. DTM (disfunção temporomandibular) é o nome de um grupo de alterações da articulação da mandíbula e dos músculos da mastigação. Dor perto do ouvido, estalos, cansaço ao mastigar e dificuldade de abrir a boca são sinais comuns — mas dor nessa região também tem outras causas, por isso o diagnóstico é clínico.",
    secoes: [
      {
        titulo: "O que costuma estar envolvido",
        texto:
          "Apertar ou ranger os dentes (bruxismo), tensão muscular, alterações na própria articulação, postura e estresse aparecem com frequência. Em muitos casos há mais de um fator ao mesmo tempo.",
      },
      {
        titulo: "Como costuma ser tratada",
        texto:
          "As diretrizes priorizam abordagens conservadoras e reversíveis: orientação e autocuidado, controle de hábitos, placa oclusal quando indicada, fisioterapia e, se necessário, medicamentos prescritos. Procedimentos irreversíveis (como desgastar dentes ou cirurgia) ficam reservados a casos específicos.",
      },
      {
        titulo: "Dentista e fisioterapeuta",
        texto:
          "O cuidado costuma ser compartilhado: o dentista avalia dentes, oclusão e articulação; o fisioterapeuta trabalha músculos, mobilidade e postura.",
      },
    ],
    quandoProcurarAvaliacao:
      "Dor que dura mais de alguns dias, travamento da mandíbula (aberta ou fechada), dor de cabeça frequente ao acordar ou desgaste visível nos dentes.",
    limitacoes:
      "Texto informativo. Dor facial pode ter origem dentária, nos seios da face, neurológica ou outra — só a avaliação diferencia.",
    perguntasRelacionadas: [
      "Ranger os dentes à noite faz mal?",
      "Fisioterapia ajuda na DTM?",
      "Bruxismo acontece só dormindo?",
    ],
    referencias: [
      {
        titulo: "Diretrizes Estaduais da Linha de Cuidado da Disfunção Temporomandibular — SES-MG",
        url: "https://www.saude.mg.gov.br/wp-content/uploads/2019/11/Diretrizes-Estaduais-Linha-de-Cuidado-Disfuncao-Temporomandibular-na-Rede-de-Atencao-a-Saude-Bucal_SUS-MG-532.pdf",
        fonte: "SES-MG",
      },
      {
        titulo:
          "Manejo das disfunções temporomandibulares. Parte I: tratamento conservador — RFO UPF (2023)",
        url: "https://pesquisa.bvsalud.org/portal/resource/pt/biblio-1516306",
        fonte: "BVS/LILACS",
      },
    ],
  },
  // Texto novo NÃO entra aqui: vai para em-revisao.ts até ser aprovado.
];
