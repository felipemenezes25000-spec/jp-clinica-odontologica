/** Dor na mandíbula pode ser DTM? */
import type { Rascunho } from "../rascunhos";

const texto: Rascunho = {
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
};

export default texto;
