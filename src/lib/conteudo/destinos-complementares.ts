import {
  CAPITULOS_DE_ALINHADORES,
  REVISAO_DO_LOTE_DE_ALINHADORES,
} from "./indice-de-alinhadores.ts";
import { GUIAS_DE_TRATAMENTOS_PUBLICADOS } from "./indice-de-guias-de-tratamentos.ts";

export type DestinoComplementarPublicado = {
  caminho: string;
  titulo: string;
  revisadoEm: string;
};

/** Somente páginas canônicas implementadas que não pertencem a TRATAMENTOS nem a ARTIGOS. */
export const DESTINOS_COMPLEMENTARES_PUBLICADOS: readonly DestinoComplementarPublicado[] = [
  {
    caminho: "/tratamentos/periodontia",
    titulo: "Periodontia e saúde da gengiva",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/tratamentos/endodontia",
    titulo: "Endodontia e tratamento de canal",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/tratamentos/clinica-geral",
    titulo: "Clínica geral e avaliação odontológica",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/tratamentos/facetas",
    titulo: "Facetas dentárias",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/tratamentos/alinhadores-transparentes",
    titulo: "Alinhadores transparentes",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/tratamentos/odontologia-do-esporte",
    titulo: "Odontologia do esporte",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/tratamentos/dtm",
    titulo: "Dor na mandíbula e DTM",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/tratamentos/atendimento-a-idosos",
    titulo: "Atendimento odontológico a idosos",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/atendimento-acessivel",
    titulo: "Atendimento com adaptações e acessibilidade",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/primeira-consulta",
    titulo: "Primeira consulta odontológica",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/alcance-da-escovacao",
    titulo: "Como perceber se a escovação alcança a gengiva e os dentes do fundo",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/consulta-sangramento-gengival",
    titulo: "O que levar à consulta por sangramento gengival",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/primeiro-molar-permanente",
    titulo: "O molar permanente que nasce atrás dos dentes de leite",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/planejar-contencao-ortodontica",
    titulo: "O que combinar antes da fase de contenção ortodôntica",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/protese-que-machuca",
    titulo: "Prótese que machuca ao comer ou falar",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/restauracao-apos-canal",
    titulo: "Por que planejar o fechamento do dente após o canal",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/comunicacao-na-consulta",
    titulo: "Como combinar recursos de comunicação na consulta odontológica",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/conferir-etapas-convenio",
    titulo: "Como conferir cada etapa de um tratamento pelo convênio",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/como-explicar-queixa",
    titulo: "Como explicar sua queixa na primeira consulta",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/boca-seca-na-alimentacao",
    titulo: "Quando a boca seca interfere na alimentação do idoso",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/trauma-rosto-ou-dente",
    titulo: "Batida no rosto ou no dente. Onde procurar atendimento?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/fio-dental-ou-escova-interdental",
    titulo: "Fio dental ou escova interdental para os espaços entre os dentes?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/creme-dental-com-fluor",
    titulo: "Como reconhecer um creme dental com flúor pela embalagem?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/quando-trocar-a-escova",
    titulo: "Quando trocar e como guardar a escova de dentes?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/acucar-entre-as-refeicoes",
    titulo: "Como a frequência de consumo de açúcar afeta os dentes?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/bebidas-acidas-e-erosao-dentaria",
    titulo: "Bebidas ácidas e desgaste do esmalte",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/enxaguante-bucal-quando-usar",
    titulo: "Em que situações vale discutir o uso de enxaguante bucal?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/placa-bacteriana-ou-tartaro",
    titulo: "Placa e tártaro são a mesma coisa?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/higiene-da-lingua",
    titulo: "Como incluir a limpeza da língua na rotina de higiene?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/levar-o-bebe-ao-dentista",
    titulo: "Como preparar a primeira visita odontológica do bebê?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/ajudar-crianca-a-escovar",
    titulo: "Como saber se uma criança ainda precisa de ajuda para escovar?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/selante-em-molares",
    titulo: "Quando conversar sobre selante para os molares de uma criança?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/verniz-fluoretado-em-criancas",
    titulo: "O que perguntar sobre aplicação profissional de verniz fluoretado?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/dente-de-leite-perdido-cedo",
    titulo: "Dente de leite caiu antes da hora. O que avaliar?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/mordida-cruzada-na-infancia",
    titulo: "O que observar quando a criança parece morder de lado?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/dente-quebrado-guardar-fragmento",
    titulo: "Dente quebrou. O que perguntar sobre o fragmento encontrado?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/dente-permanente-arrancado-inteiro",
    titulo: "Dente permanente saiu inteiro após uma pancada. Onde pedir socorro?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/protetor-bucal-no-esporte",
    titulo: "Como escolher e ajustar um protetor bucal para prática esportiva?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/ferida-na-boca-que-nao-cicatriza",
    titulo: "Ferida na boca que não cicatriza merece avaliação?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/tabaco-e-saude-da-boca",
    titulo: "Como conversar com o dentista sobre tabagismo e saúde bucal?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/diabetes-e-saude-gengival",
    titulo: "Que cuidados bucais discutir ao conviver com diabetes?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/medicamentos-antes-da-consulta",
    titulo: "Como preparar a lista de medicamentos para a consulta odontológica?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/anticoagulante-e-procedimento-dentario",
    titulo: "Uso anticoagulante. O que alinhar antes de um procedimento odontológico?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/radiografia-odontologica-indicacao",
    titulo: "Toda consulta precisa de radiografia?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/segunda-opiniao-em-odontologia",
    titulo: "Como pedir segunda opinião sobre um plano odontológico?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/consentimento-para-tratamento-odontologico",
    titulo: "Quais perguntas fazer antes de autorizar um tratamento?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/pedir-copia-de-documentacao-odontologica",
    titulo: "Como solicitar cópia da documentação de um atendimento odontológico?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/reembolso-odontologico",
    titulo: "Quais documentos conferir ao solicitar reembolso odontológico?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/carencia-em-plano-odontologico",
    titulo: "Como conferir se uma carência do plano odontológico ainda está vigente?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/coparticipacao-odontologica",
    titulo: "Como conferir se meu plano dental prevê coparticipação?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/rede-credenciada-por-produto",
    titulo: "Como conferir se unidade, profissional e produto constam na rede do plano?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/ajuste-aparelho-que-machuca",
    titulo: "O fio do aparelho está machucando. Como procurar orientação?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/higiene-de-aparelho-fixo",
    titulo: "Como cuidar da higiene entre os bráquetes de um aparelho fixo?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/transferencia-tratamento-ortodontico",
    titulo: "Mudei de dentista durante a ortodontia. O que levar para continuar?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/ponte-fixa-como-higienizar",
    titulo: "Como higienizar abaixo de uma ponte fixa?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/como-guardar-dentadura",
    titulo: "Como cuidar da prótese removível fora da boca?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/coroa-dentaria-soltou",
    titulo: "A coroa do dente soltou. Qual profissional procurar?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/restauracao-antiga-quando-reavaliar",
    titulo: "Uma restauração antiga precisa ser trocada só por causa da idade?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/mancha-branca-no-esmalte",
    titulo: "O que o dentista investiga em uma mancha branca no esmalte?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/clareamento-e-restauracoes-visiveis",
    titulo: "O clareamento muda a cor de restaurações e coroas?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/sensibilidade-durante-clareamento",
    titulo: "Quando avisar o dentista sobre sensibilidade durante o clareamento?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/anestesia-local-no-dentista",
    titulo: "O que contar ao dentista antes de receber anestesia local?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/medo-de-dentista-combinar-pausas",
    titulo: "Como combinar pausas na consulta quando há medo de dentista?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/higiene-bucal-com-cuidador",
    titulo: "Como organizar a higiene bucal de um adulto que depende de cuidador?",
    revisadoEm: "2026-12-12",
  },
  {
    caminho: "/conteudo/quando-procurar-ubs-saude-bucal",
    titulo: "Como encontrar atendimento odontológico pelo SUS em São Paulo?",
    revisadoEm: "2026-12-12",
  },
  ...CAPITULOS_DE_ALINHADORES.map((capitulo) => ({
    ...capitulo,
    revisadoEm: REVISAO_DO_LOTE_DE_ALINHADORES,
  })),
  ...GUIAS_DE_TRATAMENTOS_PUBLICADOS,
];
