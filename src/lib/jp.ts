/** Retratos reais. Import, e não caminho em string, pelo mesmo motivo dos
 *  avatares: quem resolve a URL com hash é o bundler. */
import fotoJeferson from "@/assets/jeferson-barbosa.webp";
import fotoJuliana from "@/assets/juliana-pelisser.webp";
import fotoAnaBeatriz from "@/assets/ana-beatriz.webp";
import fotoHugo from "@/assets/hugo-leonardo.webp";
import fotoLeonardoAversa from "@/assets/leonardo-aversa.webp";
import fotoDanielaMorelloBraga from "@/assets/daniela-morello-braga.webp";
import fotoAmanda from "@/assets/amanda.webp";
import fotoNataliaLopes from "@/assets/natalia-lopes.webp";

/**
 * Domínio de produção. Necessário porque og:image e canonical exigem URL absoluta.
 *
 * Com `www` porque é a forma canônica de verdade: o apex responde 308 e manda
 * para cá. Apontar para o endereço da Vercel, como estava, fazia o canonical de
 * cada página indicar ao buscador um domínio diferente do que a pessoa acessou.
 */
export const SITE_URL = "https://www.jpclinicaodontologica.com.br";

/**
 * Endereço em partes. O JSON-LD exige logradouro, cidade, UF e CEP separados,
 * e antes eles estavam escritos à mão no JSX — dois lugares para errar. Aqui a
 * string de exibição é montada a partir das partes, então há uma verdade só.
 */
const ENDERECO = {
  logradouro: "R. Rio Verde, 1029",
  bairro: "Vila Bruna",
  cidade: "São Paulo",
  uf: "SP",
  cep: "02934-201",
  pais: "BR",
} as const;

/**
 * A ficha da clínica no Google. FONTE ÚNICA — nada de número de avaliação
 * digitado em componente.
 *
 * O motivo é concreto: o total sobe toda semana, e enquanto ele era literal em
 * cada tela o site publicava três respostas diferentes para a mesma pergunta.
 * Quem abria a home via um total, quem caía na página de limpeza via outro, e
 * quem comparava as duas via uma clínica que não sabe quantos pacientes avaliou.
 * Prova social que se contradiz vira o contrário de prova social.
 *
 * Para atualizar: mexa em `nota` e `total` AQUI, em lugar nenhum mais. Tudo o
 * que o site mostra sobre a avaliação — o número grande, a quinta estrela
 * parcial, o texto do rodapé, o selo das páginas de tratamento — sai daqui.
 *
 * `notaBR` e `preenchimentoDaQuintaEstrela` são derivados de propósito: a
 * vírgula decimal e a fatia da estrela eram escritas à mão, então bastava
 * alguém mudar 4,6 para 4,7 e esquecer o `w-[60%]` para o desenho passar a
 * mentir sobre o próprio número ao lado.
 */
export const AVALIACOES = {
  nota: 4.6,
  total: 215,
  /** Dia em que o total foi conferido na ficha do Google (confirmado pelo Felipe). O site mostra a data junto do número. */
  conferidoEm: "2026-12-04",
};

/** "4,6" — a nota como o Brasil escreve, derivada de `AVALIACOES.nota`. */
export const notaBR = AVALIACOES.nota.toLocaleString("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** "04/12/2026": o dia da conferência, como o Brasil escreve, para acompanhar o total na tela. */
export const avaliacoesConferidasEm = AVALIACOES.conferidoEm.split("-").reverse().join("/");

/**
 * Quanto da última estrela fica pintada, em porcentagem inteira.
 * 4,6 → quatro cheias e 60% da quinta.
 */
export const preenchimentoDaQuintaEstrela = Math.round((AVALIACOES.nota % 1) * 100);

export const CLINICA = {
  nome: "JP Clínica Integrada Odontológica",
  razaoSocial: "J P Clínica Integrada Odontológica LTDA",
  cnpj: "42.401.404/0001-37",
  /**
   * Inscrição da CLÍNICA (pessoa jurídica) no CRO-SP — o art. 43 do Código de
   * Ética exige o número da PJ em toda divulgação. Lido no letreiro atual da
   * fachada ("CRO 4491", foto de 2026 em src/assets/fachada-2026-completa.webp)
   * em 06/11/2026; não achei consulta pública online para conferir. Se a
   * clínica corrigir, muda só aqui.
   */
  inscricaoCro: "CRO-SP 4491",
  assinatura: "Ver seu sorriso é nossa missão.",
  /**
   * O telefone PRINCIPAL é o do WhatsApp (decisão do Felipe em 04/12/2026), o
   * mesmo que o Perfil de Empresa no Google mostra. Cabeçalho, rodapé, botões
   * de ligar, `telephone` do schema e llms.txt saem daqui. O fixo continua
   * publicado como secundário (`telefoneFixo`, e `contactPoint` no schema).
   */
  telefone: "(11) 97616-5117",
  telefoneHref: "tel:+5511976165117",
  telefoneFixo: "(11) 3975-9902",
  telefoneFixoHref: "tel:+551139759902",
  whatsapp: "(11) 97616-5117",
  whatsappHref: "https://wa.me/5511976165117",
  local: ENDERECO,
  /** A forma canônica do endereço, igual em todo lugar (prompt de 04/12/2026, item 2.2). */
  endereco: `${ENDERECO.logradouro} – ${ENDERECO.bairro}, Freguesia do Ó, ${ENDERECO.cidade} – ${ENDERECO.uf}, ${ENDERECO.cep}`,
  bairro: "Vila Bruna • região da Freguesia do Ó",
  /**
   * As regiões que a clínica quer atender, informadas por ela em 15/09/2026.
   *
   * Não é o mesmo que o endereço. O site só falava da Freguesia do Ó, e
   * Pirituba aparecia apenas como passado — o bairro de onde a clínica saiu
   * em 2024. Cachoeirinha não aparecia em lugar nenhum. As três são vizinhas,
   * e quem mora nelas procura dentista pelo nome do próprio bairro.
   *
   * Alimenta o `areaServed` do JSON-LD. A primeira continua sendo a região do
   * endereço: é ela que o título e a descrição de cada rota usam, por ser a
   * única que a clínica afirma sem ressalva.
   */
  regioes: ["Freguesia do Ó", "Cachoeirinha", "Pirituba"],
  cep: ENDERECO.cep,
  mapsHref:
    "https://www.google.com/maps/search/?api=1&query=R.+Rio+Verde,+1029+-+Vila+Bruna,+São+Paulo+-+SP,+02934-201",
  // Endpoint de embed do Google, sem chave de API.
  // Usamos a URL final de propósito: a forma curta (maps.google.com/...&output=embed)
  // passa por um redirecionamento que responde com X-Frame-Options: SAMEORIGIN.
  // Esta responde 200 sem esse cabeçalho, então pode ser enquadrada.
  /**
   * Embed de viewport, centrado nas coordenadas que o próprio Google resolveu
   * para o endereço (-23.4884235, -46.7046298).
   *
   * Não use a forma de busca (`!2m1!1s<endereço>`) nem a de compartilhamento
   * (`!3m3!1m2!1s<featureid>`): as duas rodam em modo "spotlit" e desenham um
   * painel branco no canto superior esquerdo, que aparecia por trás do nosso
   * cartão de endereço. A viewport não desenha painel — e, como ela também não
   * põe marcador, o pino é nosso, posicionado no centro do iframe.
   */
  mapsEmbed:
    "https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d3659.2243490310!2d-46.7046298!3d-23.4884235!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e0!3m2!1spt-BR!2sbr!4v1770000000000!5m2!1spt-BR!2sbr",
  horario: "Segunda a sexta, 08:00 às 18:00",
  instagram: "https://www.instagram.com/jpclinicaodontologica/",
  facebook: "https://www.facebook.com/jpclinicaodontologica/",
  provaSocial: `${notaBR}★ no Google • ${String(AVALIACOES.total)} avaliações`,
};

/**
 * Trajetória da clínica.
 *
 * ✅ Data exata informada pela clínica em 14/08/2026: fundada em 17/08/2002.
 * Antes constava "2003, 23 anos", que era o que se sabia então. Com o dia certo,
 * o aniversário de 24 anos cai em 17/08/2026.
 *
 * Não "corrija" para 2021 achando que é erro. O CNPJ 42.401.404/0001-37 é de
 * 21/06/2021 e uma avaliação no Google fala em "mais de 3 anos" — os dois batem
 * com a pessoa jurídica atual, não com o início da clínica. A data de abertura
 * de um CNPJ não mede a idade de um negócio.
 *
 * NEM "CORRIJA" PARA 25 OLHANDO A FICHA DO GOOGLE. O texto de apresentação do
 * Perfil da Empresa diz "Há 25 anos" — conferido em 11/09/2026, e a clínica
 * confirmou no mesmo dia que o número certo é 24. Quem está desatualizado é o
 * perfil, não este arquivo. Enquanto os dois não baterem, esta divergência vai
 * reaparecer a cada pessoa que comparar site e Google.
 *
 * `anos` é literal de propósito, como `anoCopyright`: calcular a partir de
 * `new Date()` faria servidor e navegador divergirem na virada do ano.
 * Custo: uma edição por ano, sempre em 17 de agosto.
 *   17/08/2027 → 25    17/08/2028 → 26
 */
export const HISTORIA = {
  fundacao: 2002,
  /** Dia exato, para quem for atualizar `anos` saber a partir de quando vale. */
  fundacaoData: "17/08/2002",
  anos: 24,
  /**
   * A clínica não passou os 24 anos no endereço atual.
   *
   * Até o fim de 2023 ficava em Pirituba, na Vila Pereira Barreto; mudou para a
   * Vila Bruna, região da Freguesia do Ó, em 2024. O site dizia "24 anos
   * cuidando dos sorrisos da Freguesia do Ó", o que atribuía ao bairro atual um
   * tempo que pertence aos dois.
   */
  regiaoAnterior: "Pirituba",
  bairroAnterior: "Vila Pereira Barreto",
  regiaoAtual: "Freguesia do Ó",
  mudanca: 2024,
  /** Mês informado pela clínica em 15/09/2026. O ano já estava certo. */
  mudancaMes: "janeiro",
  /**
   * A clínica não se chamou JP a vida inteira.
   *
   * Até 2020 o nome era "Sempre Sorrindo". Alguém registrou a marca em
   * Ourinhos, a clínica teve de trocar, e em julho de 2020 nasceu a JP —
   * informado pela clínica em 15/09/2026.
   *
   * ISSO NÃO MUDA `fundacao`. Quem completa 24 anos é a clínica, não o nome.
   * Trocar de placa em 2020 e continuar a mesma casa é exatamente o que a
   * seção de história precisa dizer: sem isso, quem conheceu a Sempre
   * Sorrindo lê "JP, desde 2002" e conclui que é outra clínica.
   */
  nomeAnterior: "Sempre Sorrindo",
  renomeacao: 2020,
  renomeacaoMes: "julho",
  /** Ano do aviso de copyright. Fixo pelo mesmo motivo de `anos`: `new Date()`
   *  no render faria servidor e navegador divergirem na virada do ano. */
  anoCopyright: 2026,
};

/**
 * A história em frases que não se leem errado (prompt de 04/12/2026, item 2.3).
 * Uma IA leu "na Freguesia do Ó desde 2024" como data de fundação; aqui cada
 * frase diz uma coisa só, com mês e ano. Usada em /sobre e no llms.txt.
 */
export const HISTORIA_EM_FRASES = [
  `Fundada em 17 de agosto de ${String(HISTORIA.fundacao)}, em ${HISTORIA.regiaoAnterior} (${HISTORIA.bairroAnterior}), onde ficou até dezembro de ${String(HISTORIA.mudanca - 1)}.`,
  `Desde ${HISTORIA.mudancaMes} de ${String(HISTORIA.mudanca)} está na Vila Bruna, região da ${HISTORIA.regiaoAtual}.`,
  `Até junho de ${String(HISTORIA.renomeacao)} se chamava ${HISTORIA.nomeAnterior}; desde ${HISTORIA.renomeacaoMes} de ${String(HISTORIA.renomeacao)} se chama JP. A clínica é a mesma, com ${String(HISTORIA.anos)} anos.`,
] as const;

/**
 * A frase de desambiguação, CONFIRMADA pelo Felipe em 04/12/2026. A busca
 * pelo nome da clínica devolve também uma rede de nome parecido; esta frase é
 * a resposta oficial. Fonte única: /sobre, FAQ, llms.txt e
 * `disambiguatingDescription` do schema. Não reescrever sem nova confirmação.
 */
export const DESAMBIGUACAO =
  "A JP Clínica Integrada Odontológica é uma clínica independente da Freguesia do Ó e não tem relação com a rede JP Odonto.";

/**
 * Missão oficial da clínica, transcrita do quadro afixado na parede da JP.
 * Texto da própria clínica — não reescrever sem confirmar com eles.
 */
export const MISSAO =
  "Proporcionar aos nossos pacientes um tratamento humanizado e personalizado do começo ao fim, saúde bucal, sorriso e satisfação, resgatando sua autoestima!";

/**
 * Apresentação do gestor da clínica, escrita por ele — texto dele, em primeira
 * pessoa. Não reescrever sem confirmar.
 *
 * Ele não é dentista: é formado em Comunicação Social, com habilitação em
 * Relações Públicas. Por isso o card dele traz cargo e formação onde os demais
 * trazem CRO. Número de registro é dado regulado pelo CFO (Resolução 196/2019)
 * e atribuí-lo a quem não é do conselho seria afirmação falsa sobre uma pessoa
 * real — ver `Profissional.registro`.
 */
export const GESTOR = {
  nome: "Jeferson Barbosa",
  /**
   * "Gestor e fundador" veio da clínica. A apresentação dele, abaixo, fala do
   * trabalho de hoje e não menciona a fundação — quem informou os dois papéis
   * foi a clínica, e é ela quem sabe.
   */
  papel: "Gestor e fundador",
  formacao: "Comunicação Social — Relações Públicas",
  /**
   * Retrato de uma pessoa que existe. Não trocar por imagem de gerador.
   *
   * Foto enviada pela clínica em 09/09/2026, feita na própria clínica, ele de
   * terno: 1792x2400. Substituiu o recorte que vinha da peça de divulgação dele
   * — aquele era corpo inteiro, sentado, e obrigava a desviar do texto da peça.
   *
   * Recorte de (338,383) a (1372,1476) do original, reamostrado para 318x336.
   * As duas medidas do enquadramento saíram do retrato da Dra. Juliana, para os
   * dois cards do bloco ficarem na mesma escala: cabeça ocupando 70% da altura
   * do quadro e 8% de ar acima dela.
   *
   * 318x336 é exatamente 3x o quadro do card (106x112 CSS) e tem a proporção
   * dele, 0,9464. Isso importa: a img é object-cover, então um arquivo em 3:4
   * "de verdade" (0,75) teria a base comida pelo quadro e o enquadramento
   * medido aqui não seria o que aparece na tela.
   *
   * O fundo foi achatado na cor da parede atrás dele, (160,162,157), medida na
   * própria foto. Sem isso entravam no quadro um quadro de certificado no alto
   * à direita e um pictograma verde embaixo à esquerda — sujeira que o card da
   * Dra. Juliana, de fundo liso, não tem. Manter o tom da parede dele, e não um
   * branco: a luz do rosto foi tirada nesse ambiente e num fundo claro demais o
   * recorte passa a parecer colado.
   */
  foto: fotoJeferson as string | undefined,
  texto: [
    "Sou Jeferson Barbosa, formado em Comunicação Social, com habilitação em Relações Públicas.",
    "Ao longo da minha trajetória, descobri que comunicar vai muito além de falar ou transmitir uma mensagem. É saber ouvir, compreender pessoas, criar conexões e construir relacionamentos.",
    "Hoje, atuo como gestor da JP Clínica Integrada Odontológica, onde tenho a oportunidade de unir minha formação em comunicação à gestão de pessoas, processos e atendimento.",
    "Meu propósito é contribuir para que a clínica seja mais do que um lugar onde as pessoas buscam atendimento odontológico: quero ajudar a construir um ambiente baseado em acolhimento, respeito, confiança e cuidado humanizado.",
    "Acredito que uma boa gestão começa pelas pessoas. E que, quando existe propósito, comprometimento e humanidade, os resultados acontecem naturalmente.",
    "Sou Jeferson Barbosa: comunicador, gestor e, acima de tudo, alguém que acredita no poder das pessoas e das conexões.",
  ],
};

/**
 * Apresentação da fundadora, texto da clínica — não reescrever sem confirmar.
 *
 * Só a apresentação mora aqui: nome, CRO, cargo e retrato dela ficam em
 * EQUIPE[0], porque ela é dentista com registro e essa é a fonte que o rodapé
 * das 9 rotas lê. O Jeferson tem tudo em GESTOR justamente por não ser do
 * conselho — não há registro dele para guardar.
 */
export const FUNDADORA = {
  titulo: "Uma trajetória construída com sonhos, propósito e muitos sorrisos",
  formacao: "Odontologia — Faculdade de Odontologia de Araçatuba, UNESP (2001)",
  /** Escrito em terceira pessoa, ao contrário do texto do Jeferson. É assim
   *  que veio da clínica, e uniformizar seria reescrever o texto deles. */
  texto: [
    "Em 2001, a Dra. Juliana Pelisser Barbosa concluía sua formação pela Faculdade de Odontologia de Araçatuba — UNESP, carregando consigo muito mais do que um diploma: carregava sonhos, ideais e o desejo de transformar vidas através da Odontologia.",
    "Ao longo dessa trajetória, muitos desses sonhos foram se tornando realidade. Entre eles, o sonho de oferecer um atendimento verdadeiramente humanizado, onde cada paciente seja acolhido, ouvido e tratado com carinho, respeito e atenção.",
    "Para a Dra. Juliana, exercer a Odontologia nunca foi apenas sobre tratamentos, resultados ou questões financeiras. É, acima de tudo, sobre pessoas. É cuidar do bem-estar, devolver a autoestima, proporcionar confiança e, principalmente, fazer com que cada paciente saia da clínica levando consigo não apenas um novo sorriso, mas também a alegria de ser cuidado.",
    "Hoje, olhar para tudo o que foi construído ao longo desses anos é motivo de orgulho e gratidão. Ver novos projetos acontecendo, novas realizações surgindo e, principalmente, acompanhar tantos novos sorrisos é uma das maiores recompensas dessa caminhada.",
    "Cada sorriso transformado representa uma história, uma conquista e a confirmação de que vale a pena continuar acreditando nos sonhos.",
    "A trajetória continua. Os sonhos também. E que venham muitos outros sorrisos!",
  ],
};

/**
 * Avaliações reais de pacientes no Google.
 *
 * Nota e volume conferidos direto na ficha do Google em agosto de 2026:
 * A nota e o volume vivem em `AVALIACOES`, no topo deste arquivo.
 *
 * Os textos abaixo vieram de um agregador (DentMap), que capturou apenas parte
 * das avaliações — vale conferir na ficha do Google e, se possível, ampliar
 * a seleção. Não acrescente depoimento que não exista lá.
 */
/**
 * Sem retrato, de propósito.
 *
 * Cada card trazia um rosto de gerador de faces ao lado do nome de quem
 * avaliou. Como os nomes são de pessoas reais da ficha do Google, a imagem
 * dizia "esta é a Marjorye" apontando para alguém que não existe. O card agora
 * mostra só nome e nota — que é o que o Google mostra também.
 */
export type Depoimento = {
  autor: string;
  texto: string;
  /**
   * Nome (como está em EQUIPE) do dentista que o depoimento cita. O cartão
   * mostra o CRO ao lado: a Res. CFO 196/2019 pede nome + inscrição de
   * profissional citado em publicação, e o texto do paciente não pode ser
   * editado para incluir.
   */
  cita?: string;
};

/** O primeiro entra em destaque; os quatro seguintes formam a grade. */
export const DEPOIMENTOS: Depoimento[] = [
  {
    autor: "Mari Nozzolillo",
    cita: "Dra. Ana Beatriz",
    texto:
      "Estou muito satisfeita com a atendimento da Clínica, fui atendida pela Dra Ana Beatriz que fez a extração do meu dente com muita calma e paciência, me esclareceu todos os procedimentos que iria fazer e foi muito cuidadosa em todo momento. Um ambiente limpo, organizado e aconchegante. Super indico com certeza!",
  },
  {
    autor: "Valéria C.",
    texto:
      "Já faço meus tratamentos com eles há mais de 3 anos. A clínica é maravilhosa, atendimento cuidadoso e equipe muito acolhedora.",
  },
  {
    autor: "Marjorye A.",
    texto: "Fui bem recepcionada pelo Jeferson. Tudo muito perfeito! Parabéns a todos!",
  },
  {
    autor: "Carolina T.",
    texto:
      "Meu filho foi muito bem atendido. Equipe paciente, carinhosa e muito profissional. Recomendo!",
  },
  {
    autor: "Rafael M.",
    texto:
      "Atendimento impecável desde o primeiro contato. Planos claros e tratamentos que fazem a diferença.",
  },
];

/**
 * A FLAG DOS DEPOIMENTOS (prompt de 04/12/2026, item 2.6 — decisão do Felipe).
 *
 * Texto de paciente republicado no site é zona cinzenta para o CFO. Com
 * `false`, nenhum depoimento vai ao ar: carrosséis e cartões de depoimento
 * somem, e as seções ficam só com a nota, o total e o link da ficha do Google.
 * Hoje é `true`: nada muda até a decisão. O teste de ReviewsSection exercita
 * os dois estados.
 */
export const PUBLICAR_DEPOIMENTOS: boolean = true;

/** O que o site mostra: os depoimentos, ou nenhum com a flag desligada. */
export const DEPOIMENTOS_NO_SITE: readonly Depoimento[] = PUBLICAR_DEPOIMENTOS ? DEPOIMENTOS : [];

/**
 * Equipe clínica.
 *
 * Só entra aqui quem tiver registro confirmado — CRO é dado regulado pelo CFO e
 * publicar número errado expõe a clínica. Os dados abaixo foram lidos da placa
 * da fachada. Campos opcionais ficam de fora do card quando ausentes.
 */
export type Profissional = {
  nome: string;
  registro: string;
  papel?: string;
  formacao?: string;
  especialidade?: string;
  /**
   * Vaga a preencher: renderiza em tom apagado, sem nome nem CRO inventado.
   */
  placeholder?: boolean;
  /**
   * ⚠️ PROFISSIONAL FICTÍCIO — apenas para visualizar o layout.
   *
   * Nome, especialidade, CRO e retrato são inventados. O rosto vem de um
   * gerador de faces (pessoa que não existe), justamente para não usar a
   * imagem de alguém real. O CRO segue o formato 00.00X, que nenhum registro
   * verdadeiro tem.
   *
   * SUBSTITUA POR DADOS REAIS ANTES DE DIVULGAR O SITE. Publicar dentista
   * inexistente numa clínica real induz o paciente a erro, e número de CRO é
   * dado regulado pelo CFO (Resolução 196/2019).
   */
  ficticio?: boolean;
  /**
   * Retrato recortado, em PNG ou WebP **com fundo transparente**.
   * Foto com fundo original quebra o efeito: a graça é a silhueta sobre a
   * forma verde, com a cabeça passando do topo. Sem foto, o card cai num
   * marcador neutro e o layout continua íntegro.
   */
  foto?: string;
};

/**
 * Quem aparece na grade "Nossa equipe" — inclui quem não é do conselho.
 *
 * É `Profissional` com o registro opcional, e não `Profissional` puro, porque a
 * recepção faz parte da equipe e não tem CRO. Afrouxar o campo no próprio
 * `Profissional` sairia caro: RESPONSAVEL_TECNICA é tipada com ele, e a linha
 * de responsável técnica do rodapé — exigida pela Resolução CFO 196/2019 —
 * passaria a poder ficar vazia sem o compilador reclamar. Assim o afrouxamento
 * fica contido na grade, que é o único lugar onde ele faz sentido.
 */
export type MembroEquipe = Omit<Profissional, "registro"> & {
  /** Ausente em quem não é do conselho: o card omite o bloco "Registro". */
  registro?: string;
  /**
   * De qual conselho é o `registro`. Ausente vale CRO, que é o de quase toda a
   * equipe. Existe porque o site promete "dentistas com registro no CRO" — na
   * contagem do topo, na pilha de rostos e na landing — e uma fisioterapeuta
   * com CREFITO não pode entrar nessa conta só por ter registro.
   */
  conselho?: "CRO" | "CREFITO";
};

/** Dentista é quem tem registro no CRO. Ter registro em outro conselho não basta. */
export const ehDentista = (pessoa: MembroEquipe) =>
  Boolean(pessoa.registro) && (pessoa.conselho ?? "CRO") === "CRO";

/**
 * A responsável técnica da clínica.
 *
 * Fica **fora** de EQUIPE de propósito. A linha "Responsável técnica" do rodapé
 * sai nas 9 rotas por exigência da Resolução CFO 196/2019, e antes ela lia
 * EQUIPE[0] — ou seja, dependia de a pessoa certa ser a primeira da lista.
 * Bastou tirá-la da seção de equipe para essa linha passar a publicar o CRO
 * inventado do primeiro dentista fictício. Agora a fonte é explícita e a lista
 * da equipe pode mudar à vontade sem tocar num dado regulado.
 *
 * Também alimenta o card dela no bloco de história.
 */
export const RESPONSAVEL_TECNICA: Profissional = {
  /**
   * Nome completo, como a clínica confirmou. Chegou a ficar só "Pelisser
   * Barbosa" por um tempo, e voltou ao completo — que é também o que a linha de
   * responsável técnica do rodapé pede, por ser identificação exigida pela
   * Resolução CFO 196/2019.
   *
   * O texto dela tinha chegado como "Pelissari"; prevaleceu a grafia da clínica.
   */
  nome: "Dra. Juliana Pelisser Barbosa",
  /**
   * ✅ CONFERIDO PELA CLÍNICA em 14/08/2026.
   *
   * O campo já esteve como "78.159". A placa da fachada dizia "Responsável
   * Técnico CROSP 75.159" — lida com ampliação de 8x na foto original
   * (jp-clinica-odontologica-6.jpg) — e a clínica confirmou esse número.
   * As duas fontes batem, então o aviso de conferência saiu daqui.
   */
  registro: "CROSP 75.159",
  /**
   * Os três papéis na mesma linha porque os três valem: gestão e fundação,
   * informados pela clínica, e a responsabilidade técnica, que é o vínculo
   * regulado e sai também no rodapé de todas as rotas.
   */
  papel: "Gestora, fundadora e responsável técnica",
  foto: fotoJuliana,
};

/**
 * Quem aparece na seção "Nossa equipe".
 *
 * A responsável técnica não está aqui — ela tem apresentação própria no bloco
 * de história, e a clínica preferiu não repeti-la nesta grade.
 *
 * O tipo é MembroEquipe, e não Profissional, para a lista poder receber quem
 * não é do conselho — recepção, por exemplo — sem afrouxar o registro de
 * Profissional, que alimenta a linha regulada do rodapé.
 *
 * QUEM SAI DA CLÍNICA SAI DESTA LISTA, E A FOTO SAI DE src/assets. Esconder na
 * exibição não basta: enquanto a foto for importada aqui, o bundler a publica
 * em /assets/ e o nome segue no JavaScript servido, mesmo sem card na tela. Foi
 * o que aconteceu entre 13/09 e 18/09/2026 com duas pessoas que tinham saído.
 */
export const EQUIPE: MembroEquipe[] = [
  /**
   * ⚠️ ESTA LISTA ESTÁ NO AR. Todo mundo aqui aparece na home e é gente real.
   *
   * Se precisar voltar a usar entrada fictícia para ver layout, tire a seção
   * da home junto (src/routes/index.tsx) — o componente publica o que
   * estiver aqui, sem checar.
   *
   * Todas as pessoas abaixo são reais: as fotos vieram da clínica em
   * 07/09/2026 e os retratos foram recortados do original, no mesmo
   * enquadramento de cabeça (rosto ocupando ~63% da altura do quadro).
   *
   * Os registros foram informados pela clínica em 07/09/2026 e estão abaixo,
   * cada um com o número cru ao lado. Todos os retratos chegaram.
   *
   * O que ainda falta é cosmético: o sobrenome da Dra. Ana Beatriz, que não
   * veio e não aparece no crachá.
   *
   * O formato "CROSP 000.000" acompanha o da responsável técnica, que já
   * estava no site. As carteiras e os avisos da clínica trazem o número sem
   * ponto ("SP-177801") — o ponto é só de exibição.
   *
   * Os cinco dentistas fictícios que ocupavam esta lista (CRO-SP 00.001 a
   * 00.005, retratos de IA) saíram daqui. Os arquivos deles continuam em
   * public/images/equipe/ e podem ser apagados.
   */
  {
    /**
     * Crachá: "Dra Ana Beatriz — Coordenadora". O sobrenome não aparece nele
     * nem foi informado. É a mesma Ana Beatriz citada por nome numa das
     * avaliações reais do Google em DEPOIMENTOS.
     */
    nome: "Dra. Ana Beatriz",
    /** Informado pela clínica em 07/09/2026 como "CRO SP-177801". */
    registro: "CROSP 177.801",
    papel: "Coordenadora e cirurgiã-dentista",
    foto: fotoAnaBeatriz,
  },
  {
    /**
     * Nome completo confirmado pela clínica em 07/09/2026. A foto dele não
     * tem crachá, então o nome não tem segunda fonte como o dos outros.
     *
     * ✅ CONFERIDO — o aviso que ficava aqui está encerrado.
     *
     * 75.157 fica a dois dígitos do 75.159 da Dra. Juliana, e dois números
     * quase iguais na mesma página é onde um dígito trocado passa
     * despercebido — os dois saem publicados, ele neste card e ela no rodapé
     * das 9 rotas. Por isso a dúvida ficou aberta desde 07/09/2026, quando o
     * número chegou como "CRO sp-75157".
     *
     * Em 15/09/2026 a clínica reconfirmou os dois na mesma frase: "Hugo
     * Leonardo CROSP 75157, Juliana Pelisser CROSP 75159". Duas informações
     * independentes, com um mês de distância, batendo. É a confirmação que
     * faltava.
     */
    nome: "Dr. Hugo Leonardo",
    registro: "CROSP 75.157",
    /**
     * "Atua em", e não "especialista": a especialidade registrada no CRO não
     * foi conferida (a consulta pública do CFO/CROSP pede CAPTCHA). Só trocar
     * por "especialista em ortodontia" com o registro de especialidade em mãos
     * (Resolução CFO 196/2019; prompt de 04/12/2026, item 2.5).
     *
     * Em 04/12/2026 o Felipe confirmou no chat que as áreas exibidas estão
     * corretas. Continua "atua em": confirmar a área não é ter o registro de
     * especialidade em mãos.
     */
    papel: "Cirurgião-dentista · atua em ortodontia",
    foto: fotoHugo,
  },
  {
    /**
     * Entrou em 16/11/2026, enviado pelo Felipe: retrato com fundo cinza
     * (recortado para o fundo transparente dos demais, no mesmo enquadramento)
     * e a assinatura dele numa arte de tratamento — "Dr. Leonardo Aversa,
     * Cirurgião Dentista, CROSP - 168921". Sem carteira do CRO para conferir o
     * número. A especialidade não foi informada, por isso o papel é o da
     * própria assinatura.
     */
    nome: "Dr. Leonardo Aversa",
    registro: "CROSP 168.921",
    papel: "Cirurgião-dentista",
    foto: fotoLeonardoAversa,
  },
  {
    /**
     * Entrou em 20/11/2026, enviada pelo Felipe com os dados: "Daniela Morello
     * Braga, Cro 97740, Cirurgia - Implante". Retrato com fundo branco,
     * recortado para o fundo transparente dos demais, no mesmo enquadramento.
     *
     * O estado do CRO não veio escrito; ficou CROSP porque a clínica é em São
     * Paulo, onde a inscrição é obrigatória para atender, e todos os registros
     * desta lista são do CROSP. Sem carteira do CRO para conferir o número.
     * O tratamento (Dr./Dra.) e a categoria do registro não foram informados,
     * por isso o nome vai sem título e o papel diz só a área. "Atua em" pelo
     * mesmo motivo do Dr. Hugo: a especialidade não foi conferida no CRO
     * (prompt de 04/12/2026, item 2.5).
     *
     * Em 04/12/2026 o Felipe confirmou no chat que a área exibida está correta.
     * O site mantém "atua em".
     */
    nome: "Daniela Morello Braga",
    registro: "CROSP 97.740",
    papel: "Atua em cirurgia e implante",
    foto: fotoDanielaMorelloBraga,
  },
  {
    /**
     * Entrou em 17/11/2026, enviada pelo Felipe com os dados: "Dra. Natália
     * Lopes, CREFITO-3 259428 F — Distúrbios de ATM, Ortopedia Esportiva,
     * Osteopatia". Retrato com fundo branco, recortado para o fundo
     * transparente dos demais, no mesmo enquadramento.
     *
     * É fisioterapeuta (CREFITO), não dentista: `conselho` a deixa fora da
     * contagem "dentistas com registro no CRO". Na seção da equipe ela entra na
     * grade, depois dos dentistas (pedido do Felipe), com função,
     * especialidades e o registro dela — e o título da grade fala em
     * "registro", não em "dentistas".
     */
    nome: "Dra. Natália Lopes",
    registro: "CREFITO-3 259428-F",
    conselho: "CREFITO",
    /** Fisioterapeuta (CREFITO), não dentista: o papel diz isso por extenso. */
    papel: "Fisioterapeuta (não é cirurgiã-dentista)",
    especialidade: "Atua em distúrbios de ATM, ortopedia esportiva e osteopatia",
    foto: fotoNataliaLopes,
  },
  {
    // Felipe informou o nome, o CRO e as áreas de atuação em 12/12/2026.
    // O kit do Instagram usa os índices existentes, por isso Amanda entra ao final.
    nome: "Amanda",
    registro: "CROSP 169.185",
    papel: "Atua em ortodontia e clínica geral",
    foto: fotoAmanda,
  },
];

export const whatsappLink = (mensagem: string) =>
  `${CLINICA.whatsappHref}?text=${encodeURIComponent(mensagem)}`;

/**
 * O MENU DO TOPO — cinco itens, e o corte é a decisão.
 *
 * Eram dez: Início, A Clínica, Nossa História, Equipe, Tratamentos, Depoimentos,
 * Estrutura, FAQ, Contato e Carreiras. Dez itens não são uma navegação, são um
 * índice — e num notebook eles disputavam a barra com o logo, o telefone e o
 * botão de agendar, que é o que a pessoa veio fazer.
 *
 * O que saiu e por quê:
 * - "Início" era o logo repetido: a marca já leva para /#inicio.
 * - "Nossa História", "Estrutura" e "FAQ" continuam na página, e continuam no
 *   rodapé. Deixaram de competir no topo porque ninguém chega num site de
 *   dentista procurando a estrutura antes de saber se atendem o que ele tem.
 * - "Carreiras" foi para o rodapé porque é outro público: o site vende a
 *   clínica para pacientes, a página de vagas vende a clínica para candidatos.
 *   Quem procura emprego chega pelo Google ou por um link no WhatsApp, não
 *   rolando a home.
 *
 * "Depoimentos" virou "Avaliações" para casar com o título da própria seção,
 * que já era esse. O `href` continua `#depoimentos`: o id é contrato com links
 * antigos que já circulam por aí.
 */
export const NAV = [
  { label: "A Clínica", href: "/#clinica" },
  /* Desde 04/12/2026 leva ao índice /tratamentos (página indexável com os oito
     tratamentos), e não mais à âncora da home. */
  { label: "Tratamentos", href: "/tratamentos" },
  { label: "Equipe", href: "/#equipe" },
  { label: "Avaliações", href: "/#depoimentos" },
  { label: "Contato", href: "/#fale" },
  /* Carreiras voltou ao topo a pedido da clínica, em 11/09/2026. É a única
     entrada do menu que não é âncora da home: o portal de vagas é página
     própria, com URL indexável. Seis itens ainda cabem folgados na barra --
     medido: a faixa do menu ocupa 377px dos 865px disponíveis em 1440. */
  { label: "Carreiras", href: "/carreiras" },
];

/**
 * O MAPA DO RODAPÉ — completo, porque rodapé é onde mapa mora.
 *
 * O topo escolhe, o rodapé lista: quem rolou o site inteiro e chegou aqui já
 * sabe o que procura, e para essa pessoa o custo de um item a mais é zero.
 * É também o que impede o corte do menu de virar perda de acesso — nenhuma
 * seção ficou sem link, só mudou de andar.
 */
export const NAV_RODAPE = [
  { label: "Início", href: "/#inicio" },
  { label: "A Clínica", href: "/#clinica" },
  { label: "Nossa História", href: "/#historia" },
  { label: "Equipe", href: "/#equipe" },
  { label: "Tratamentos", href: "/tratamentos" },
  /* As duas seções novas de 15/09/2026. Entram aqui e não no topo: o menu está
     em seis itens por decisão registrada acima, e o rodapé é justamente o que
     impede esse corte de virar seção sem link. */
  { label: "Convênios", href: "/#convenios" },
  { label: "Atendimento", href: "/#atendimento" },
  { label: "Avaliações", href: "/#depoimentos" },
  { label: "Estrutura", href: "/#estrutura" },
  { label: "FAQ", href: "/#faq" },
  { label: "Dúvidas de saúde bucal", href: "/conteudo" },
  /* Página própria de localização (SEOL-01): endereço, referências e rota. */
  { label: "Como chegar", href: "/como-chegar" },
  /* Horário e contato para urgência, só fato operacional (04/12/2026). */
  { label: "Urgência odontológica", href: "/urgencia-odontologica" },
  /* História, equipe, RT e a frase da JP Odonto (04/12/2026). */
  { label: "Sobre a clínica", href: "/sobre" },
  { label: "Contato", href: "/#fale" },
  { label: "Carreiras", href: "/carreiras" },
];

export type Tratamento = {
  slug: string;
  titulo: string;
  short: string;
  /**
   * A segunda linha do H1, que fecha a frase começada por `short`.
   *
   * Existe porque antes era literal no componente: as oito páginas abriam com
   * "<nome> com propósito." — o mesmo substantivo abstrato colado em oito
   * procedimentos diferentes. Isso não diz o que o paciente ganha, repete
   * padrão em oito páginas que deveriam ser distintas, e é exatamente o tipo de
   * frase que se escreve quando não se sabe o que dizer.
   *
   * Cada fecho sai do que aquele tratamento de fato é, e nada promete
   * resultado. `short` continua na primeira linha porque é o termo que a
   * pessoa busca.
   */
  headline: string;
  desc: string;
  icone: string;
  kicker: string;
  manifesto: string;
  paraQuem: string[];
  beneficios: string[];
  etapas: { n: string; titulo: string; texto: string }[];
  faq: { q: string; a: string }[];
  destaque: string;
};

export const TRATAMENTOS: Tratamento[] = [
  {
    slug: "limpeza-profilaxia",
    titulo: "Limpeza e profilaxia",
    short: "Limpeza",
    headline: "para manter a prevenção em dia.",
    desc: "Remoção de placa e tártaro, com orientação de higiene e acompanhamento preventivo individualizado.",
    icone: "sparkles",
    kicker: "Prevenção que começa no básico bem feito.",
    manifesto:
      "Saúde bucal também é rotina. A limpeza profissional entra como parte de um acompanhamento pensado para preservar dentes e gengiva ao longo do tempo.",
    paraQuem: [
      "Quem quer manter a prevenção em dia",
      "Pacientes com acúmulo de placa ou tártaro",
      "Quem precisa revisar hábitos de higiene",
    ],
    beneficios: [
      "Acompanhamento preventivo",
      "Orientação de higiene personalizada",
      "Avaliação de dentes e gengiva durante a consulta",
    ],
    etapas: [
      {
        n: "01",
        titulo: "Avaliação",
        texto: "A equipe examina dentes e gengiva e entende sua rotina de higiene.",
      },
      {
        n: "02",
        titulo: "Limpeza",
        texto: "A remoção de placa e tártaro é feita conforme a necessidade identificada.",
      },
      {
        n: "03",
        titulo: "Orientação",
        texto: "Você recebe recomendações práticas para o cuidado em casa.",
      },
      {
        n: "04",
        titulo: "Acompanhamento",
        texto: "O intervalo de retorno é definido de forma individual.",
      },
    ],
    faq: [
      {
        q: "Limpeza e remoção de tártaro são a mesma coisa?",
        a: "Podem fazer parte da mesma consulta, mas a conduta depende do que for identificado na avaliação.",
      },
      {
        q: "Qual é o intervalo ideal?",
        a: "Não existe um intervalo único para todas as pessoas. A periodicidade é definida de acordo com o seu caso.",
      },
      {
        q: "A limpeza desgasta o dente?",
        a: "Não, esse não é o objetivo da limpeza. Ela remove placa e tártaro que ficam sobre os dentes e perto da gengiva. Se você sentir sensibilidade durante o atendimento, avise a equipe. A conduta é adaptada ao que for visto na avaliação dos seus dentes e da sua gengiva.",
      },
      {
        q: "Minha gengiva sangra ao escovar. Posso fazer a limpeza?",
        a: "O sangramento ao escovar pode ser sinal de inflamação na gengiva, muitas vezes ligada ao acúmulo de placa. A avaliação mostra se basta uma limpeza ou se é preciso outro cuidado. Continue escovando e usando fio dental e procure a clínica para avaliar o seu caso.",
      },
      {
        q: "Escovar bem em casa substitui a limpeza profissional?",
        a: "Não substitui. Escovação e fio dental removem a placa no dia a dia. Já o tártaro, que é a placa endurecida, só sai com limpeza feita por profissional. Por isso os dois cuidados se somam: o de casa mantém a rotina e o da clínica revisa o que a escova não alcança.",
      },
      {
        q: "Preciso me preparar para a consulta de limpeza?",
        a: "Em geral, basta escovar os dentes antes e contar à equipe sobre doenças, remédios em uso e incômodos, como sensibilidade ou sangramento na gengiva. Essas informações ajudam a avaliar dentes e gengiva com segurança e a adaptar a limpeza ao seu caso.",
      },
    ],
    destaque: "Cuidar antes de incomodar.",
  },
  {
    slug: "clareamento-dental",
    titulo: "Clareamento dental",
    short: "Clareamento",
    headline: "no tom que combina com você.",
    desc: "Protocolos de clareamento indicados após avaliação, respeitando as características e a sensibilidade de cada paciente.",
    icone: "sun",
    kicker: "Estética com indicação, não com pressa.",
    manifesto:
      "Clarear o sorriso começa por entender a condição dos dentes e o que é possível no seu caso. A proposta é buscar naturalidade com acompanhamento profissional.",
    paraQuem: [
      "Quem deseja um sorriso visualmente mais claro",
      "Pacientes aptos após avaliação clínica",
      "Quem busca um plano estético acompanhado",
    ],
    beneficios: [
      "Planejamento individual",
      "Acompanhamento da evolução",
      "Orientações para antes, durante e depois",
    ],
    etapas: [
      {
        n: "01",
        titulo: "Avaliação",
        texto: "A condição dos dentes e gengiva é analisada antes de qualquer indicação.",
      },
      {
        n: "02",
        titulo: "Planejamento",
        texto: "A equipe define a abordagem adequada e explica o que esperar.",
      },
      {
        n: "03",
        titulo: "Clareamento",
        texto: "O protocolo é realizado de acordo com a indicação profissional.",
      },
      {
        n: "04",
        titulo: "Revisão",
        texto: "A evolução é acompanhada e os cuidados de manutenção são orientados.",
      },
    ],
    faq: [
      {
        q: "Todo mundo pode fazer clareamento?",
        a: "Não. A indicação depende da avaliação clínica, da saúde bucal e de características individuais.",
      },
      {
        q: "O clareamento funciona igual para todas as pessoas?",
        a: "Não. A resposta ao clareamento varia, por isso o planejamento é individualizado.",
      },
      {
        q: "O clareamento causa sensibilidade?",
        a: "Pode causar. Fontes de saúde citam sensibilidade a alimentos frios e doces e irritação na gengiva por um período curto. Por isso o dentista avalia dentes e gengiva antes e orienta como proteger a região. Se o incômodo continuar, fale com a equipe. Cada pessoa reage de um jeito.",
      },
      {
        q: "Clareamento funciona em coroa, faceta ou restauração?",
        a: "Não. O clareamento só muda a cor do dente natural. Restaurações, coroas e facetas não clareiam, então podem ficar com tom diferente do resto. Por isso o dentista examina a boca antes e explica se o clareamento faz sentido para o seu caso.",
      },
      {
        q: "O clareamento dura para sempre?",
        a: "Não. Fontes de saúde explicam que o efeito não é permanente e que hábitos como café, chá, vinho tinto e cigarro podem escurecer os dentes de novo. O dentista orienta os cuidados de manutenção e diz quando faz sentido reavaliar o caso.",
      },
    ],
    destaque: "Mais luz. Sem perder naturalidade.",
  },
  {
    slug: "restauracoes",
    titulo: "Restaurações",
    short: "Restaurações",
    headline: "para recuperar forma e função.",
    desc: "Recuperação de dentes comprometidos por cárie ou perda de estrutura, buscando função, forma e integração estética.",
    icone: "shield",
    kicker: "Reconstruir sem chamar atenção para a reconstrução.",
    manifesto:
      "Uma restauração bem planejada busca devolver ao dente o que foi perdido, respeitando função, formato e contexto do sorriso.",
    paraQuem: [
      "Pacientes com cárie",
      "Dentes com perda de estrutura",
      "Casos que precisam recuperar forma e função",
    ],
    beneficios: [
      "Recuperação da estrutura dental",
      "Busca por integração estética",
      "Planejamento de acordo com a extensão do caso",
    ],
    etapas: [
      {
        n: "01",
        titulo: "Diagnóstico",
        texto: "A equipe identifica a extensão do comprometimento do dente.",
      },
      {
        n: "02",
        titulo: "Planejamento",
        texto: "A conduta e o material são definidos conforme a indicação.",
      },
      {
        n: "03",
        titulo: "Restauração",
        texto: "A estrutura é reconstruída buscando função e formato adequados.",
      },
      {
        n: "04",
        titulo: "Ajustes",
        texto: "Mordida, acabamento e orientações são revisados ao final.",
      },
    ],
    faq: [
      {
        q: "Toda cárie precisa de restauração?",
        a: "A conduta depende da avaliação e do estágio da lesão. O profissional define a abordagem mais adequada.",
      },
      {
        q: "Restauração pode precisar ser trocada?",
        a: "Restaurações precisam de acompanhamento. A necessidade de reparo ou troca é avaliada caso a caso.",
      },
      {
        q: "Qual é a diferença entre restauração e coroa?",
        a: "Restauração recompõe uma parte do dente que se perdeu, geralmente por cárie ou fratura. A coroa cobre o dente inteiro e costuma ser considerada quando a perda de estrutura é maior. Só o exame mostra qual é a indicação em cada caso, e o dentista explica a escolha.",
      },
      {
        q: "A restauração pode ficar da cor do dente?",
        a: "Existem materiais restauradores da cor do dente e outros de cor diferente. A escolha depende do dente tratado, do tamanho da perda e da indicação do dentista. Na avaliação, a equipe explica as opções possíveis para o seu caso, com as vantagens e os limites de cada uma.",
      },
      {
        q: "O dente restaurado pode ter cárie de novo?",
        a: "O dente restaurado continua sujeito à cárie, inclusive nas bordas da restauração. Escovar com creme dental com flúor, limpar entre os dentes todos os dias e manter as consultas de revisão ajuda a acompanhar a restauração e a perceber problemas cedo.",
      },
      {
        q: "É normal sentir sensibilidade depois da restauração?",
        a: "Pode haver sensibilidade ao frio, ao calor ou ao mastigar depois do atendimento. Se ela continuar, ou se a mordida parecer alta, avise a clínica para revisar a restauração. Só a avaliação mostra a causa e define se é preciso algum ajuste.",
      },
    ],
    destaque: "Forma e função voltando a conversar.",
  },
  {
    slug: "implantes-dentarios",
    titulo: "Implantes dentários",
    short: "Implantes",
    headline: "para voltar a mastigar com tranquilidade.",
    desc: "Reabilitação de dentes ausentes com planejamento individual e acompanhamento profissional em cada etapa.",
    icone: "anchor",
    kicker: "Reabilitação é recuperar presença, função e confiança.",
    manifesto:
      "Perder um dente muda mais do que a imagem do sorriso. O planejamento com implantes considera estrutura, função e contexto clínico antes de definir o caminho.",
    paraQuem: [
      "Pessoas com um ou mais dentes ausentes",
      "Quem precisa discutir possibilidades de reabilitação",
      "Pacientes aptos após exames e avaliação",
    ],
    beneficios: [
      "Planejamento reabilitador individual",
      "Acompanhamento por etapas",
      "Foco em função e integração ao sorriso",
    ],
    etapas: [
      {
        n: "01",
        titulo: "Avaliação",
        texto: "Histórico, condição bucal e exames necessários são considerados no planejamento.",
      },
      {
        n: "02",
        titulo: "Plano",
        texto: "A equipe explica possibilidades, etapas e cuidados previstos para o caso.",
      },
      {
        n: "03",
        titulo: "Tratamento",
        texto: "O procedimento é realizado conforme a indicação e o planejamento profissional.",
      },
      {
        n: "04",
        titulo: "Reabilitação e manutenção",
        texto: "A fase protética e os retornos de acompanhamento completam o cuidado.",
      },
    ],
    /**
     * O FAQ MAIS LONGO DAS OITO PÁGINAS, e o motivo é comercial.
     *
     * Implante é o tratamento de maior ticket e o primeiro a receber tráfego
     * pago. Quem chega por anúncio traz perguntas específicas — falta um dente
     * só, uso prótese, tenho osso, quanto tempo leva — e cada uma respondida na
     * página é uma dúvida que não vira um "vou pensar".
     *
     * AS RESPOSTAS NÃO PROMETEM E NÃO DIAGNOSTICAM. Todas terminam onde a
     * Resolução CFO 196/2019 exige que terminem: na avaliação individual. É a
     * diferença entre informar e prescrever pela internet — e uma LP paga é
     * exatamente onde a tentação de prescrever aparece.
     *
     * Elas também alimentam o `FAQPage` do JSON-LD desta rota, sem cópia: o
     * mesmo array serve a tela e ao dado estruturado.
     */
    faq: [
      {
        q: "Implante serve para qualquer pessoa?",
        a: "Não necessariamente. A indicação depende de avaliação clínica, exames e condições individuais de saúde.",
      },
      {
        q: "Preciso fazer exames antes?",
        a: "Em muitos casos, exames de imagem e outras avaliações ajudam no planejamento. A equipe orienta o que é necessário.",
      },
      {
        q: "Falta só um dente. Ainda assim é caso de implante?",
        a: "Pode ser. Repor um dente isolado é uma das situações mais comuns, e a vantagem é não depender dos dentes vizinhos. A conduta é definida na avaliação.",
      },
      {
        q: "Quem usa prótese removível pode avaliar implantes?",
        a: "Sim, pode avaliar. Existem alternativas que usam implantes para dar mais estabilidade à prótese, e o que é possível depende do caso e das condições ósseas.",
      },
      {
        q: "Preciso ter osso suficiente?",
        a: "O volume ósseo é um dos fatores analisados. Quando ele não é suficiente, existem condutas para preparar a região — o que se aplica ao seu caso só o exame mostra.",
      },
      {
        q: "Quanto tempo leva o tratamento?",
        a: "Varia conforme o caso. O implante passa por um período de integração ao osso antes de receber a coroa, e esse prazo é individual. O cronograma é explicado no planejamento.",
      },
      {
        q: "Como funciona a avaliação?",
        a: "É uma consulta para examinar a região, conversar sobre o seu histórico e indicar quais exames ajudam no planejamento. A partir dela a equipe explica as possibilidades para o seu caso.",
      },
      {
        q: "Qual é a diferença entre implante e prótese?",
        a: "O implante é o pino colocado no osso do maxilar, que faz o papel de raiz. A prótese, como a coroa de um dente só, é a parte que substitui o dente visível e fica apoiada nele. São partes diferentes, que se completam no mesmo tratamento de reabilitação.",
      },
      {
        q: "Como o implante fica firme no osso?",
        a: "Depois que o implante é colocado, o osso cresce ao redor dele e o mantém no lugar. Esse processo se chama osseointegração e leva um tempo que varia de pessoa para pessoa. A equipe define, caso a caso, o momento certo de colocar a parte protética.",
      },
      {
        q: "Diabetes ou cigarro impedem o implante?",
        a: "Doenças crônicas, como diabetes, e o uso de tabaco podem atrapalhar a cicatrização. Isso não define sozinho se o implante é possível. Avise a equipe sobre seu histórico de saúde e hábitos, pois a indicação é feita caso a caso, às vezes com apoio do seu médico.",
      },
      {
        q: "O implante precisa de cuidados e retornos depois de pronto?",
        a: "Sim. O implante precisa de higiene cuidadosa, com escovação e limpeza entre os dentes e ao redor da prótese, como a equipe orientar. Os retornos permitem revisar a gengiva, a mordida e a prótese. Cada caso pede cuidados específicos, explicados no acompanhamento.",
      },
      {
        q: "Onde fica a clínica?",
        a: `A ${CLINICA.nome} fica na ${CLINICA.local.logradouro} — ${CLINICA.local.bairro}, região da ${HISTORIA.regiaoAtual}, em ${CLINICA.local.cidade}. Atendemos ${CLINICA.horario.toLowerCase()}.`,
      },
    ],
    destaque: "Um plano para voltar a sorrir com estrutura.",
  },
  {
    slug: "proteses-dentarias",
    titulo: "Próteses dentárias",
    short: "Próteses",
    headline: "planejadas caso a caso.",
    desc: "Soluções protéticas fixas ou removíveis planejadas para apoiar mastigação, conforto e harmonia do sorriso.",
    icone: "layers",
    kicker: "Reabilitar é devolver possibilidades ao dia a dia.",
    manifesto:
      "Próteses são parte de um projeto de reabilitação. Cada caso pede uma solução compatível com as condições clínicas, a função e as prioridades do paciente.",
    paraQuem: [
      "Quem perdeu um ou mais dentes",
      "Pacientes que precisam revisar uma prótese existente",
      "Quem busca recuperar função mastigatória",
    ],
    beneficios: [
      "Planejamento individual",
      "Opções fixas ou removíveis conforme indicação",
      "Acompanhamento de adaptação e manutenção",
    ],
    etapas: [
      {
        n: "01",
        titulo: "Avaliação",
        texto: "A condição bucal e a necessidade de reabilitação são analisadas.",
      },
      {
        n: "02",
        titulo: "Escolha da solução",
        texto: "As possibilidades adequadas ao caso são apresentadas com clareza.",
      },
      {
        n: "03",
        titulo: "Confecção e provas",
        texto: "A adaptação, forma e função são conferidas ao longo do processo.",
      },
      {
        n: "04",
        titulo: "Entrega e retorno",
        texto: "A equipe orienta higiene, adaptação e acompanhamento.",
      },
    ],
    faq: [
      {
        q: "Existe só um tipo de prótese?",
        a: "Não. Há diferentes soluções protéticas, e a escolha depende da avaliação e das condições de cada caso.",
      },
      {
        q: "Prótese precisa de manutenção?",
        a: "Sim. O acompanhamento ajuda a revisar adaptação, higiene e condições dos tecidos de suporte.",
      },
      {
        q: "Qual é a diferença entre prótese fixa e removível?",
        a: "A prótese fixa fica presa a dentes ou a implantes e não é retirada pelo paciente. A removível é colocada e tirada da boca, por exemplo para a limpeza. A escolha depende de quantos dentes faltam, da saúde dos dentes e da gengiva e das prioridades de cada pessoa.",
      },
      {
        q: "Como limpar a prótese?",
        a: "A prótese removível costuma ser limpa fora da boca, com escova macia e o produto indicado pelo dentista. Gengiva, língua e dentes que restam também precisam de escovação. A fixa pede higiene entre os dentes e sob a peça, com fio ou escova indicados pela equipe.",
      },
      {
        q: "É normal a prótese incomodar no começo?",
        a: "É comum haver um período de adaptação, com sensação de peça estranha e mudança ao falar e mastigar. Se algum ponto machucar, avise a clínica para que seja ajustado. Não lixe nem tente corrigir a prótese por conta própria, pois isso pode piorar o encaixe.",
      },
      {
        q: "Minha prótese antiga está frouxa. Dá para revisar?",
        a: "Com o tempo a boca muda, e uma prótese antiga pode ficar frouxa, machucar ou dificultar a mastigação. Esses sinais merecem avaliação. Conforme o caso, a equipe pode indicar ajuste, reparo ou uma nova prótese, depois de examinar a prótese e os tecidos da boca.",
      },
    ],
    destaque: "Conforto para voltar ao que importa.",
  },
  {
    slug: "ortodontia",
    titulo: "Aparelhos e ortodontia",
    short: "Ortodontia",
    headline: "é alinhar também a mordida.",
    desc: "Alinhamento dos dentes e acompanhamento da mordida por meio de planejamento ortodôntico individualizado.",
    icone: "align",
    kicker: "Mover dentes exige direção.",
    manifesto:
      "A JP oferece aparelhos ortodônticos e alinhadores transparentes Invisalign. A Dra. Amanda atua em ortodontia na clínica. Na avaliação, o dentista examina os dentes e a mordida para conversar com você sobre as opções indicadas para o seu caso.",
    paraQuem: [
      "Quem deseja avaliar alinhamento dentário",
      "Pacientes com alterações de mordida",
      "Crianças, adolescentes ou adultos com indicação ortodôntica",
    ],
    beneficios: [
      "Planejamento de movimentação",
      "Acompanhamento periódico",
      "Avaliação funcional e estética do sorriso",
    ],
    etapas: [
      {
        n: "01",
        titulo: "Avaliação",
        texto: "A posição dos dentes, mordida e objetivos são analisados.",
      },
      {
        n: "02",
        titulo: "Documentação",
        texto: "Quando indicada, a documentação ajuda a estruturar o planejamento.",
      },
      {
        n: "03",
        titulo: "Tratamento",
        texto: "O aparelho e a estratégia são definidos de acordo com o diagnóstico.",
      },
      {
        n: "04",
        titulo: "Acompanhamento",
        texto: "As consultas periódicas permitem revisar a evolução e ajustar o plano.",
      },
    ],
    faq: [
      {
        q: "Adulto pode usar aparelho?",
        a: "Sim, quando há indicação. A possibilidade e o tipo de tratamento são definidos após avaliação.",
      },
      {
        q: "Quanto tempo dura?",
        a: "O tempo varia conforme o diagnóstico, o objetivo e a resposta individual ao tratamento.",
      },
      {
        q: "Com que idade a criança deve ser avaliada?",
        a: "Alterações de mordida costumam ficar visíveis entre 6 e 12 anos, e o tratamento muitas vezes começa entre 8 e 14, segundo a ADA. Cada criança tem seu ritmo. A avaliação com o dentista mostra se já é hora de tratar ou só de acompanhar.",
      },
      {
        q: "Preciso usar contenção depois de tirar o aparelho?",
        a: "Em geral, sim. A contenção é um dispositivo que ajuda a manter os dentes na nova posição, porque eles podem voltar a se mover. O dentista explica qual tipo usar e por quanto tempo, de acordo com o seu caso.",
      },
      {
        q: "Aparelho incomoda?",
        a: "Nos primeiros dias, os dentes podem ficar doloridos e a pessoa pode precisar de comida mais macia. Isso costuma diminuir com o tempo. Se a dor durar mais do que o esperado ou o aparelho machucar ou quebrar, procure a clínica para avaliar.",
      },
      {
        q: "Como cuidar dos dentes com aparelho?",
        a: "A higiene pede mais atenção: escovar com pasta com flúor, limpar entre os dentes e em volta do aparelho e manter as consultas. Alimentos duros ou pegajosos podem quebrar o aparelho, e muito açúcar favorece cárie. O dentista dá orientações para o seu caso.",
      },
    ],
    destaque: "Um movimento por vez. Um plano inteiro por trás.",
  },
  {
    slug: "odontopediatria",
    titulo: "Odontopediatria",
    short: "Odontopediatria",
    headline: "no tempo de cada criança.",
    desc: "Cuidado odontológico para crianças com linguagem simples, acolhimento e construção gradual de confiança.",
    icone: "heart",
    kicker: "O primeiro vínculo com o dentista pode ser uma boa memória.",
    manifesto:
      "Cuidar de criança também é cuidar da experiência. A consulta respeita o tempo, a curiosidade e a adaptação de cada pequeno paciente.",
    paraQuem: [
      "Bebês e crianças",
      "Famílias que querem iniciar prevenção cedo",
      "Crianças que precisam construir confiança no ambiente odontológico",
    ],
    beneficios: [
      "Abordagem acolhedora",
      "Orientação para responsáveis",
      "Foco em prevenção e hábitos desde cedo",
    ],
    etapas: [
      {
        n: "01",
        titulo: "Acolhimento",
        texto: "A criança conhece o ambiente e a equipe de forma gradual.",
      },
      {
        n: "02",
        titulo: "Avaliação",
        texto: "A saúde bucal, hábitos e fase de desenvolvimento são observados.",
      },
      {
        n: "03",
        titulo: "Orientação",
        texto: "Responsáveis recebem orientações práticas para a rotina da criança.",
      },
      {
        n: "04",
        titulo: "Acompanhamento",
        texto: "Os retornos ajudam a manter prevenção e familiaridade com o cuidado.",
      },
    ],
    faq: [
      {
        q: "Quando levar a criança ao dentista?",
        a: "A avaliação precoce pode ajudar os responsáveis com higiene, hábitos e prevenção. A equipe orienta de acordo com a fase da criança.",
      },
      {
        q: "E se a criança tiver medo?",
        a: "A adaptação pode ser gradual. O atendimento busca respeitar o tempo da criança e construir confiança.",
      },
      {
        q: "Dente de leite precisa de cuidado se vai cair?",
        a: "Sim. Os dentes de leite ajudam a mastigar, a falar e a guardar espaço para os dentes permanentes. Cárie neles pode causar dor e afetar os dentes que vêm depois. Por isso a higiene e as consultas de rotina importam desde cedo.",
      },
      {
        q: "Quando começar a escovar os dentes do bebê?",
        a: "Assim que o primeiro dente aparecer, em geral por volta dos 6 meses. Os responsáveis escovam com escova macia e uma quantidade muito pequena de pasta com flúor, do tamanho de um grão de arroz. A equipe mostra como fazer na consulta.",
      },
      {
        q: "Chupeta e chupar o dedo prejudicam os dentes?",
        a: "Podem afetar a posição dos dentes quando o hábito é intenso ou continua por muito tempo. Muitas crianças abandonam por volta de 2 a 4 anos. Se notar mudanças nos dentes ou tiver dúvida, converse com o dentista, que orienta como ajudar a criança.",
      },
    ],
    destaque: "Pequenos sorrisos. Grandes memórias.",
  },
  {
    slug: "harmonizacao-orofacial",
    titulo: "Harmonização orofacial",
    short: "Harmonização",
    headline: "na medida do seu rosto.",
    desc: "Botox, preenchimento e skinbooster quando indicados, sempre mediante avaliação profissional e planejamento individual.",
    icone: "wand",
    kicker: "Estética facial sem apagar quem você é.",
    manifesto:
      "Procedimentos faciais devem começar por indicação, proporção e contexto. O objetivo é construir um plano coerente com a anatomia e as expectativas do paciente.",
    paraQuem: [
      "Quem deseja discutir estética facial com um profissional",
      "Pacientes aptos após avaliação",
      "Quem busca um plano individual para botox, preenchimento ou skinbooster",
    ],
    beneficios: [
      "Avaliação individual",
      "Planejamento por objetivos",
      "Indicação responsável de procedimentos",
    ],
    etapas: [
      {
        n: "01",
        titulo: "Conversa",
        texto: "Objetivos, histórico e expectativas são discutidos sem pressa.",
      },
      {
        n: "02",
        titulo: "Avaliação facial",
        texto: "O profissional analisa proporções e indicações possíveis para o caso.",
      },
      {
        n: "03",
        titulo: "Plano",
        texto: "Procedimentos e prioridades são definidos apenas quando indicados.",
      },
      {
        n: "04",
        titulo: "Acompanhamento",
        texto: "A evolução é revisada e novas condutas dependem da necessidade clínica.",
      },
    ],
    faq: [
      {
        q: "Vocês fazem botox e preenchimento?",
        a: "Esses procedimentos aparecem entre os serviços divulgados pela clínica e são realizados somente mediante avaliação e indicação profissional.",
      },
      {
        q: "Posso escolher um procedimento pela internet?",
        a: "O site ajuda a entender possibilidades, mas a indicação só pode ser definida após avaliação profissional.",
      },
      {
        q: "Quem pode fazer harmonização orofacial?",
        a: "Deve ser um profissional habilitado, com registro ativo no conselho da categoria. A Resolução CFO 198/2019 reconhece a harmonização orofacial como especialidade odontológica e trata da formação. Pergunte sobre a formação do profissional e confira o registro dele no CROSP antes de decidir.",
      },
      {
        q: "Harmonização orofacial tem riscos?",
        a: "Sim. Todo procedimento estético tem riscos, inclusive os injetáveis, e pode causar complicações se não for bem indicado ou bem feito. O resultado também pode não ser o esperado. Por isso é importante perguntar sobre os produtos usados e o que pode dar errado.",
      },
      {
        q: "O que perguntar antes de fazer um procedimento facial?",
        a: "Pergunte por que está indicado, quais produtos serão usados, quais os riscos e como é o acompanhamento depois. Pesquise o profissional e tenha cuidado com propaganda em redes sociais, pois influenciadores costumam ser pagos para divulgar. Anote as dúvidas e leve para a consulta.",
      },
      {
        q: "Preciso decidir na primeira consulta?",
        a: "Não. A primeira conversa serve para avaliação, esclarecer dúvidas e entender se há indicação. Fontes de saúde recomendam tomar tempo para decidir e pensar com calma antes de fazer qualquer procedimento estético. Não há obrigação de fechar nada no mesmo dia.",
      },
    ],
    destaque: "Sutileza é parte do plano.",
  },
];

/* ===========================================================================
   O QUE A CLÍNICA RESPONDEU EM 15/09/2026

   Tudo daqui até `FAQ` veio de uma conversa da Dra. Juliana com o Felipe nessa
   data, respondendo a um questionário. São dados que o site NUNCA teve: não
   havia uma linha sobre convênio, acessibilidade, sedação ou ponto de
   referência em nenhuma das 12 rotas.

   Por que eles moram aqui e não no componente que os desenha: é a mesma regra
   que vale para `CLINICA` e `AVALIACOES` — dado de clínica é o que mais muda e
   o que mais aparece em vários lugares ao mesmo tempo. Convênio entra e sai de
   credenciamento, e quando isso acontecer a pessoa que atualizar o site precisa
   achar UM lugar, não seis.
   =========================================================================== */

/**
 * Lista em português, com "e" antes do último item.
 *
 * Existe porque a mesma enumeração aparece na seção de convênios, na resposta
 * da FAQ e no texto que o buscador lê do JSON-LD. Escrita à mão nos três,
 * bastaria a clínica descredenciar uma operadora para o site passar a dar duas
 * respostas diferentes para a mesma pergunta.
 */
export function listaPorExtenso(itens: readonly string[]): string {
  const ultimo = itens.at(-1);
  if (ultimo === undefined) return "";
  if (itens.length === 1) return ultimo;
  return `${itens.slice(0, -1).join(", ")} e ${ultimo}`;
}

export type Convenio = {
  /** O nome como a clínica escreveu. Não "corrigir" para o nome comercial do
   *  produto odontológico sem confirmar: "Bradesco" e "Bradesco Dental" são
   *  credenciamentos diferentes, e quem sabe qual é o certo é a clínica. */
  nome: string;
  /**
   * Base do arquivo de logo, sem extensão.
   *
   * NENHUM ARQUIVO EXISTE AINDA, e isso é de propósito.
   *
   * Logo de operadora é marca registrada de terceiro. A clínica é credenciada,
   * o que normalmente dá direito de uso — mas quem autoriza é cada operadora, e
   * o material certo é o kit de marca que elas entregam ao credenciado. Baixar
   * um PNG do Google Imagens resolveria a tela de hoje e criaria um problema
   * jurídico que ninguém está olhando.
   *
   * Enquanto o arquivo não chega, `ConveniosSection` desenha uma placa
   * tipográfica com o nome — que informa a mesma coisa e não usa marca de
   * ninguém. Assim que um arquivo cair em `src/assets/convenios/<slug>.svg`
   * (ou .png/.webp), ele aparece sozinho no lugar da placa: o componente varre
   * a pasta.
   */
  slug: string;
};

/**
 * Os convênios atendidos, na ordem em que a clínica os citou.
 *
 * Antes desta lista o site fugia da pergunta. A FAQ respondia que as condições
 * podem mudar e mandava consultar a equipe pelo WhatsApp — o que é verdade e é
 * inútil: quem tem plano quer saber ANTES de puxar conversa se vale a pena
 * puxar conversa, e a clínica perdia o contato de gente que já era credenciada
 * nela sem saber.
 */
export const CONVENIOS: Convenio[] = [
  { nome: "SulAmérica", slug: "sulamerica" },
  { nome: "Porto Seguro", slug: "porto-seguro" },
  { nome: "Bradesco", slug: "bradesco" },
  { nome: "OdontoPrev", slug: "odontoprev" },
  { nome: "Dental Par", slug: "dental-par" },
  { nome: "Rede Brazil Dental", slug: "rede-brazil-dental" },
];

/** "SulAmérica, Porto Seguro, … e Rede Brazil Dental" — fonte única do texto. */
export const CONVENIOS_POR_EXTENSO = listaPorExtenso(CONVENIOS.map((c) => c.nome));

/**
 * Os convênios publicados no SITE: `CONVENIOS` (o que o CRC também usa) e os
 * dois acrescentados em 16/09/2026. A extensão é só do site: o CRC continua
 * com `CONVENIOS` até a clínica confirmar a mudança operacional. Tudo o que o
 * site mostra (seção, landings, formulário, FAQ da página e JSON-LD) lê
 * daqui, para a página nunca dizer 8 num lugar e 6 no outro.
 */
export const CONVENIOS_SITE: readonly Convenio[] = [
  ...CONVENIOS,
  { nome: "Sempre Odonto", slug: "sempre-odonto" },
  { nome: "Odonto Empresas", slug: "odonto-empresas" },
];

/** "SulAmérica, Porto Seguro, … e Odonto Empresas". */
export const CONVENIOS_SITE_POR_EXTENSO = listaPorExtenso(CONVENIOS_SITE.map((c) => c.nome));

/**
 * Formas de pagamento.
 *
 * ============================================================================
 *  POR QUE OS MÚLTIPLOS NÃO VÃO AO AR.
 *
 *  A clínica informou as condições exatas: 6x sem juros ou até 24x com juros no
 *  cartão, boleto mediante consulta, e parcelamento direto com ela. É uma
 *  informação boa, e é a que mais destrava tratamento caro — implante,
 *  principalmente.
 *
 *  Mesmo assim o site publica só as FORMAS, sem número. `docs/ANUNCIAR.md` §19
 *  lista "preço como chamariz" e "promoções agressivas" entre o que a
 *  publicidade desta clínica não faz, e "24x" numa seção de captação fica em
 *  cima dessa linha — não porque parcelar seja proibido, mas porque o número
 *  vira a manchete e o tratamento vira o produto.
 *
 *  Onde o número serve é na conversa: a recepção responde "parcelamos em até 6x
 *  sem juros" para quem perguntou, no momento em que perguntou, com o plano de
 *  tratamento na mão. Por isso `condicoes` continua aqui, escrito e versionado
 *  — é o script do WhatsApp e do CRC, não a vitrine.
 *
 *  DESDE 04/12/2026 NEM AS FORMAS VÃO AO AR (prompt de visibilidade local,
 *  item 2.4, aprovado pelo Felipe): o site, o schema (`paymentAccepted`), a
 *  FAQ do site e o llms.txt dizem só `textoDoSite`. `formas` e `condicoes`
 *  continuam aqui para a FAQ do CRC (base de conhecimento da recepção), que
 *  não é publicada. `publicarCondicoes` deixou de ser lido pelo site.
 * ============================================================================
 */
export const PAGAMENTO = {
  /** A única frase sobre pagamento que o site publica. */
  textoDoSite: "Informações sobre pagamento na recepção.",
  /* Sem vírgula dentro do item: eles entram numa enumeração separada por
     vírgula, e "Boleto, mediante consulta" produzia quatro itens onde há três. */
  formas: ["Cartão de crédito", "Boleto mediante consulta", "Parcelamento direto com a clínica"],
  condicoes:
    "6x sem juros, ou até 24x com juros, no cartão de crédito. Boleto mediante consulta e parcelamento direto com a clínica.",
  publicarCondicoes: false,
};

export type PilarDeCuidado = {
  titulo: string;
  texto: string;
  /** Chave do ícone; o desenho fica em `AtendimentoSection`. */
  icone: "acessibilidade" | "especiais" | "sedacao" | "idosos";
};

/**
 * O atendimento que o site não contava.
 *
 * Os quatro pilares abaixo saíram da conversa de 15/09/2026, e a clínica citou
 * dois deles espontaneamente como diferencial dela — atendimento a pessoas com
 * necessidades especiais entrou na lista dos três motivos pelos quais alguém
 * escolheria a JP.
 *
 * Nenhum aparecia em nenhuma rota. Quem precisa de atendimento adaptado não tem
 * como adivinhar, e essa é justamente a pessoa que liga antes de ir.
 *
 * NÃO ACRESCENTE PILAR SEM FONTE. Cada texto aqui é afirmação sobre a estrutura
 * física e sobre a prática clínica de uma clínica real — do tipo que faz alguém
 * atravessar a cidade. Ver `A_CONFIRMAR`.
 */
export const ATENDIMENTO: PilarDeCuidado[] = [
  {
    titulo: "Pessoas com necessidades especiais",
    texto:
      "É uma das áreas de atuação da clínica, e uma das que ela aponta como diferencial. O atendimento é planejado caso a caso — contar a situação no agendamento é o que permite reservar o tempo e as condições certas.",
    icone: "especiais",
  },
  {
    titulo: "Estrutura acessível",
    texto:
      "A clínica é acessível e tem barras de apoio. Se você tem alguma necessidade específica de acesso, avise no agendamento: a equipe organiza a consulta antes de você chegar.",
    icone: "acessibilidade",
  },
  {
    // Só para crianças: a clínica usa a sedação com óxido nitroso apenas no atendimento infantil (Felipe, 17/11/2026).
    titulo: "Sedação consciente para crianças",
    texto:
      "Sedação com óxido nitroso, usada só no atendimento de crianças para reduzir a ansiedade durante o tratamento. A indicação depende de avaliação profissional e do histórico de saúde de cada criança.",
    icone: "sedacao",
  },
  {
    titulo: "Atendimento a idosos",
    texto:
      "Cuidado pensado para as condições, os medicamentos e o ritmo de quem envelheceu — e para a família que acompanha.",
    icone: "idosos",
  },
];

/**
 * O QUE AINDA NÃO VAI AO AR, e por quê.
 *
 * Esta lista não é renderizada em lugar nenhum. Ela existe para o item não se
 * perder entre uma conversa de WhatsApp e a próxima pessoa que mexer no site.
 *
 * O caso da cadeira é o exemplo de por que ela precisa existir. A clínica
 * escreveu, em 15/09/2026, que quer gravar um vídeo dela atendendo sem
 * transferência da cadeira de rodas, que a cadeira odontológica dela tem
 * mecanismos para essa adaptação, e mandou confirmar com a Ana. É quase certo
 * que seja verdade, e é um diferencial enorme.
 *
 * Mas "atendemos sem precisar sair da cadeira de rodas" é a promessa que faz
 * uma pessoa cadeirante pedir transporte adaptado, atravessar São Paulo e
 * descobrir na recepção que não era bem assim. Uma frase dessas ou está
 * confirmada por quem opera a cadeira, ou não está no site. A própria clínica
 * mandou perguntar para a Ana — então a resposta da Ana é o que falta.
 *
 * Quando a informação for confirmada, atualize a seção correspondente e retire a pendência.
 */
export const A_CONFIRMAR = [
  {
    item: "Atendimento sem transferência da cadeira de rodas",
    falta: "Confirmação da Ana sobre os mecanismos de adaptação da cadeira odontológica.",
  },
  {
    item: "Banheiro adaptado e entrada sem degraus, ditos com essas palavras",
    falta:
      "A clínica respondeu sim às duas perguntas e acrescentou que há barras. Confirmar o que é cada sim antes de detalhar no site.",
  },
  {
    item: "Atendimento em inglês",
    falta:
      "A clínica informou inglês básico. Só entra no site se for compromisso de atendimento, não simpatia.",
  },
  {
    item: "Título de especialista em Ortodontia de Amanda",
    falta: "Registro da especialidade no Conselho de Odontologia para o CROSP 169.185.",
  },
  {
    item: "Credenciamento oficial da unidade ou certificação individual Invisalign de Amanda",
    falta:
      "Felipe confirmou o credenciamento de Amanda no sistema Invisalign. O selo institucional da unidade e a comprovação documental da Align são registros distintos.",
  },
];

/**
 * Áreas que a clínica atende e que não têm página própria.
 *
 * O site publica oito tratamentos com página, texto e FAQ. A clínica atende
 * quinze áreas — e as que faltavam não existiam em lugar nenhum: quem procurava
 * tratamento de canal na Freguesia do Ó não tinha como saber que a JP faz.
 *
 * Aqui elas entram como lista, e não como página, de propósito: página de
 * tratamento neste site tem manifesto, etapas, para-quem e FAQ, tudo escrito
 * com a clínica. Inventar esse texto para sete áreas de uma vez seria produzir
 * conteúdo clínico que a clínica não revisou. A lista diz a verdade que já se
 * sabe — isto aqui a gente faz — e não afirma nada além.
 *
 * Quando uma delas justificar página própria, ela sai daqui e entra em
 * `TRATAMENTOS`.
 */
export const CUIDADOS_COMPLEMENTARES = [
  "Clínica geral",
  "Endodontia (tratamento de canal)",
  "Periodontia (tratamento de gengiva)",
  "Facetas",
  "Alinhadores transparentes",
  "Odontologia do esporte",
  "DTM (disfunção temporomandibular)",
  "Atendimento a idosos",
  "Pacientes com necessidades especiais",
];

/**
 * Como se chega, dito como um vizinho diria.
 *
 * O site tinha endereço, CEP, mapa e pino — e nenhuma referência. Endereço é o
 * que o GPS precisa; referência é o que a pessoa precisa. "Travessa da Edgar
 * Facó, na esquina do supermercado Violeta" localiza qualquer pessoa da região
 * em dois segundos, e "R. Rio Verde, 1029" não localiza ninguém.
 *
 * Vale para a busca também: as referências são termos que as pessoas digitam —
 * hospital, supermercado, estação.
 *
 * A grafia da avenida segue o logradouro oficial de São Paulo (Edgar Facó). A
 * clínica escreveu "Edgard Faco", sem acento, no WhatsApp.
 */
export const COMO_CHEGAR = [
  { prefixo: "Travessa da", referencia: "Av. Edgar Facó" },
  { prefixo: "Esquina com o", referencia: "supermercado Violeta" },
  { prefixo: "Perto do", referencia: "Hospital Geral de Vila Penteado" },
  { prefixo: "Próximo às obras da", referencia: "futura estação Penteado do metrô" },
];

/** Fica na FAQ do CRC e fora da do site (PAGAMENTO, item 2.4). */
const PERGUNTA_DE_PAGAMENTO = "Quais são as formas de pagamento?";

/**
 * Urgência (04/12/2026). Confirmado pelo Felipe, gestor do site: "a clínica
 * atende de segunda a sexta das 9 às 18 urgências". O horário não é o da
 * clínica (que abre às 8h), por isso a constante é própria. Só fato
 * operacional. O texto clínico (o que é urgência, o que fazer até a consulta)
 * é de src/lib/conteudo/urgencia.ts, aprovado pela responsável técnica em
 * 04/12/2026.
 */
export const URGENCIA = {
  horario: "Segunda a sexta, 09:00 às 18:00",
  confirmadoEm: "2026-12-04",
} as const;

export const FAQ = [
  {
    q: "Como faço para agendar uma avaliação?",
    /**
     * Nada de contato é redigitado nas respostas — tudo sai de CLINICA e de
     * ENDERECO. Estava tudo à mão, e foi assim que um WhatsApp errado sobreviveu
     * no site: corrigir o cadastro não corrigia a FAQ.
     *
     * O horário entra em minúsculas porque no cadastro ele é uma frase solta
     * ("Segunda a sexta…") e aqui vem no meio de outra.
     */
    a: `Você pode falar com a recepção pelo WhatsApp ou por ligação no ${CLINICA.whatsapp} (número principal), ligar para o fixo ${CLINICA.telefoneFixo} ou usar o formulário do site. Atendemos ${CLINICA.horario.toLowerCase()}.`,
  },
  {
    q: "Vocês atendem urgência?",
    a: `Sim. A clínica atende urgências de ${URGENCIA.horario.toLowerCase()}. Fale com a recepção pelo WhatsApp ou por ligação no ${CLINICA.whatsapp} (número principal) ou ligue para o fixo ${CLINICA.telefoneFixo}. Fora desse horário, em uma emergência, procure um pronto-socorro.`,
  },
  {
    q: "Onde fica a clínica, e como eu chego?",
    /**
     * As referências entram aqui montadas de `COMO_CHEGAR`, e não digitadas.
     * A resposta antiga tinha só endereço e CEP — que é o que o GPS precisa, e
     * não é o que a pessoa da região usa para se localizar. Esta é também a
     * resposta que vai para o FAQPage do JSON-LD, então "esquina do
     * supermercado Violeta" passa a ser texto que o buscador lê.
     */
    a: `A ${CLINICA.nome} fica na ${CLINICA.endereco}. ${COMO_CHEGAR.map((r) => `${r.prefixo} ${r.referencia}`).join(", ")}.`,
  },
  {
    q: "A JP Clínica é a mesma coisa que a JP Odonto?",
    /** A frase é a de `DESAMBIGUACAO`, confirmada; o resto são dados de CLINICA. */
    a: `Não. ${DESAMBIGUACAO} O endereço é único: ${CLINICA.endereco}. CNPJ ${CLINICA.cnpj}, inscrição ${CLINICA.inscricaoCro}. O site oficial é ${SITE_URL}.`,
  },
  {
    q: "Vocês atendem crianças e idosos?",
    a: "Sim. Atendemos todas as fases da vida — da odontopediatria ao cuidado com adultos e idosos.",
  },
  {
    q: "Tenho receio de ir ao dentista. Posso conversar antes?",
    a: "Sim. Você pode explicar suas preocupações no agendamento e durante a avaliação. Explicamos cada etapa antes de começar e respeitamos o seu ritmo.",
  },
  {
    q: "De quanto em quanto tempo devo fazer check-up?",
    a: "A periodicidade depende do histórico, da condição bucal e do risco individual. O intervalo ideal deve ser definido pelo profissional na avaliação.",
  },
  {
    q: "Como sei qual tratamento eu preciso?",
    a: "O site apresenta os serviços da clínica, mas a indicação só é definida após avaliação presencial e análise individual do caso.",
  },
  {
    q: "A harmonização orofacial é indicada para qualquer pessoa?",
    a: "Não. Procedimentos como botox, preenchimento e skinbooster dependem de avaliação profissional, histórico de saúde e indicação individual.",
  },
  {
    q: "Vocês atendem convênio?",
    /**
     * A resposta que estava aqui não respondia: dizia que as condições podem
     * mudar e mandava perguntar no WhatsApp. Verdade, e inútil — a pessoa com
     * plano precisa saber antes de escrever, e a clínica perdia contato de
     * gente já credenciada nela.
     *
     * A lista sai de `CONVENIOS`. A ressalva sobre cobertura fica, porque essa
     * parte realmente muda por procedimento e por plano, e prometer cobertura
     * que o plano não dá é pior do que não listar nada.
     */
    a: `Sim. Atendemos ${CONVENIOS_POR_EXTENSO}. A cobertura de cada procedimento depende do seu plano e é confirmada na avaliação — mande os dados da carteirinha pelo WhatsApp ${CLINICA.whatsapp} antes da consulta e a recepção confere para você.`,
  },
  {
    q: PERGUNTA_DE_PAGAMENTO,
    /** Formas, sem múltiplo — o porquê está em `PAGAMENTO`, em cima. */
    a: `No particular trabalhamos com ${listaPorExtenso(PAGAMENTO.formas).toLowerCase()}. As condições são apresentadas junto com o plano de tratamento, depois da avaliação.`,
  },
  {
    q: "A clínica é acessível?",
    a: "Sim. A clínica é acessível e tem barras de apoio. Se você tem alguma necessidade específica de acesso ou de posicionamento durante o atendimento, avise no agendamento: a equipe organiza a consulta antes de você chegar.",
  },
  {
    q: "Vocês atendem pacientes com necessidades especiais?",
    a: "Sim, é uma das áreas de atuação da clínica. O atendimento é planejado caso a caso — conte a situação no agendamento para a equipe reservar o tempo e as condições necessárias.",
  },
  {
    q: "Tenho muito medo de dentista. Existe sedação?",
    /**
     * Sedação consciente com óxido nitroso é procedimento clínico, então a
     * resposta diz o que é e devolve a decisão para a avaliação. Não promete
     * conforto nem usa "sem dor", que a Resolução CFO 196/2019 veda.
     * A clínica usa a sedação só com crianças (Felipe, 17/11/2026): para o
     * adulto com medo, a resposta não promete sedação.
     */
    a: "A sedação consciente por óxido nitroso é usada na clínica só no atendimento de crianças, para reduzir a ansiedade durante o tratamento, e a indicação depende de avaliação profissional. Se você é adulto e tem medo, conte isso no agendamento: a equipe conversa com você na avaliação, antes de qualquer procedimento.",
  },
  {
    q: "Qual o valor de uma consulta no dentista?",
    a: "O valor muda de clínica para clínica e depende do que a pessoa precisa: só avaliação, exames como radiografia, ou já algum procedimento. Por isso o site não informa valores. Na JP Clínica, a avaliação define o plano de tratamento, e o dentista explica o que será feito antes de qualquer decisão.",
  },
  {
    q: "Como saber se um dentista é bom?",
    a: "Comece pelo registro: todo dentista precisa de inscrição ativa no CRO, que você consulta no site do CRO-SP. Veja também quem é o responsável técnico da clínica, se o plano é explicado com clareza antes de começar e o que outros pacientes dizem nas avaliações públicas, como as do Google. Quem explica e tira dúvidas merece atenção.",
  },
  {
    q: "Quanto custa colocar um dente?",
    a: "Depende do caso. Pode ser um implante, uma prótese ou outro tipo de reposição, e há fatores como a quantidade de dentes, a condição do osso e da gengiva, a necessidade de enxerto e os materiais usados. Só o exame mostra o caminho indicado. Na JP Clínica, a avaliação define o plano de tratamento.",
  },
  {
    q: "Onde encontro dentista pelo SUS?",
    a: "A porta de entrada é a Unidade Básica de Saúde (UBS) do seu bairro, que costuma ter equipe de saúde bucal. Se for preciso, a UBS encaminha para um Centro de Especialidades Odontológicas (CEO), dentro do programa Brasil Sorridente. A JP Clínica é uma clínica privada e não faz parte da rede pública de saúde.",
  },
];

/** Redações da home aprovadas pela responsável técnica em dezembro de 2026.
 * A seção visível, o FAQPage e o llms.txt leem estes mesmos pares.
 */
const logradouroDaFaq = ENDERECO.logradouro.replace(/^R\. /u, "Rua ");
const horarioDaFaq = (horario: string) =>
  horario
    .toLowerCase()
    .replace(", ", ", das ")
    .replace(/\b0?(\d{1,2}):00\b/gu, "$1h");

export const FAQ_SITE = [
  {
    q: "Como marco uma avaliação na JP Clínica?",
    a: `Fale com a recepção pelo WhatsApp ou telefone ${CLINICA.whatsapp}, pelo fixo ${CLINICA.telefoneFixo} ou pelo formulário do site. A recepção atende de ${horarioDaFaq(CLINICA.horario)}.\n\nO formulário envia seu pedido à recepção. Seu horário fica reservado quando a equipe consulta a agenda e confirma com você o dia e a hora.`,
  },
  {
    q: "Em que horário a JP atende urgência odontológica?",
    a: `A JP atende urgências de ${horarioDaFaq(URGENCIA.horario)}. Nesse período, ligue para ${CLINICA.whatsapp} ou ${CLINICA.telefoneFixo}. Se tiver dificuldade para respirar, ligue 192 imediatamente.\n\nA recepção abre às 8h, uma hora antes do atendimento de urgência. Fora do horário da JP, a lista da Prefeitura de São Paulo mostra onde buscar urgência odontológica e o horário de cada serviço.`,
  },
  {
    q: "Qual é o endereço da JP Clínica e que referências ajudam a encontrá-la?",
    a: `A JP fica na ${logradouroDaFaq}, Vila Bruna, Freguesia do Ó, São Paulo, CEP ${ENDERECO.cep}. A Rua Rio Verde é uma travessa da Avenida Edgar Facó, e a clínica fica na esquina do supermercado Violeta.\n\nSe o mapa mostrar o Hospital Geral de Vila Penteado, você está procurando na região certa. Para chegar à porta da clínica, use o número 1029 da Rua Rio Verde como destino.`,
  },
  {
    q: "A JP Clínica Integrada Odontológica faz parte da rede JP Odonto?",
    a: `Não. A JP Clínica Integrada Odontológica é independente e atende em um único endereço, na ${logradouroDaFaq}, na Freguesia do Ó.\n\nSe encontrar um estabelecimento com nome parecido, confira o CNPJ ${CLINICA.cnpj}, a inscrição ${CLINICA.inscricaoCro} e o domínio jpclinicaodontologica.com.br. Esses dados identificam a clínica com que você está falando.`,
  },
  {
    q: "A JP atende crianças, adultos e idosos?",
    a: "Sim. A JP atende crianças em odontopediatria e recebe adultos e pessoas idosas. Informe a idade de quem vai à consulta ao marcar.\n\nSe a pessoa precisar de ajuda para se comunicar ou se posicionar na cadeira, explique o que costuma funcionar. A equipe poderá conversar com você sobre esse apoio antes da visita.",
  },
  {
    q: "Tenho medo de ir ao dentista. Quando posso falar disso?",
    a: "Você pode falar sobre o medo ao agendar e novamente com o dentista antes do exame. Diga o que mais incomoda você, por exemplo, um som ou uma experiência anterior.\n\nSaber o que provoca o receio ajuda o dentista a explicar aquela etapa com antecedência e combinar com você como conduzir o exame.",
  },
  {
    q: "Com que frequência preciso fazer uma revisão odontológica?",
    a: "O dentista combina com você quando fazer a próxima revisão. O intervalo depende da saúde da sua boca, do seu histórico e do risco de novos problemas.\n\nQuem tem maior risco de cárie ou doença na gengiva pode precisar de revisões mais próximas. Se surgir dor antes da data combinada, entre em contato para avaliar esse sintoma.",
  },
  {
    q: "Preciso escolher o tratamento antes de marcar a primeira consulta?",
    a: "Não. Marque uma avaliação e explique o que está sentindo ou o que gostaria de tratar.\n\nSintomas parecidos podem ter causas diferentes. O dentista examina sua boca e, se necessário, pede exames complementares antes de explicar quais opções fazem sentido para você.",
  },
  {
    q: "Como saber se a harmonização orofacial é indicada para mim?",
    a: "Converse com o dentista sobre o que você deseja mudar e sobre seu histórico de saúde. Na avaliação, ele explica se há indicação e quais são os benefícios, os limites e os riscos.\n\nToxina botulínica, preenchimento e skinbooster têm indicações diferentes. No caso do preenchimento, por exemplo, a região a tratar também determina se o produto pode ser usado ali.",
  },
  {
    q: "Quais convênios odontológicos a JP atende?",
    a: `A JP lista ${CONVENIOS_SITE_POR_EXTENSO}. Para conferir seu plano, fale com a recepção pelo WhatsApp ${CLINICA.whatsapp}.\n\nUma mesma operadora pode ter planos com redes ou coberturas diferentes. Informe o nome exato que aparece na carteirinha e confirme com a operadora se o procedimento previsto está coberto.`,
  },
  {
    q: "A clínica tem barras de apoio? Como combino a acessibilidade da consulta?",
    a: "Sim. A clínica informa que tem barras de apoio. Antes de ir, conte à recepção de que ajuda você precisa para entrar, circular ou se posicionar na cadeira.\n\nUma barra pode ajudar a se apoiar, mas talvez você precise de outra coisa para chegar ao consultório ou passar para a cadeira. Ao descrever esse trecho, você pode conferir com a equipe como será a visita.",
  },
  {
    q: "A JP atende pessoas que precisam de cuidados adaptados?",
    a: "Sim. A JP planeja o atendimento de acordo com as necessidades de cada pessoa. Ao agendar, conte como você prefere se comunicar e que apoio costuma ajudar.\n\nSe você entende melhor uma explicação de cada vez ou precisa de mais tempo para responder, dizer isso antes permite à equipe considerar seu ritmo ao organizar a consulta.",
  },
  {
    q: "A JP usa sedação para quem tem medo de dentista?",
    a: "Na JP, a sedação consciente com óxido nitroso é usada somente no atendimento infantil, quando o dentista a indica. Se você é adulto e sente medo, avise ao marcar para conversar com o dentista antes do exame.\n\nPara uma criança, o medo é apenas uma parte da decisão. O dentista também considera o histórico de saúde, como ela reage durante a consulta e o procedimento que precisa fazer.",
  },
  {
    q: "Quanto custa uma consulta particular na JP?",
    a: "A JP não informa um preço único no site. Pergunte à recepção quanto custa a avaliação particular e o que está incluído.\n\nSe você precisar de radiografia ou de um procedimento, esses itens podem mudar o total. Peça que o dentista explique o plano e confira o orçamento antes de decidir.",
  },
  {
    q: "Como verifico o registro de um dentista em São Paulo?",
    a: "Consulte o nome ou o número de inscrição na busca de profissionais do CROSP. O site da JP identifica a responsável técnica e os integrantes da equipe.\n\nO registro permite conferir a situação profissional do dentista. Para escolher com quem se consultar, você também pode ler relatos de pacientes e observar se as opções de tratamento e suas dúvidas são explicadas com clareza.",
  },
  {
    q: "Por que o orçamento para repor um dente varia?",
    a: "O valor depende da reposição indicada, dos materiais e do número de dentes que precisam ser repostos. Peça o orçamento depois da avaliação.\n\nO estado da gengiva e do osso ajuda o dentista a avaliar opções como prótese ou implante. Se um implante exigir enxerto no seu caso, essa etapa também entra no planejamento e altera o orçamento.",
  },
  {
    q: "Onde consigo atendimento odontológico pelo SUS em São Paulo?",
    a: "Procure a UBS da sua região para saber como agendar com a equipe de saúde bucal. A JP é uma clínica privada, fora da rede do SUS.\n\nA equipe da UBS faz a avaliação inicial. Se o seu caso precisar de cuidado especializado, ela pode encaminhar você a um Centro de Especialidades Odontológicas.",
  },
];

/**
 * O expediente em forma estruturada, para o JSON-LD (`openingHoursSpecification`).
 *
 * Fica ao lado de `CLINICA.horario`, que é o texto exibido, e os testes de
 * dadosEstruturados e entidade-local amarram os dois: mudar um sem o outro
 * reprova. Nomes de dia em inglês porque é o que o vocabulário Schema.org define.
 */
export const HORARIO_ESTRUTURADO = {
  dias: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
  abre: "08:00",
  fecha: "18:00",
} as const;

/**
 * A descrição curta da região, numa fonte só: __root.tsx (rotas sem head
 * próprio) a usa, e public/manifest.webmanifest, que é estático, repete o mesmo
 * texto sob teste de igualdade.
 */
export const DESCRICAO_REGIAO = `Clínica odontológica na região da ${HISTORIA.regiaoAtual} (${ENDERECO.bairro}, SP) para crianças, adultos e idosos.`;

/**
 * O PERFIL DA EMPRESA NO GOOGLE, como identidade da entidade.
 *
 * Conferido no painel do proprietário em 04/12/2026: perfil verificado, CID
 * 6648580948861687252, Place ID ChIJf3Vtyg_5zpQR1JVUtSWBRFw. A URL por CID é a
 * forma estável de apontar para a FICHA (e não para uma busca por endereço):
 * no JSON-LD, `hasMap` e `sameAs` com ela dizem ao Google e às IAs que este
 * site e aquela ficha são a mesma clínica.
 *
 * A nota e o total de avaliações da ficha NUNCA viram `aggregateRating` aqui:
 * avaliação de terceiros republicada em marcação própria é "autosservida" para
 * a política de dados estruturados do Google.
 */
export const PERFIL_GOOGLE = {
  ficha: "https://maps.google.com/?cid=6648580948861687252",
  /** Formulário de avaliação da ficha (com "L" minúsculo; a variante com "I" cai na home do Google). */
  avaliar: "https://g.page/r/CdSVVLUlgURcEBM/review",
} as const;
