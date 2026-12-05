/** Gestante pode ir ao dentista? */
import type { Rascunho } from "../rascunhos";

const texto: Rascunho = {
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
};

export default texto;
