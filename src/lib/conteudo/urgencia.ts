/**
 * TEXTO CLÍNICO DA PÁGINA DE URGÊNCIA — o que é urgência, o que fazer até a
 * consulta, sinais de alarme e fora do horário.
 *
 * Aprovado pela Dra. Juliana Pelisser Barbosa (CROSP 75.159), informado pelo
 * Felipe no chat em 04/12/2026, e publicado em /urgencia-odontologica.
 *
 * VERBATIM: nenhuma vírgula muda sem nova aprovação da RT. O teste de urgência
 * (urgencia.test.ts) trava a impressão digital deste texto.
 *
 * O horário, o WhatsApp e o fixo ficam como literais de propósito: trocar por
 * constantes mudaria o texto renderizado e invalidaria a aprovação. O teste
 * confere que continuam batendo com URGENCIA e CLINICA (jp.ts).
 *
 * Sem imports com "@/" para o script de exportação ler direto pelo Node.
 */
export type UrgenciaTexto = {
  titulo: string;
  respostaDireta: string;
  secoes: { titulo: string; texto: string }[];
  sinaisDeAlarme: string;
  referencias: { titulo: string; url: string; fonte: string }[];
};

export const URGENCIA_TEXTO: UrgenciaTexto = {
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
};
