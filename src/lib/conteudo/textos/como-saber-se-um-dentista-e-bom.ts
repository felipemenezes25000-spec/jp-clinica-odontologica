/** Como saber se um dentista é bom? */
import type { Rascunho } from "../rascunhos";

const texto: Rascunho = {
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
};

export default texto;
