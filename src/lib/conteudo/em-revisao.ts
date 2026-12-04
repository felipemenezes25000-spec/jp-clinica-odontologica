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

// Em 04/12/2026 os outros oito textos foram aprovados pela RT e movidos para
// rascunhos.ts. Fica aqui só o do clareamento: a clínica ainda não confirmou
// quais técnicas (caseira, de consultório ou ambas) realiza.
export const EM_REVISAO: readonly Rascunho[] = [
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
