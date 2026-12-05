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
 *
 * Lote de 04/12/2026 (trilha K, AEO-03): cinco temas informativos, todos
 * AGUARDANDO REVISÃO da responsável técnica. Fonte de cada afirmação:
 * docs/conteudo/FONTES-DOS-RASCUNHOS.md (consulta em 04/12/2026).
 */
import type { Rascunho } from "./rascunhos";

export const EM_REVISAO: readonly Rascunho[] = [
  {
    slug: "implante-dentario-como-funciona-e-dor",
    pergunta: "Como funciona o implante dentário e a cirurgia dói?",
    respostaDireta:
      "O implante é um pino, em geral de titânio, colocado no osso da mandíbula ou da maxila para servir de raiz a uma coroa, ponte ou prótese. A colocação costuma ser feita com anestesia local, e a pessoa não sente dor durante o procedimento; o incômodo vem depois e, em geral, é controlado com a orientação do dentista.",
    secoes: [
      {
        titulo: "As etapas, de modo geral",
        texto:
          "Primeiro vem a avaliação, com exame da boca, radiografias e, quando indicado, moldagem ou tomografia, para planejar o caso. Se faltar osso, pode ser necessário um enxerto antes, o que alonga o tratamento. Na cirurgia, o dentista afasta a gengiva, prepara o osso, coloca o implante e fecha a gengiva com pontos. Depois há um período de cicatrização, para o osso se unir ao implante, e só então são feitas as etapas da peça que vai sobre ele (coroa, ponte ou prótese). Serviços de saúde do Reino Unido citam, como referência geral, pelo menos cerca de três meses de espera antes de apoiar os dentes novos e, em alguns casos, uma segunda pequena cirurgia para expor o implante. O prazo real depende de cada pessoa.",
      },
      {
        titulo: "E a dor?",
        texto:
          "Durante a cirurgia, a região fica anestesiada. Depois que a anestesia passa, é esperado algum desconforto, inchaço e, às vezes, hematoma nos primeiros dias; um serviço hospitalar do NHS descreve dolorimento que pode durar até cerca de uma semana. A intensidade varia conforme a complexidade do caso e a pessoa. O dentista orienta o que fazer e quais cuidados seguir, e é ele quem deve indicar qualquer medicamento. Dor que piora com o passar dos dias merece contato com a clínica.",
      },
      {
        titulo: "Quem precisa de mais cuidado na avaliação",
        texto:
          "O tabagismo atrasa a cicatrização e aumenta a chance de o implante falhar. Doença da gengiva não tratada, diabetes mal controlado e pouca quantidade de osso também entram na conversa antes de decidir. Nada disso, sozinho, torna o tratamento possível ou impossível: é o exame, com o histórico de saúde, que mostra se há indicação e o que precisa ser resolvido antes.",
      },
    ],
    quandoProcurarAvaliacao:
      "Se você perdeu um dente ou usa prótese que incomoda e quer saber se o implante é uma opção, agende uma avaliação. Depois de uma cirurgia, procure a clínica se houver dor que aumenta, sangramento que não cede, inchaço crescente, febre ou pus.",
    limitacoes:
      "Este texto é informativo: não diz se o implante serve para o seu caso, quanto tempo levará nem como será a cirurgia na sua boca. Há riscos, como o implante não se integrar ao osso, infecção e lesão de estruturas vizinhas, que o dentista explica na avaliação. Nenhum resultado pode ser prometido.",
    perguntasRelacionadas: [
      "Quanto tempo leva o tratamento com implante?",
      "Quais cuidados tomar depois de colocar o implante?",
      "Implante ou prótese: qual a diferença?",
    ],
    referencias: [
      {
        titulo:
          "Having a dental implant (Como é colocar um implante dentário) — Guy's and St Thomas' NHS Foundation Trust",
        url: "https://guysandstthomas.nhs.uk/health-information/dental-implants/having-dental-implant",
        fonte: "NHS (hospital universitário)",
      },
      {
        titulo:
          "After having a dental implant (Depois de colocar um implante dentário) — Guy's and St Thomas' NHS Foundation Trust",
        url: "https://www.guysandstthomas.nhs.uk/health-information/dental-implants/after-having-dental-implant",
        fonte: "NHS (hospital universitário)",
      },
      {
        titulo:
          "Dental implants in restorative dentistry (Implantes dentários) — Cambridge University Hospitals NHS Foundation Trust",
        url: "https://www.cuh.nhs.uk/patient-information/dental-implants-in-restorative-dentistry/",
        fonte: "NHS (hospital universitário)",
      },
    ],
    tratamentoRelacionado: "implantes-dentarios",
  },
  {
    slug: "cuidados-depois-do-implante-dentario",
    pergunta: "Quais cuidados tomar depois de colocar um implante dentário?",
    respostaDireta:
      "Nos primeiros dias, a regra geral é seguir a orientação escrita do dentista que fez a cirurgia: controlar o inchaço, manter a higiene sem machucar a região, comer alimentos adequados e comparecer ao retorno para retirar os pontos e conferir a cicatrização. Os detalhes mudam conforme o caso, por isso a orientação da sua clínica vale mais que qualquer lista geral.",
    secoes: [
      {
        titulo: "Primeiros dias",
        texto:
          "Inchaço e algum hematoma são esperados. Serviços de saúde do Reino Unido orientam compressa fria sobre a face, sempre protegida por um pano, nas primeiras horas. Se houver sangramento, a orientação comum é comprimir a região com gaze ou pano limpo por cerca de 30 minutos; se não parar, procurar atendimento. Álcool costuma ser desaconselhado no primeiro dia, e a alimentação normal pode ser retomada, com preferência por alimentos macios quando o dentista indicar.",
      },
      {
        titulo: "Higiene e hábitos",
        texto:
          "Alguns serviços pedem para não escovar diretamente a região operada na primeira semana e usar um enxaguante prescrito. Isso varia de serviço para serviço, então siga o que o seu dentista passar. Fumar atrapalha a cicatrização e aumenta a chance de falha do implante; parar, antes e depois da cirurgia, ajuda. Quem usa prótese removível pode ter de ficar sem ela por um tempo, conforme a orientação.",
      },
      {
        titulo: "Retornos e cuidado a longo prazo",
        texto:
          "O retorno de uma a duas semanas costuma servir para retirar os pontos e avaliar a cicatrização. Depois que a coroa ou a prótese está instalada, o implante também precisa de higiene cuidadosa e de consultas periódicas, porque a gengiva ao redor pode inflamar, como acontece com os dentes naturais.",
      },
    ],
    quandoProcurarAvaliacao:
      "Entre em contato com a clínica se a dor aumentar em vez de diminuir, se o sangramento não parar com compressão, se o inchaço crescer depois dos primeiros dias, se houver febre, pus ou mau gosto persistente. Se o inchaço dificultar engolir ou respirar, ou houver sangramento intenso, procure um pronto atendimento.",
    limitacoes:
      "As orientações variam com a técnica, a quantidade de implantes, a necessidade de enxerto e a saúde de cada pessoa. Este texto reúne práticas gerais descritas por serviços de saúde e não substitui a orientação do dentista que operou você. Não indica medicamento nem dose.",
    perguntasRelacionadas: [
      "Implante dói?",
      "Posso fumar depois do implante?",
      "Quanto tempo leva a cicatrização do implante?",
    ],
    referencias: [
      {
        titulo:
          "After having a dental implant (Depois de colocar um implante dentário) — Guy's and St Thomas' NHS Foundation Trust",
        url: "https://www.guysandstthomas.nhs.uk/health-information/dental-implants/after-having-dental-implant",
        fonte: "NHS (hospital universitário)",
      },
      {
        titulo:
          "Having a dental implant (Como é colocar um implante dentário) — Guy's and St Thomas' NHS Foundation Trust",
        url: "https://guysandstthomas.nhs.uk/health-information/dental-implants/having-dental-implant",
        fonte: "NHS (hospital universitário)",
      },
    ],
    tratamentoRelacionado: "implantes-dentarios",
  },
  {
    slug: "dente-sensivel-ao-gelado",
    pergunta: "Por que o dente fica sensível ao gelado?",
    respostaDireta:
      "Em geral, porque a dentina, camada mais mole que fica sob o esmalte ou a gengiva, ficou exposta, e o frio chega mais fácil ao nervo do dente. Isso pode ter causas simples, como desgaste do esmalte ou gengiva retraída, ou problemas que precisam de tratamento, como cárie, trinca ou restauração desgastada. Só o exame mostra qual é o caso.",
    secoes: [
      {
        titulo: "Causas mais citadas",
        texto:
          "A Associação Dentária Americana lista cárie, dente trincado ou quebrado, restaurações desgastadas, doença da gengiva, esmalte desgastado e raízes expostas por retração da gengiva. A Cleveland Clinic acrescenta ranger os dentes, que desgasta o esmalte, e lembra que alguns produtos clareadores e certos enxaguantes ácidos podem aumentar a sensibilidade. Depois de uma restauração, limpeza ou outro procedimento, uma sensibilidade passageira também pode aparecer.",
      },
      {
        titulo: "O que o dentista pode propor",
        texto:
          "Dependendo da causa, as opções descritas incluem pasta dessensibilizante, aplicação de flúor em consultório, restauração ou outra forma de reconstruir o dente, enxerto de gengiva para proteger uma raiz exposta e, em casos graves e persistentes que seguem sem resposta a outras medidas, tratamento de canal. A pasta dessensibilizante costuma pedir vários usos até fazer diferença, e ela não trata uma cárie ou uma trinca: se a causa for essa, o problema continua.",
      },
      {
        titulo: "Higiene e hábitos",
        texto:
          "A higiene diária bem feita é apontada como base para evitar a dor de dente sensível. Mudar de pasta por conta própria não resolve se a causa for outra, e a sensibilidade que só dura segundos e passa é diferente da dor que continua depois do estímulo ou que aparece sozinha: esta última pede avaliação mais cedo.",
      },
    ],
    quandoProcurarAvaliacao:
      "Procure o dentista se a sensibilidade for frequente, se piorar, se afetar só um dente, se continuar depois de o gelado sair da boca ou vier com dor ao morder, inchaço ou escurecimento do dente. Com febre ou inchaço no rosto, não espere.",
    limitacoes:
      "Este texto explica causas gerais e não permite saber qual é a do seu dente. Não indica produto nem tratamento para o seu caso, e a ausência de dor forte não descarta cárie ou outro problema.",
    perguntasRelacionadas: [
      "Dente sensível ao doce ou ao quente: é a mesma coisa?",
      "Pasta para dente sensível funciona?",
      "Retração gengival tem tratamento?",
    ],
    referencias: [
      {
        titulo: "Sensitive Teeth (Dentes sensíveis) — MouthHealthy, American Dental Association",
        url: "https://www.mouthhealthy.org/en/az-topics/s/sensitive-teeth",
        fonte: "ADA",
      },
      {
        titulo: "Teeth Sensitivity (Sensibilidade dentária) — Cleveland Clinic",
        url: "https://my.clevelandclinic.org/health/symptoms/10954-teeth-sensitivity",
        fonte: "Cleveland Clinic",
      },
    ],
    tratamentoRelacionado: "restauracoes",
  },
  {
    slug: "dente-amarelado-e-clareamento",
    pergunta: "Por que o dente fica amarelado e o clareamento enfraquece o dente?",
    respostaDireta:
      "O dente pode amarelar por manchas na superfície (café, chá, vinho, tabaco), por mudanças dentro do dente (alguns medicamentos usados na infância, trauma, cárie) e pelo envelhecimento, quando o esmalte afina e a dentina, mais amarelada, aparece mais. As fontes consultadas descrevem como efeitos mais comuns do clareamento a sensibilidade e a irritação da gengiva, em geral temporárias; ainda assim, ele exige avaliação antes.",
    secoes: [
      {
        titulo: "Por que amarela",
        texto:
          "As manchas externas se acumulam no esmalte e costumam ser as mais fáceis de tratar. As internas começam dentro do dente: aparecem com certos medicamentos, flúor em excesso na infância, trauma, cárie ou materiais restauradores. Com a idade, o esmalte afina e fica mais translúcido, e a dentina por baixo, naturalmente mais amarela, passa a transparecer. A cor natural também varia de pessoa para pessoa por fatores genéticos.",
      },
      {
        titulo: "O clareamento enfraquece o dente?",
        texto:
          "A ADA descreve a sensibilidade temporária como o efeito mais comum, e a irritação da gengiva quando a moldeira não encaixa bem ou o gel encosta nela. Aponta também que o clareamento pode alterar a rugosidade da superfície do esmalte, o que pode afetar a união de restaurações novas ao dente, e que misturas abrasivas caseiras, como carvão com sal, podem desgastar o esmalte. Por isso a indicação é fazer o clareamento com acompanhamento de dentista, que avalia a boca antes. Um texto como este não permite afirmar que o clareamento é inofensivo para todos: depende do produto, do tempo de uso e do estado dos dentes.",
      },
      {
        titulo: "Nem todo amarelado é só cor",
        texto:
          "Um único dente que escurece de repente, principalmente depois de uma pancada, pode indicar cárie, hematoma interno ou perda de vitalidade e não se resolve sozinho. Restaurações, coroas e facetas não mudam de cor com o clareamento, o que precisa entrar no planejamento.",
      },
    ],
    quandoProcurarAvaliacao:
      "Procure o dentista antes de clarear e se um dente mudar de cor de modo repentino ou depois de trauma, ou se a cor vier com dor, sangramento da gengiva, mau hálito ou buracos nos dentes.",
    limitacoes:
      "Este texto não diz a causa do amarelado nos seus dentes, se há indicação de clareamento nem quanto a cor mudaria: isso varia e não pode ser prometido. Gestantes, crianças e adolescentes e pessoas com cárie ou doença da gengiva precisam de orientação específica.",
    perguntasRelacionadas: [
      "Clareamento caseiro ou no consultório: qual a diferença?",
      "Posso comer o que quiser depois do clareamento?",
      "Pasta clareadora funciona?",
    ],
    referencias: [
      {
        titulo: "Whitening (Clareamento) — American Dental Association",
        url: "https://www.ada.org/resources/ada-library/oral-health-topics/whitening",
        fonte: "ADA",
      },
      {
        titulo: "Tooth Discoloration (Descoloração dos dentes) — Cleveland Clinic",
        url: "https://my.clevelandclinic.org/health/symptoms/10958-tooth-discoloration",
        fonte: "Cleveland Clinic",
      },
    ],
    tratamentoRelacionado: "clareamento-dental",
  },
  {
    slug: "retracao-gengival-tem-tratamento",
    pergunta: "Retração gengival tem tratamento?",
    respostaDireta:
      "Tem, mas o tratamento depende da causa e do quanto a gengiva recuou. A retração deixa a raiz do dente à mostra e pode ser sinal de doença da gengiva (periodontite), que precisa ser controlada. A gengiva que já recuou não costuma voltar sozinha; em alguns casos, o dentista pode indicar enxerto de gengiva para proteger a raiz.",
    secoes: [
      {
        titulo: "O que é e como aparece",
        texto:
          "Na retração, a gengiva se afasta do dente e ele parece mais comprido. O NIDCR, instituto de pesquisa dos Estados Unidos, lista a gengiva que se afasta dos dentes entre os sinais de doença periodontal, junto com sangramento, dentes sensíveis ou amolecidos, dor ao mastigar e mau hálito persistente. A raiz exposta também pode causar sensibilidade ao frio. A doença da gengiva pode existir sem sintomas, e por isso o exame periódico importa.",
      },
      {
        titulo: "Gengivite e periodontite",
        texto:
          "A gengivite é o estágio inicial: gengiva vermelha, inchada e que sangra, e costuma regredir com limpeza profissional e higiene diária. A periodontite é o estágio avançado, em que o osso e os tecidos de sustentação são destruídos e os dentes podem ficar moles. Para diferenciar, o dentista mede a profundidade das bolsas ao redor dos dentes, verifica sangramento e retração e pede radiografias para ver a perda de osso.",
      },
      {
        titulo: "Opções de tratamento",
        texto:
          "O objetivo principal é controlar a infecção. Conforme a gravidade, o NIDCR cita raspagem e alisamento radicular (limpeza profunda abaixo da gengiva), medicação, como enxaguante, e cirurgia nos casos avançados. A ADA cita o enxerto de gengiva para proteger a raiz exposta. Em qualquer caso, a higiene diária e o acompanhamento são parte do tratamento, e o tabagismo, principal fator de risco, atrapalha os resultados. Não se pode prever se a gengiva voltará ao lugar anterior.",
      },
    ],
    quandoProcurarAvaliacao:
      "Procure o dentista se notar a gengiva recuando, dentes que parecem mais longos, sangramento frequente, mau hálito persistente, dentes amolecidos ou sensibilidade nova. Com dor intensa, pus ou inchaço, procure logo.",
    limitacoes:
      "Este texto é informativo e não permite dizer a causa da retração nem qual tratamento serve a você. Diabetes, tabagismo e outras condições mudam o risco e a conduta. O encaminhamento a um periodontista, quando necessário, é decisão do dentista após o exame.",
    perguntasRelacionadas: [
      "Gengiva sangrando ao escovar é normal?",
      "O que é periodontite?",
      "Por que o dente fica sensível ao gelado?",
    ],
    referencias: [
      {
        titulo:
          "Gum Disease (Doença da gengiva) — National Institute of Dental and Craniofacial Research (NIDCR)",
        url: "https://www.nidcr.nih.gov/health-info/gum-disease",
        fonte: "NIDCR/NIH",
      },
      {
        titulo: "Gum Disease (Doença da gengiva) — MouthHealthy, American Dental Association",
        url: "https://www.mouthhealthy.org/all-topics-a-z/gum-disease",
        fonte: "ADA",
      },
      {
        titulo: "Gum disease (Doença da gengiva) — NHS",
        url: "https://www.nhs.uk/conditions/gum-disease/",
        fonte: "NHS",
      },
      {
        titulo: "Sensitive Teeth (Dentes sensíveis) — MouthHealthy, American Dental Association",
        url: "https://www.mouthhealthy.org/en/az-topics/s/sensitive-teeth",
        fonte: "ADA",
      },
    ],
    tratamentoRelacionado: "limpeza-profilaxia",
  },
];
