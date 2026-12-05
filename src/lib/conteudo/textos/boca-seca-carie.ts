/** Boca seca aumenta o risco de cárie? */
import type { Rascunho } from "../rascunhos";

const texto: Rascunho = {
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
};

export default texto;
