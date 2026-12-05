/** Todo siso precisa ser extraído? */
import type { Rascunho } from "../rascunhos";

const texto: Rascunho = {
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
};

export default texto;
