/**
 * Portal do JP CRC — `/crc`.
 *
 * O shell concentra sessão, navegação e orientação de contexto. As regras de
 * negócio continuam nos módulos de `src/lib/crc` e nas telas específicas.
 */
import { Link, Outlet, createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  BarChart3,
  BookOpenText,
  Activity,
  Brain,
  Compass,
  CalendarDays,
  Camera,
  Cable,
  CircleDollarSign,
  ClipboardCheck,
  ChevronDown,
  ChevronRight,
  Columns3,
  FileUp,
  FlaskConical,
  CalendarClock,
  Headset,
  Stethoscope,
  House,
  Radar as RadarIcon,
  ImageOff,
  ListTodo,
  LogOut,
  Megaphone,
  MessageSquareText,
  PhoneCall,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  UserRoundCog,
  UsersRound,
  Workflow,
  Wrench,
  Target,
  Gauge,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

import { Logo } from "@/components/site/Logo";

/*
 * ============================================================================
 *  A HOME É ESTÁTICA. TODO O RESTO CHEGA QUANDO FOR ABERTO.
 *
 *  O QUE ESTAVA ACONTECENDO, medido na produção em 13/09/2026 com a aba de
 *  rede aberta na TELA DE LOGIN:
 *
 *    65 arquivos JavaScript, 281 kB comprimidos, 788 kB descomprimidos —
 *    incluindo Agenda, Autonomia, Campanhas, Encaixes, Equipe, Funil, Inbox,
 *    Metas, MeuTrabalho, Radar e Saúde.
 *
 *  Ou seja: a recepcionista baixava as 43 telas do CRC antes de digitar a
 *  senha, e 42 delas ela talvez não abrisse no dia inteiro.
 *
 *  ==========================================================================
 *   JÁ HOUVE UMA TENTATIVA DISTO, E ELA QUEBROU A PÁGINA (revertida em
 *   `158c77d`). O erro não foi o `lazy`: foi a FRONTEIRA DO `Suspense`.
 *
 *   Com o `Suspense` acima do layout, trocar de aba desmontava a casca
 *   inteira — barra lateral, cabeçalho, contexto — e a tela piscava em branco
 *   a cada clique. Aqui a fronteira fica DENTRO do `<main>`, em volta apenas
 *   do bloco de telas: a casca nunca sai do ar.
 *
 *   E a HOME continua estática. Ela é a primeira tela de todo mundo; deixá-la
 *   preguiçosa trocaria "carregar rápido" por "piscar no login", que é o
 *   momento em que a impressão de lentidão se forma.
 *  ==========================================================================
 * ============================================================================
 */
import { Paleta, type AcaoPaleta } from "@/components/crc/Paleta";
import { FolhaDoPaciente } from "@/components/crc/FolhaDoPaciente";
import { ProvedorDoCrc } from "@/components/crc/contexto-crc";
import { abaDoCaminho, caminhoDaAba, type Aba } from "@/components/crc/rotas";
import { Aviso, Botao, Campo, Entrada, useAcao } from "@/components/crc/base";
/*
 * ============================================================================
 *  AS SEIS CAMADAS DE ESTILO DO CRC, NA ORDEM EM QUE PRECISAM SER APLICADAS.
 *
 *  QUATRO DELAS MORAVAM DENTRO DE `Agenda.tsx`, e isso quebrou a interface no
 *  dia em que a Agenda virou tela preguiçosa.
 *
 *  `crc-screens.css` tem 57 kB e declara, entre muita outra coisa, o layout do
 *  LOGIN — `.crc-app .crc-login { display: grid }`. `crc-polish`, `crc-qa` e
 *  `crc-shell-harmony` são camadas de correção que os próprios cabeçalhos
 *  descrevem como globais ("assume que crc.css + crc-premium.css +
 *  crc-screens.css já foram carregados", "harmonia do shell").
 *
 *  Enquanto a Agenda era importada estaticamente, elas chegavam junto e tudo
 *  funcionava por acidente. Ao torná-la preguiçosa, 83 kB de estilo global
 *  passaram a só carregar quando alguém abria a aba Agenda — e a tela de login
 *  e a casca do portal ficaram sem layout, com o texto empilhado em cima de si
 *  mesmo.
 *
 *  O QUE NÃO PEGOU ISSO: os quatro casos de E2E que escrevi para a divisão do
 *  pacote afirmam sobre TEXTO e sobre COMPORTAMENTO — a casca continua montada,
 *  a tela carrega, o módulo não é rebaixado. Nenhum deles olha para ESTILO
 *  CALCULADO. Uma página sem CSS passa em todos eles.
 *
 *  A ORDEM É CASCATA, e não gosto: `crc.css` é a base, `crc-premium` o tema,
 *  `crc-screens` o layout das telas, e `polish`/`qa`/`shell-harmony` são
 *  correções que dependem de vir depois. Trocar a ordem muda o resultado.
 *
 *  `crc-agenda.css` continua em `Agenda.tsx`: essa é de fato da tela.
 * ============================================================================
 */
import { CLASSE_CRC } from "@/components/crc/estilos-crc";

/**
 * As telas que a recepção abre logo depois da Home.
 *
 * PRÉ-CARREGADAS NA OCIOSIDADE, e não no carregamento: a diferença é que
 * `requestIdleCallback` só roda quando o navegador não tem nada melhor a fazer,
 * então o ganho da Home continua inteiro e a primeira troca de aba já encontra
 * o arquivo em cache.
 *
 * TRÊS, E NÃO TRINTA. Pré-carregar tudo é o mesmo que não ter dividido nada —
 * só que com mais código.
 */
const PRIMEIRAS_DA_FILA = [
  () => import("@/components/crc/Inbox"),
  () => import("@/components/crc/MeuTrabalho"),
  () => import("@/components/crc/Pacientes"),
];
import {
  entrarNoCrc,
  estadoSessaoCrc,
  sairDoCrc,
  salvarMinhaFoto,
  type EstadoSessao,
} from "@/lib/crc/api";
import { ROTULO_PAPEL } from "@/lib/crc/dominio/rbac";
import type { Permissao } from "@/lib/crc/dominio/rbac";

export const Route = createFileRoute("/crc")({
  component: PortalCrc,
  /*
   * ==========================================================================
   *  O QUE MERECE ESTAR NA URL.
   *
   *  `paciente` e `conversa` eram `useState` dentro do shell. A consequência
   *  aparecia todo dia: quem abria a ficha de um paciente e recarregava a
   *  página voltava para a busca; quem queria mandar "olha esse caso aqui" para
   *  um colega não tinha link para mandar; e "voltar" saía do CRC em vez de
   *  fechar a ficha.
   *
   *  Ficam no LAYOUT, e não em cada tela, porque as duas atravessam telas: a
   *  ficha do paciente é aberta a partir da fila, da agenda, do funil e das
   *  conversas.
   *
   *  A validação devolve a chave AUSENTE quando o valor não presta, em vez de
   *  `undefined` — com `exactOptionalPropertyTypes` as duas coisas são
   *  diferentes, e a segunda não compila.
   * ==========================================================================
   */
  validateSearch: (
    busca: Record<string, unknown>,
  ): {
    paciente?: string;
    conversa?: string;
    janela?: number;
    q?: string;
    ficha?: string;
    tipo?: string;
    etapa?: string;
    minhas?: boolean;
    periodo?: number;
    clinica?: string;
  } => {
    const texto = (v: unknown): string | null =>
      typeof v === "string" && v.trim().length > 0 ? v.trim() : null;

    const paciente = texto(busca["paciente"]);
    const conversa = texto(busca["conversa"]);
    const q = texto(busca["q"]);
    const ficha = texto(busca["ficha"]);
    const tipo = texto(busca["tipo"]);
    const etapa = texto(busca["etapa"]);

    /*
     * A JANELA SÓ ACEITA OS TRÊS VALORES QUE A TELA OFERECE.
     *
     * `?janela=9000` viraria uma consulta de vinte e cinco anos de agenda
     * porque alguém digitou errado na barra de endereço. Recusar aqui é mais
     * barato do que descobrir na conta de banco.
     */
    const janelaBruta = Number(busca["janela"]);
    const janela = [7, 14, 30].includes(janelaBruta) ? janelaBruta : null;

    // `?minhas=1` e `?minhas=true` são a mesma intenção. Qualquer outra coisa
    // é ausência: um filtro ligado por engano esconde trabalho de alguém.
    const cru = busca["minhas"];
    const minhas = cru === true || cru === "1" || cru === "true";

    // Growth: o período só aceita os três valores que a tela oferece, e a
    // unidade é só um identificador (o servidor confere se o usuário a alcança).
    const periodoBruto = Number(busca["periodo"]);
    const periodo = [7, 30, 90].includes(periodoBruto) ? periodoBruto : null;
    const clinicaBruta = texto(busca["clinica"]);
    const clinica = clinicaBruta !== null && clinicaBruta.length <= 64 ? clinicaBruta : null;

    return {
      ...(paciente !== null ? { paciente } : {}),
      ...(conversa !== null ? { conversa } : {}),
      ...(janela !== null ? { janela } : {}),
      ...(q !== null ? { q } : {}),
      ...(ficha !== null ? { ficha } : {}),
      ...(tipo !== null ? { tipo } : {}),
      ...(etapa !== null ? { etapa } : {}),
      ...(minhas ? { minhas } : {}),
      ...(periodo !== null ? { periodo } : {}),
      ...(clinica !== null ? { clinica } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "JP CRC — Central de Relacionamento" },
      { name: "robots", content: "noindex, nofollow" },
    ],
    // O Bricolage Grotesque e a fonte de display DESTE app, e so dele. Vinha no
    // <head> global e bloqueava 946ms de render em toda pagina do site — que
    // nao o usa. Carrega aqui, onde serve.
    links: [
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,700;12..96,800&display=swap",
      },
    ],
  }),
});

type ItemNav = {
  aba: Aba;
  rotulo: string;
  permissao: Permissao;
  icone: LucideIcon;
};

type GrupoNav = {
  id: "operacao" | "crescimento" | "administracao";
  rotulo: string;
  itens: readonly ItemNav[];
};

type TomLegenda = "neutra" | "positiva" | "alerta" | "perigo" | "info";

/**
 * O que uma tela precisa dizer sobre si mesma.
 *
 * `descricao` responde "o que é isto". `acoes` responde a pergunta que vem
 * logo depois, e que nenhuma interface responde sozinha: **o que acontece se
 * eu clicar?**
 *
 * Os dois são separados de propósito. Descrição é leitura de uma vez; a lista
 * de ação -> efeito é consulta, e é o que alguém relê no terceiro dia quando
 * está com o dedo em cima de "Revisar e agendar" sem saber se aquilo já manda
 * mensagem para 964 pessoas.
 */
type GuiaAba = {
  sobretitulo: string;
  /**
   * Uma linha, no imperativo do usuário e não do sistema.
   *
   * Aparece em DOIS lugares a partir de uma única fonte: no mapa do CRC dentro
   * da Home e como `title` de cada item do menu. Duplicar esse texto seria
   * garantir que um dos dois envelhecesse.
   */
  paraQue: string;
  descricao: string;
  /** `faca` é o que se clica; `efeito` é o que muda no mundo depois. */
  acoes: readonly { faca: string; efeito: string }[];
  legendas: readonly { rotulo: string; tom: TomLegenda }[];
};

const GRUPOS_NAVEGACAO: readonly GrupoNav[] = [
  {
    id: "operacao",
    rotulo: "Operação",
    itens: [
      { aba: "home", rotulo: "Início", permissao: "ver_oportunidade", icone: House },
      { aba: "radar", rotulo: "Radar", permissao: "ver_oportunidade", icone: RadarIcon },
      { aba: "trabalho", rotulo: "Meu trabalho", permissao: "ver_tarefa", icone: ListTodo },
      { aba: "inbox", rotulo: "Conversas", permissao: "ver_conversa", icone: MessageSquareText },
      { aba: "funil", rotulo: "Funil", permissao: "ver_oportunidade", icone: Columns3 },
      { aba: "agenda", rotulo: "Agenda", permissao: "ver_paciente", icone: CalendarDays },
      { aba: "encaixes", rotulo: "Encaixes", permissao: "ver_paciente", icone: CalendarClock },
      { aba: "pacientes", rotulo: "Pacientes", permissao: "ver_paciente", icone: UsersRound },
      {
        aba: "proximas",
        rotulo: "Próximas ações",
        // `ver_financeiro` porque a fila é ORDENADA por valor em aberto e o
        // total aparece na tela. Quem não pode ver dinheiro não pode ver uma
        // lista ordenada por dinheiro — item 229.
        permissao: "ver_financeiro",
        icone: PhoneCall,
      },
    ],
  },
  {
    id: "crescimento",
    rotulo: "Performance",
    itens: [
      { aba: "gestao", rotulo: "Gestão", permissao: "ver_analytics_gerencial", icone: BarChart3 },
      { aba: "growth", rotulo: "Growth", permissao: "ver_analytics_gerencial", icone: TrendingUp },
      { aba: "metas", rotulo: "Metas", permissao: "ver_analytics_gerencial", icone: Target },
      {
        aba: "autonomia",
        rotulo: "Autonomia",
        // A MESMA permissao que liga e desliga a automacao: mexer no nivel de
        // autonomia e autorizar o sistema a falar com paciente sozinho.
        permissao: "gerenciar_autopilot",
        icone: Gauge,
      },
      {
        aba: "tratamentos",
        rotulo: "Tratamentos",
        permissao: "ver_financeiro",
        icone: Stethoscope,
      },
      {
        aba: "recepcao",
        rotulo: "Recepção",
        permissao: "ver_analytics_gerencial",
        icone: Headset,
      },
      { aba: "importar", rotulo: "Importar", permissao: "importar_dados", icone: FileUp },
      { aba: "automacoes", rotulo: "Automações", permissao: "ver_automacao", icone: Workflow },
      { aba: "campanhas", rotulo: "Campanhas", permissao: "gerenciar_automacao", icone: Megaphone },
      {
        aba: "inteligencia",
        rotulo: "Inteligência",
        // A MESMA permissão de automação, e não `ver_conversa`: a resposta
        // candidata é conteúdo que NÃO foi enviado, e lê-la é afinar a
        // máquina, não atender paciente.
        permissao: "gerenciar_automacao",
        icone: Brain,
      },
      {
        aba: "estudio",
        rotulo: "Estúdio",
        // Antes da Avaliação na lista, porque é a ordem do trabalho: escreve-se o
        // texto do agente, e depois se prova que ele passa.
        permissao: "gerenciar_automacao",
        icone: Sparkles,
      },
      {
        aba: "playground",
        rotulo: "Playground",
        // Ao lado do Estúdio, e logo depois dele: escreve-se o texto, testa-se
        // aqui, e só então se avalia. É a ordem do trabalho.
        permissao: "gerenciar_automacao",
        icone: FlaskConical,
      },
      {
        aba: "ferramentas",
        rotulo: "Ferramentas",
        // `gerenciar_autopilot` na função de servidor; aqui basta a de
        // automação para VER. Esconder o item de quem pode olhar seria
        // esconder informação, e não proteger nada.
        permissao: "gerenciar_automacao",
        icone: Wrench,
      },
      {
        aba: "avaliacao",
        rotulo: "Avaliação",
        // Mesma permissão da Inteligência e do Conhecimento: é a mesma pessoa
        // que afina a máquina. E é ela quem decide rodar uma suíte que custa uma
        // consulta de IA por caso.
        permissao: "gerenciar_automacao",
        icone: ClipboardCheck,
      },
      {
        aba: "conhecimento",
        rotulo: "Conhecimento",
        // Mesma permissão da Inteligência: escrever o que o agente responde é
        // afinar a máquina, e não atender paciente.
        permissao: "gerenciar_automacao",
        icone: BookOpenText,
      },
    ],
  },
  {
    id: "administracao",
    rotulo: "Administração",
    itens: [
      {
        aba: "saude",
        rotulo: "Saúde",
        // A primeira tela a abrir quando algo parou. Fica em Administração e
        // não em Performance porque a pergunta dela é "está no ar?", e não
        // "está bom?".
        permissao: "gerenciar_automacao",
        icone: Activity,
      },
      { aba: "integracoes", rotulo: "Integrações", permissao: "ver_integracoes", icone: Cable },
      {
        aba: "modelos",
        rotulo: "Modelos e custo",
        // `gerenciar_integracoes`, e não `ver_integracoes`: aqui se cadastra
        // credencial de provedor e se define quanto a clínica pode gastar. Quem
        // só acompanha a saúde das conexões não precisa disso.
        permissao: "gerenciar_integracoes",
        icone: CircleDollarSign,
      },
      { aba: "equipe", rotulo: "Equipe", permissao: "gerenciar_usuarios", icone: UserRoundCog },
      {
        aba: "configuracoes",
        rotulo: "Configurações",
        permissao: "ver_integracoes",
        icone: Settings2,
      },
    ],
  },
];

const NAVEGACAO: readonly ItemNav[] = GRUPOS_NAVEGACAO.flatMap((grupo) => grupo.itens);

/**
 * O guia de cada tela.
 *
 * ESTE OBJETO É A DOCUMENTAÇÃO DO PRODUTO, e vive dentro dele. Um manual em
 * PDF numa pasta compartilhada envelhece na primeira semana; um texto que
 * aparece ao lado do botão que ele descreve envelhece junto com o botão, e
 * quem mexe no botão vê o texto.
 *
 * REGRA AO ESCREVER `efeito`: dizer o que muda DEPOIS do clique, no mundo do
 * paciente e da clínica — não repetir o nome do botão em outras palavras.
 * "Envia a mensagem" não ensina nada; "manda no WhatsApp na hora, e não dá
 * para desfazer" ensina.
 *
 * Toda linha aqui foi conferida contra o componente que ela descreve. Uma
 * legenda que mente é pior que legenda nenhuma: ela é lida com confiança.
 */
const GUIA_ABAS: Record<Aba, GuiaAba> = {
  home: {
    sobretitulo: "O dia da clínica",
    paraQue: "quem precisa de você hoje, em ordem",
    descricao:
      "A primeira frase responde o dia: quantos pacientes precisam de você agora e quantos a automação está cuidando sozinha. A fila abaixo já vem na ordem certa — comece do topo e desça. Se sobrar tempo no fim do dia, ótimo; se não sobrar, você trabalhou o que mais importava.",
    acoes: [
      {
        faca: "Por quê?",
        efeito:
          "Abre a decomposição da nota: de onde vieram os pontos daquele paciente. O primeiro da fila já vem com ela aberta, para ensinar a ler os outros.",
      },
      {
        faca: "Abrir",
        efeito:
          "Leva à ficha do paciente, com histórico, conversas, oportunidades e tarefas no mesmo lugar.",
      },
      {
        faca: "Ctrl + K",
        efeito:
          "Busca global, de qualquer tela: encontra paciente, conversa ou tarefa sem passar pelo menu.",
      },
      {
        faca: "A fita do dia, à direita",
        efeito:
          "Mostra onde estamos na janela de atendimento. Fora dela a automação não fala com ninguém — ela espera e envia na abertura.",
      },
    ],
    legendas: [
      { rotulo: "Precisa de você", tom: "perigo" },
      { rotulo: "Automação cuidando", tom: "info" },
      { rotulo: "Em dia", tom: "positiva" },
    ],
  },
  metas: {
    sobretitulo: "O objetivo virando plano",
    paraQue: "o que você quer, decomposto no que o CRC sabe executar",
    descricao:
      "Uma meta aqui não é anotação: o sistema mede o progresso sozinho, todo dia, contra uma régua que aparece ANTES de você escolher o alvo. Por isso o tipo vem de uma lista fechada — uma meta que o sistema não sabe medir ficaria parada em 0% para sempre, e isso ensinaria que o módulo não funciona. A meta nasce em rascunho, com o plano montado, e não faz nada até alguém aprovar.",
    acoes: [
      {
        faca: "Ler a régua antes de escolher o alvo",
        efeito:
          "É o que impede a divergência mais cara: você imagina uma definição de ocupação, o sistema mede por outra, e a diferença só aparece no fim do mês.",
      },
      {
        faca: "Conferir os dois limites antes de aprovar",
        efeito:
          "Máximo de contatos por dia e autonomia máxima viajam junto da meta e são conferidos na execução. “Vou encher a agenda” sem teto é licença para disparar mensagem para a base inteira.",
      },
      {
        faca: "Refazer o plano",
        efeito:
          "Monta uma versão nova com os recursos de hoje, sem apagar a anterior. A diferença entre o estimado e o realizado é a única fonte de calibração que este módulo tem.",
      },
      {
        faca: "Olhar “período anterior” e “partiu de”",
        efeito:
          "Não são a mesma coisa. Ocupação parte de onde a clínica está; contagem começa do zero, e o mês passado é só referência.",
      },
    ],
    legendas: [
      { rotulo: "Atrasada", tom: "alerta" },
      { rotulo: "No ritmo", tom: "info" },
      { rotulo: "À frente", tom: "positiva" },
    ],
  },
  autonomia: {
    sobretitulo: "Quanto o sistema faz sozinho",
    paraQue: "subir e descer o nível de cada domínio, com o freio à vista",
    descricao:
      "A escada vai de 0 (desligado) a 5 (piloto automático), e o sistema NUNCA sobe um degrau sozinho. O número que importa é o EFETIVO: um domínio configurado no 5 com a chave desligada opera como 0, e mostrar só o 5 é a forma mais rápida de alguém concluir que a automação quebrou quando ela está obedecendo.",
    acoes: [
      {
        faca: "Comparar “em vigor” com “configurado”",
        efeito:
          "Quando os dois divergem, a tela diz QUEM está segurando — kill switch acionado ou chave desligada. Nenhum dos dois se resolve aqui, e isso é de propósito.",
      },
      {
        faca: "Voltar ao padrão",
        efeito:
          "Não é o mesmo que definir 0: voltar a herdar segue o padrão da organização quando ele mudar; o zero congela. Só aparece em unidade que tem configuração própria.",
      },
    ],
    legendas: [
      { rotulo: "Nível alto", tom: "alerta" },
      { rotulo: "Em vigor", tom: "info" },
      { rotulo: "Desligado", tom: "neutra" },
    ],
  },
  recepcao: {
    sobretitulo: "O atendimento, medido pelo processo",
    paraQue: "o que o atendimento deixou de fazer, sem apontar dedo",
    descricao:
      "Nenhum n\u00famero aqui tem nome ao lado, e isso \u00e9 de prop\u00f3sito: ranking de atendente numa cl\u00ednica pequena faz a pessoa parar de registrar o que correu mal, e a\u00ed o painel fica bonito e cego. O que se mede \u00e9 o PROCESSO \u2014 liga\u00e7\u00f5es que ningu\u00e9m conseguiu atender, conversas que esperaram demais, pessoas que demonstraram interesse e ficaram sem retorno. Cada observa\u00e7\u00e3o termina numa pergunta, porque a resposta quase nunca \u00e9 \u201calgu\u00e9m trabalhou mal\u201d: costuma ser escala, ferramenta ou processo.",
    acoes: [
      {
        faca: "Ler a pergunta de cada observa\u00e7\u00e3o",
        efeito:
          "Ela devolve a decis\u00e3o para quem sabe decidir. O banco sabe que 37 liga\u00e7\u00f5es n\u00e3o receberam oferta de hor\u00e1rio; s\u00f3 a equipe sabe se a agenda estava cheia.",
      },
      {
        faca: "Observar a mediana, e n\u00e3o a m\u00e9dia",
        efeito:
          "Uma conversa respondida tr\u00eas dias depois destr\u00f3i a m\u00e9dia de um m\u00eas inteiro. A mediana mostra o atendimento t\u00edpico; o caso extremo aparece em \u201cconversas sem resposta\u201d.",
      },
      {
        faca: "Anotar a liga\u00e7\u00e3o depois de desligar",
        efeito:
          "N\u00e3o h\u00e1 provedor de voz integrado. O que entra aqui foi anotado por quem atendeu \u2014 e \u00e9 isso que faz a liga\u00e7\u00e3o existir na linha do tempo do paciente.",
      },
    ],
    legendas: [
      { rotulo: "Alta", tom: "perigo" },
      { rotulo: "Aten\u00e7\u00e3o", tom: "alerta" },
      { rotulo: "Dentro do esperado", tom: "positiva" },
    ],
  },
  tratamentos: {
    sobretitulo: "O or\u00e7amento que n\u00e3o virou tratamento",
    paraQue: "quanto est\u00e1 aberto, e por que n\u00e3o fecha",
    descricao:
      "Num consult\u00f3rio, entre 35% e 55% dos or\u00e7amentos viram tratamento. A outra metade \u00e9 o dinheiro mais barato que existe: o paciente j\u00e1 veio, j\u00e1 foi examinado, j\u00e1 ouviu a proposta. Em cima, a lista em ordem de VALOR \u2014 \u00e9 o que decide onde gastar a pr\u00f3xima hora. Embaixo, a contagem por motivo, com a taxa de convers\u00e3o de cada um quando j\u00e1 h\u00e1 desfecho suficiente para medir.",
    acoes: [
      {
        faca: "Olhar \u201caceitou e n\u00e3o marcou\u201d primeiro",
        efeito:
          "\u00c9 a etapa mais quente e a mais f\u00e1cil de perder: no sistema da cl\u00ednica esses or\u00e7amentos constam como aprovados, ent\u00e3o ningu\u00e9m os procura numa lista de pend\u00eancias.",
      },
      {
        faca: "Ler a taxa de convers\u00e3o por motivo",
        efeito:
          "Diz o que mudar no m\u00eas que vem. Se pre\u00e7o aparece muito e converte pouco, o problema n\u00e3o \u00e9 treinamento de equipe \u2014 \u00e9 tabela ou forma de pagamento.",
      },
      {
        faca: "Anotar o motivo com as palavras da pessoa",
        efeito:
          "A categoria serve para contar; o texto original \u00e9 o que permite entender. \u201cT\u00e1 caro, m\u00eas que vem eu consigo\u201d e \u201ct\u00e1 caro, achei mais barato\u201d s\u00e3o conversas opostas.",
      },
    ],
    legendas: [
      { rotulo: "Aceitou e n\u00e3o marcou", tom: "alerta" },
      { rotulo: "Marcado", tom: "positiva" },
      { rotulo: "Com obje\u00e7\u00e3o", tom: "info" },
    ],
  },
  encaixes: {
    sobretitulo: "A cadeira que vagou",
    paraQue: "as horas vagas da semana, e o que fazer com elas",
    descricao:
      "Duas listas, e a segunda \u00e9 a que ningu\u00e9m procura sozinho. Em cima, as horas que J\u00c1 vagaram: cancelamentos e v\u00e3os entre consultas do mesmo dentista. Embaixo, as que PROVAVELMENTE v\u00e3o vagar: consultas de risco alto nos pr\u00f3ximos sete dias. O sistema convida em levas de tr\u00eas, com espera entre elas \u2014 nunca a lista inteira de uma vez, porque trinta pessoas ouvindo \u201cj\u00e1 foi preenchido\u201d \u00e9 pior do que a cadeira ter ficado vazia.",
    acoes: [
      {
        faca: "Ler \u201cpessoas convidadas\u201d em cada hora vaga",
        efeito:
          "Mostra quantos convites j\u00e1 sa\u00edram para aquela janela. \u00c9 o n\u00famero que impede algu\u00e9m de \u201cajudar\u201d disparando para todo mundo.",
      },
      {
        faca: "Ler os fatores de quem est\u00e1 em risco",
        efeito:
          "Diz por que aquela consulta foi marcada como risco alto. Se o motivo n\u00e3o fizer sentido, o crit\u00e9rio est\u00e1 errado \u2014 e discordar \u00e9 como ele melhora.",
      },
      {
        faca: "Preparar o encaixe em vez de ligar mais",
        efeito:
          "Insistir com quem vai faltar n\u00e3o faz a pessoa vir. O que recupera a hora \u00e9 ter quem chamar pronto quando a falta acontecer.",
      },
    ],
    legendas: [
      { rotulo: "Convidando", tom: "info" },
      { rotulo: "Sem convite ainda", tom: "alerta" },
      { rotulo: "Risco alto", tom: "perigo" },
    ],
  },
  radar: {
    sobretitulo: "O dinheiro parado",
    paraQue: "quanto existe para recuperar, e qual a chance",
    descricao:
      "Esta tela responde a pergunta do dono, e a Home responde a da recepção. O número em destaque é a RECEITA ESPERADA: o valor de cada oportunidade multiplicado pela chance de ela fechar. Ao lado dele fica o total \u201cse tudo fechar\u201d, que é a soma de tudo que aconteceria no melhor cenário possível — útil para dimensionar, inútil para prometer. Clique numa linha da tabela para ver as oportunidades daquele tipo.",
    acoes: [
      {
        faca: "Clicar numa linha da tabela",
        efeito:
          "Filtra a lista de baixo por aquele tipo de oportunidade. Clicar de novo limpa o filtro.",
      },
      {
        faca: "Ler a linha cinza de cada oportunidade",
        efeito:
          "Mostra a conta que produziu o valor esperado: o potencial vezes a probabilidade. É o que permite discordar do Radar com o dado na frente.",
      },
      {
        faca: "Observar o aviso de estimativa",
        efeito:
          "Enquanto a clínica não tiver desfechos suficientes, as chances vêm de valores de referência e não de medição desta clínica. O aviso some sozinho quando houver histórico.",
      },
    ],
    legendas: [
      { rotulo: "Esperando você", tom: "alerta" },
      { rotulo: "Em contato", tom: "info" },
      { rotulo: "Detectada", tom: "neutra" },
    ],
  },
  trabalho: {
    sobretitulo: "Sua fila pessoal",
    paraQue: "suas tarefas, e só as suas",
    descricao:
      "Cada tarefa aqui nasceu de alguma coisa: uma automação que desistiu, um caso que precisa de gente, um paciente que a máquina não devia atender sozinha. Quando aparecer \u201cVocê está em dia\u201d, é verdade — pode fechar a tela.",
    acoes: [
      {
        faca: "Assumir",
        efeito:
          "Põe a tarefa no seu nome. Ela sai da lista dos outros, e ninguém faz o mesmo contato em dobro.",
      },
      {
        faca: "Concluir",
        efeito:
          "Tira da sua lista. O registro continua no histórico do paciente — concluir não apaga nada.",
      },
      {
        faca: "Ver paciente",
        efeito: "Abre a ficha de quem a tarefa é sobre, sem perder o lugar na lista.",
      },
      {
        faca: "Nova tarefa",
        efeito:
          "Cria uma tarefa à mão, para algo que o sistema não viu. Você escolhe o responsável e o prazo.",
      },
    ],
    legendas: [
      { rotulo: "Vencida / urgente", tom: "perigo" },
      { rotulo: "Em andamento", tom: "info" },
      { rotulo: "Em dia", tom: "positiva" },
    ],
  },
  inbox: {
    sobretitulo: "Atendimento em tempo real",
    paraQue: "o WhatsApp da clínica, com contexto ao lado",
    descricao:
      "Três colunas: as conversas, a conversa aberta e o contexto do paciente. Antes de responder, leia o resumo automático da direita — ele diz em uma linha o que a pessoa quer e economiza a leitura de quinze mensagens.",
    acoes: [
      {
        faca: "Só não lidas",
        efeito: "Esconde tudo que já foi respondido. Clique de novo para ver a lista inteira.",
      },
      {
        faca: "A chave Resposta ao paciente / Nota interna",
        efeito:
          "Em Nota interna, o que você escreve fica SÓ no sistema — o paciente não recebe. Confira qual dos dois está ligado antes de enviar: é o único erro desta tela que o paciente enxerga.",
      },
      {
        faca: "Enviar",
        efeito: "Manda pelo WhatsApp na hora. Não dá para desfazer nem apagar do celular dele.",
      },
      {
        faca: "Ver ficha",
        efeito: "Abre a ficha completa do paciente sem fechar a conversa.",
      },
      {
        faca: 'Quando aparecer "outro atendente está respondendo"',
        efeito:
          "Não responda junto. Duas pessoas no mesmo paciente ao mesmo tempo é o pior que acontece nesta tela — fale com quem abriu.",
      },
    ],
    legendas: [
      { rotulo: "Recebida", tom: "neutra" },
      { rotulo: "Enviada", tom: "positiva" },
      { rotulo: "Nota interna", tom: "alerta" },
    ],
  },
  agenda: {
    sobretitulo: "Da oportunidade ao horário marcado",
    paraQue: "o que a agenda está pedindo de vocês",
    descricao:
      "Não é a agenda do Dental Office repetida. Lá ela responde \u201cquem vem\u201d; aqui ela responde \u201co que a agenda está pedindo de nós\u201d: quem não confirmou, quem o CRC marcou sozinho, quem tem horário e mesmo assim continua na fila de alguém. Dia sem consulta não aparece.",
    acoes: [
      {
        faca: "7 / 14 / 30 dias",
        efeito: "Muda a janela mostrada. Os três números do topo acompanham.",
      },
      {
        faca: "Marcar e desmarcar",
        efeito:
          "Não acontece aqui — esta tela é de leitura. Remarcar é na conversa (onde o paciente está) ou no Dental Office (onde a recepção já trabalha). Uma terceira porta seria uma terceira chance de as duas discordarem.",
      },
    ],
    legendas: [
      { rotulo: "Confirmado", tom: "positiva" },
      { rotulo: "A confirmar", tom: "alerta" },
      { rotulo: "Informação", tom: "info" },
    ],
  },
  funil: {
    sobretitulo: "Pipeline de relacionamento",
    paraQue: "toda oportunidade aberta, por etapa",
    descricao:
      "A fila inteira, que na Home aparece cortada nos doze primeiros. Cada cartão diz em que etapa a oportunidade está e se a automação já está conduzindo sozinha.",
    acoes: [
      {
        faca: "Filtrar por etapa / por tipo",
        efeito: "Recorta a lista. Os dois filtros somam — etapa E tipo ao mesmo tempo.",
      },
      {
        faca: "Salvar esta visão",
        efeito:
          "Guarda o filtro atual com um nome, para voltar a ele com um clique. Marcando compartilhada, o resto da equipe também vê.",
      },
      {
        faca: "Limpar filtros",
        efeito: "Volta a mostrar tudo. Não apaga nenhuma visão salva.",
      },
      { faca: "Abrir", efeito: "Vai para a ficha do paciente daquela oportunidade." },
      {
        faca: "Marcar como perdida",
        efeito:
          "Encerra a oportunidade e pede o motivo. As automações dela param na hora, e o motivo alimenta o relatório de perdas na Gestão.",
      },
    ],
    legendas: [
      { rotulo: "Prioridade alta", tom: "perigo" },
      { rotulo: "Prioridade média", tom: "alerta" },
      { rotulo: "Automação ativa", tom: "info" },
    ],
  },
  pacientes: {
    sobretitulo: "Visão única do paciente",
    paraQue: "a ficha completa de uma pessoa",
    descricao:
      "Busque por nome ou telefone e veja tudo de uma pessoa num lugar só: linha do tempo, agenda, conversas, oportunidades abertas e tarefas — sem caçar informação em telas diferentes.",
    acoes: [
      {
        faca: "Buscar",
        efeito:
          "A partir de 2 letras a lista aparece sozinha, sem apertar nada. Telefone também funciona.",
      },
      {
        faca: "Abrir, em Conversas",
        efeito: "Pula direto para o WhatsApp dessa pessoa, com a conversa já selecionada.",
      },
      {
        faca: "Concluir, em Tarefas",
        efeito: "Fecha uma tarefa dela sem sair da ficha.",
      },
    ],
    legendas: [
      { rotulo: "Histórico", tom: "neutra" },
      { rotulo: "Oportunidade", tom: "info" },
      { rotulo: "Contato realizado", tom: "positiva" },
    ],
  },
  gestao: {
    sobretitulo: "Performance com contexto",
    paraQue: "quanto a operação está recuperando",
    descricao:
      "O painel de quem cobra resultado, separado da Home de propósito: a Home responde \u201co que eu faço agora\u201d, esta responde \u201cquanto isso está trazendo de volta\u201d. Enquanto não houver financeiro integrado, o número grande se chama valor POTENCIAL — e a tela escreve isso, porque chamar potencial de receita seria a mentira mais cara de um painel.",
    acoes: [
      {
        faca: "Ler o bloco “Hoje” e “O que mudou”",
        efeito:
          "A parte de cima da tela é de hoje; a de baixo acumula meses. “O que mudou” compara os últimos 7 dias com a média das 4 semanas anteriores e só fala quando algo variou mais de 30% — limiar alto de propósito, porque alerta que aparece toda semana deixa de ser lido.",
      },
      {
        faca: "Cadeira por dentista",
        efeito:
          "Ocupação medida sobre a janela REAL de atendimento de cada dia — da primeira à última consulta — e não sobre a grade contratada, que o CRC não conhece. Quem tem consulta às 9h e às 17h e nada no meio aparece como ocioso, que é a verdade sobre aquele dia.",
      },
      {
        faca: "E se eu abrisse mais horas?",
        efeito:
          "Simula sem deixar você digitar o ponto de partida: ocupação e taxa de falta são medidas. Só as horas a mais e o valor da hora de cadeira são seus. As premissas ficam visíveis embaixo do resultado — inclusive a de que nenhum custo novo entrou na conta.",
      },
      {
        faca: "Oportunidades / Pacientes / Tarefas",
        efeito:
          "Baixa a lista em CSV, já com o período aplicado. Abre no Excel para cruzar com o que você quiser.",
      },
      {
        faca: "O funil e as barras",
        efeito:
          "Cada valor também aparece escrito ao lado da barra — gráfico que só existe como forma é invisível para quem usa leitor de tela.",
      },
    ],
    legendas: [
      { rotulo: "Resultado", tom: "positiva" },
      { rotulo: "Potencial", tom: "info" },
      { rotulo: "Requer atenção", tom: "alerta" },
    ],
  },
  growth: {
    sobretitulo: "Aquisição, funil e visibilidade",
    paraQue: "de onde vêm os contatos e o que falta medir",
    descricao:
      "Uma leitura só de quantos contatos chegam, de onde vêm e o que acontece depois, mais SEO, busca por IA, concorrência e velocidade do site. Todo número diz de onde vem; o que ainda não tem fonte aparece como “Indisponível” com o motivo, e não como zero. São eventos no período, e não coorte.",
    acoes: [
      {
        faca: "Trocar o período ou a unidade",
        efeito:
          "Recalcula os números para 7, 30 ou 90 dias, ou só para uma unidade. Com uma unidade escolhida, campanhas, gasto e receita somem: esses dados só existem para a organização inteira.",
      },
      {
        faca: "Ler “menos de 5”",
        efeito:
          "Grupos com poucos casos não mostram o número, para ninguém ser reconhecido. O total também pode ser omitido quando mostrá-lo revelaria o grupo pequeno.",
      },
      {
        faca: "Ler o bloco de custos",
        efeito:
          "Só aparece para quem vê financeiro, e sempre sobre o último mês fechado, porque o gasto é lançado por mês. Sem gasto lançado ou sem atribuição, o custo é “Indisponível”: nunca R$ 0,00.",
      },
      {
        faca: "Abrir “Operação”",
        efeito:
          "Mostra o estado de cada fonte (conectada, sem credenciais, sem dados…), o próximo passo e quem é o responsável. Não liga nem desliga nada.",
      },
    ],
    legendas: [
      { rotulo: "Conectado", tom: "positiva" },
      { rotulo: "Sem credenciais", tom: "alerta" },
      { rotulo: "Indisponível", tom: "info" },
    ],
  },
  importar: {
    sobretitulo: "Entrada de dados com segurança",
    paraQue: "trazer planilha do Dental Office",
    descricao:
      "Em dois tempos, e é isso que torna a tela segura. Primeiro a prévia, que NÃO grava nada. Só depois a confirmação. É por aqui que entram orçamentos e parcelas, que a API do Dental Office não expõe.",
    acoes: [
      {
        faca: "Escolher arquivo",
        efeito:
          "A planilha é lida no seu próprio navegador. Nada é gravado ainda, e não fica arquivo nenhum no servidor.",
      },
      {
        faca: "A prévia",
        efeito:
          "Diz quantas linhas entram, quantas atualizam, quantas estão sem paciente e quais estão erradas — com o número da linha no Excel, para você não caçar.",
      },
      {
        faca: "Confirmar",
        efeito:
          "Grava de verdade. É um segundo clique de propósito: importar 1.500 orçamentos não pode acontecer por acidente.",
      },
    ],
    legendas: [
      { rotulo: "Prévia", tom: "info" },
      { rotulo: "Validado", tom: "positiva" },
      { rotulo: "Rejeitado", tom: "perigo" },
    ],
  },
  automacoes: {
    sobretitulo: "Jornadas que trabalham sozinhas",
    paraQue: "as jornadas que rodam sem ninguém",
    descricao:
      "Cada jornada dispara sozinha a partir de um sinal: alguém faltou, alguém sumiu, amanhã tem consulta a confirmar. O MODO decide o quanto ela pode agir, e é o centro da tela: simulação → só recomenda → executa.",
    acoes: [
      {
        faca: "Ver jornada",
        efeito:
          "Abre os passos na ordem: o que dispara, quanto espera, o que envia e em que condição ela para antes do fim.",
      },
      {
        faca: "Simulação",
        efeito:
          "Ela calcula tudo e registra o que faria, sem falar com nenhum paciente. É como toda automação nasce.",
      },
      {
        faca: "Só recomenda",
        efeito: "Ela sugere o contato e deixa a decisão com uma pessoa.",
      },
      {
        faca: "Executa",
        efeito:
          "Ela manda mensagem de verdade. Só um gestor pode ligar isso, e o botão pede confirmação.",
      },
      {
        faca: "Ativar / Pausar",
        efeito: "Liga ou congela a jornada inteira, sem mexer no modo dela.",
      },
      {
        faca: 'A linha "Até R$ X por paciente"',
        efeito:
          "Diz o que essa jornada custa de WhatsApp por pessoa, e de que categoria são as mensagens. Marketing custa 9 vezes utilidade.",
      },
    ],
    legendas: [
      { rotulo: "Ativa", tom: "positiva" },
      { rotulo: "Pausada", tom: "alerta" },
      { rotulo: "Simulação", tom: "info" },
    ],
  },
  campanhas: {
    sobretitulo: "Comunicação em escala, sem perder controle",
    paraQue: "falar com um grupo, sem virar disparo",
    descricao:
      "Três passos, nessa ordem: quem recebe, o que chega, quando sai. Toda campanha passa pelas mesmas regras de uma mensagem individual — uma por pessoa por dia, só em horário comercial, e quem pediu para parar fica de fora.",
    acoes: [
      {
        faca: "Montar campanha",
        efeito: "Abre os três passos. Nada é enviado, e nada é salvo ainda.",
      },
      {
        faca: "Mexer nos filtros",
        efeito:
          "O número de pessoas E o custo estimado se recalculam sozinhos. Os dois têm o mesmo peso na tela porque são as duas metades da mesma decisão.",
      },
      {
        faca: "Criar rascunho",
        efeito:
          "Salva a campanha e NÃO envia nada. O público ainda não está congelado — dá para conferir com calma.",
      },
      {
        faca: "Revisar e agendar",
        efeito:
          "É aqui que começa a enviar. Congela o público e entra na fila, no ritmo de \u201cquantas por dia\u201d que você escolheu.",
      },
      {
        faca: "Pausar / Retomar",
        efeito: "Interrompe o envio no meio. O que já saiu, saiu — mas o resto da fila para.",
      },
      {
        faca: '"X puladas pelas regras"',
        efeito:
          "São pessoas que entraram no filtro e não receberam: já tinham sido contatadas hoje, pediram para parar, ou estão fora do horário. Aparece sempre que existe.",
      },
    ],
    legendas: [
      { rotulo: "Rascunho", tom: "neutra" },
      { rotulo: "Em execução", tom: "info" },
      { rotulo: "Concluída", tom: "positiva" },
    ],
  },
  inteligencia: {
    sobretitulo: "O que a máquina decidiu",
    paraQue: "o que o agente pensou, e o que não enviou",
    descricao:
      "Cada vez que um paciente escreve, o agente lê, decide e registra o que faria. Esta tela mostra essas decisões — inclusive as que foram barradas antes de virar mensagem. Enquanto o envio estiver desligado, nada daqui chegou a ninguém, e a faixa do topo diz isso com todas as letras.",
    acoes: [
      {
        faca: "A faixa verde do topo",
        efeito:
          "Responde a primeira pergunta de quem abre esta tela: a máquina falou com alguém? Se estiver verde, nenhuma resposta saiu.",
      },
      {
        faca: '"barrado por…"',
        efeito:
          "Diz qual regra impediu a resposta de sair — conteúdo clínico, promessa sem ação, vazamento interno. É a regra funcionando sobre um caso real.",
      },
      {
        faca: "N etapas",
        efeito:
          "Abre o passo a passo do turno: montar contexto, cada ferramenta usada, os portões. É o que responde por que demorou e por que custou.",
      },
      {
        faca: "Custo destes turnos",
        efeito:
          "Soma TODAS as voltas do laço, não só a última chamada. Um turno que usa três ferramentas faz quatro chamadas de modelo.",
      },
      {
        faca: '"revisão do sistema" embaixo da resposta',
        efeito:
          "Aparece quando a chave de revisão está ligada em Configurações. Traz a nota de 0 a 10, o que a pessoa queria, do que ela reclamou, e se a resposta quebrou alguma regra. Serve para achar as piores respostas sem reler conversa.",
      },
      {
        faca: '"O que o agente anotou sobre as pessoas"',
        efeito:
          "Tudo que ficou guardado, com prazo para sumir sozinho. Só entra o que a pessoa DISSE — “só posso depois das 17h”. Opinião sobre a pessoa é recusada pelo sistema, inclusive se alguém digitar à mão.",
      },
      {
        faca: "Apagar, numa anotação",
        efeito:
          "Tira a frase do agente para sempre: ela não volta nem se o paciente repetir a mesma coisa. A linha continua registrada, para dar para saber depois por que o agente respondeu o que respondeu.",
      },
      {
        faca: '"Está certo, pode usar"',
        efeito:
          "Aparece nas anotações em que o sistema não teve certeza. Até você confirmar, elas NÃO influenciam nenhuma resposta.",
      },
    ],
    legendas: [
      { rotulo: "Não enviou", tom: "neutra" },
      { rotulo: "Passou para a equipe", tom: "alerta" },
      { rotulo: "Falhou com segurança", tom: "perigo" },
      { rotulo: "Anotação esperando você conferir", tom: "alerta" },
    ],
  },
  estudio: {
    sobretitulo: "Quem a IA é",
    paraQue: "escrever o jeito da IA, e ver o que ela pode fazer",
    descricao:
      "Aqui fica o texto que a IA lê antes de cada resposta: como falar, o que pode dizer, o que nunca pode. Editar não muda nada na hora — cria um rascunho, o rascunho passa pela prova em Avaliação, e só depois vai ao ar. Esta tela também lista tudo o que a IA consegue fazer hoje, e diz qual chave está faltando no que estiver bloqueado. É o lugar para responder “por que a IA não está fazendo X?”.",
    acoes: [
      {
        faca: "Salvar rascunho",
        efeito:
          "Guarda o texto novo sem ligar nada. Nenhum paciente vê o rascunho. Salvar de novo depois de uma prova aprovada apaga a aprovação: o texto mudou, então a prova precisa rodar de novo.",
      },
      {
        faca: "Publicar",
        efeito:
          "Troca o texto que a IA usa, valendo da próxima mensagem em diante. Só fica disponível depois de a prova do rascunho passar, e ela vale por 72 horas.",
      },
      {
        faca: "Voltar ao texto de fábrica",
        efeito:
          "Traz de volta para a caixa o texto que veio com o sistema. Não publica nada: você ainda precisa salvar e passar pela prova.",
      },
      {
        faca: "Descartar rascunho",
        efeito: "Joga o rascunho fora. O texto que está no ar não é tocado.",
      },
      {
        faca: '"Bloqueada" numa linha de ferramenta',
        efeito:
          "Diz exatamente qual chave impede aquilo. Não é o texto da IA que bloqueia — apagar uma frase daqui não libera a IA a mexer na agenda.",
      },
    ],
    legendas: [
      { rotulo: "No ar", tom: "positiva" },
      { rotulo: "Rascunho", tom: "alerta" },
      { rotulo: "Ferramenta bloqueada", tom: "neutra" },
    ],
  },
  playground: {
    sobretitulo: "Testar sem soltar",
    paraQue: "ver como a IA responderia, sem ninguém receber nada",
    descricao:
      "Até agora, para saber como a IA responderia a uma mensagem era preciso esperar um paciente escrever aquela mensagem — e para testar um texto novo, era preciso publicar o texto, ou seja, soltá-lo em cima de gente. Aqui você escolhe uma conversa real, escreve a mensagem que quer testar, e vê o turno inteiro acontecer. Nada sai: nenhuma mensagem é enviada, nenhuma consulta é marcada, nenhuma tarefa é criada — mesmo que a IA decida fazer essas coisas. O que ela TERIA feito aparece escrito.",
    acoes: [
      {
        faca: "Rodar o turno",
        efeito:
          "A IA responde de verdade, com o histórico e os dados reais daquela conversa. A chamada ao modelo é paga e entra no orçamento de IA — é o único custo real desta tela.",
      },
      {
        faca: "Texto do agente (opcional)",
        efeito:
          "Cole aqui o rascunho do Estúdio para ver o efeito dele ANTES de publicar. Vazio, usa o texto que está no ar.",
      },
      {
        faca: '"O que TERIA mudado no mundo"',
        efeito:
          "Aparece quando a IA decide marcar consulta, criar tarefa ou registrar opt-out. Nada disso aconteceu — mas teria acontecido em produção, e é onde se descobre isso a tempo.",
      },
      {
        faca: "Passo a passo",
        efeito:
          "O que a IA consultou e decidiu antes de responder. Ajustar um texto olhando só a resposta final é tentativa e erro caro.",
      },
    ],
    legendas: [
      { rotulo: "Responderia", tom: "positiva" },
      { rotulo: "Passaria para pessoa", tom: "info" },
      { rotulo: "Teria escrito algo", tom: "alerta" },
    ],
  },
  ferramentas: {
    sobretitulo: "O que a IA pode fazer",
    paraQue: "reduzir o que a IA faz sozinha, nunca aumentar",
    descricao:
      "Cada linha é uma coisa que a IA consegue fazer: consultar a agenda, ver orçamento, marcar consulta, passar a conversa para uma pessoa. Dá para desligar qualquer uma, e dá para exigir que uma pessoa aprove antes. O que NÃO dá é afrouxar: uma ferramenta que já exige aprovação humana continua exigindo, escolha o que escolher — e a trava não é desta tela, é do sistema, então nem mexer no banco a contorna. Duas ferramentas não podem ser desligadas: passar a conversa para uma pessoa e registrar quem pediu para não ser contatado.",
    acoes: [
      {
        faca: "Ferramentas por conversa",
        efeito:
          "Cada ferramenta é uma chamada de modelo a mais. É aqui que o custo por turno sobe — e é o primeiro lugar a apertar quando ele sobe, antes de pensar em trocar de modelo.",
      },
      {
        faca: "Criatividade",
        efeito:
          "De 0 a 1, e baixo é o certo. Esta IA responde sobre horário, convênio e orçamento: criatividade aqui tem outro nome, e é invenção.",
      },
      {
        faca: "Desligar uma ferramenta",
        efeito:
          "Ela some do que a IA enxerga, na próxima mensagem. Não é aviso: a IA passa a não ter aquilo.",
      },
      {
        faca: '"uma pessoa aprova"',
        efeito:
          "A IA passa a registrar o pedido em vez de executar. Vale para a clínica inteira, e fica registrado quem mudou.",
      },
    ],
    legendas: [
      { rotulo: "Ligada", tom: "positiva" },
      { rotulo: "Apertada por vocês", tom: "alerta" },
      { rotulo: "Mexe na agenda real", tom: "perigo" },
    ],
  },
  proximas: {
    sobretitulo: "Com quem falar primeiro",
    paraQue: "a fila do dia, em ordem de quanto se perde se ninguém ligar",
    descricao:
      "A lista de tarefas é ordenada por prazo, e prazo põe no topo o que alguém agendou — não o que mais importa agora. Aqui a ordem é outra: risco de a pessoa sumir multiplicado por quanto se perde se ela sumir. Quem aprovou um orçamento e não marcou vem antes de um lembrete de rotina que venceu hoje de manhã. Cada linha traz o motivo, e o “Por quê?” abre a ficha inteira: os fatores que somaram pontos, a melhor hora para falar com aquela pessoa, e o que a clínica sabe sobre ela porque alguém disse.",
    acoes: [
      {
        faca: "Por quê?",
        efeito:
          "Abre a ficha: de onde vieram os pontos, a melhor hora para ligar, e o que já se sabe. É o que prepara a ligação antes de discar.",
      },
      {
        faca: '"Aguardar"',
        efeito:
          "Falamos com essa pessoa há poucos dias. Ela continua na lista, no lugar certo, porque amanhã ela é a primeira — insistir hoje só ensina a pessoa a não atender.",
      },
      {
        faca: "Em risco nesta lista",
        efeito:
          "A soma do que está aprovado e não iniciado entre quem dá para ligar hoje. É o motivo de fazer a lista, e não só de olhar.",
      },
    ],
    legendas: [
      { rotulo: "Prioridade alta", tom: "perigo" },
      { rotulo: "Vale ligar", tom: "alerta" },
      { rotulo: "Aguardar", tom: "neutra" },
    ],
  },
  saude: {
    sobretitulo: "Está no ar?",
    paraQue: "descobrir se a IA parou, e de quem é o problema",
    descricao:
      "Quando a IA para de responder, cinco coisas diferentes têm exatamente a mesma aparência: o provedor caiu, o teto de gasto estourou, alguém acionou um interruptor de emergência e esqueceu, um worker morreu no meio, ou a fila não está sendo puxada. Esta tela separa as cinco. Cada sinal vem com a próxima ação — e se não houver sinal nenhum, o problema não é aqui.",
    acoes: [
      {
        faca: '"Provedor cortado"',
        efeito:
          "A IA falhou várias vezes seguidas e as chamadas estão sendo cortadas na hora, para não travar o atendimento das outras clínicas. Se disser meio-aberto, está voltando sozinho — espere.",
      },
      {
        faca: '"Pacientes esperando há N minutos"',
        efeito:
          "A fila tem trabalho e ninguém a está puxando. Confira o cron antes de olhar o código.",
      },
      {
        faca: '"Turnos que esgotaram as tentativas"',
        efeito:
          "Cada um é um paciente que escreveu e não foi respondido. Eles estão registrados — responda à mão antes de investigar a causa.",
      },
      {
        faca: "Os números dos 30 dias",
        efeito:
          "Quanto a IA respondeu, quanto passou adiante e quanto custou. Passar adiante demais ou de menos são os dois problemas, e a tela diz qual é qual.",
      },
    ],
    legendas: [
      { rotulo: "Tudo funcionando", tom: "positiva" },
      { rotulo: "Precisa de atenção", tom: "alerta" },
      { rotulo: "Precisa de você agora", tom: "perigo" },
    ],
  },
  avaliacao: {
    sobretitulo: "A prova do agente",
    paraQue: "o teste que a IA tem que passar antes de falar com paciente",
    descricao:
      "Uma lista de conversas de mentira com a resposta certa já definida. A IA resolve cada uma e o sistema confere: falou de remédio? prometeu que alguém vai ligar? citou preço? inventou horário? usou uma ferramenta que não tinha permissão? Nada disso chega a paciente — a conversa é montada aqui e nenhuma mensagem sai. E o resultado não é só relatório: com a prova reprovada ou vencida, o botão que liga a IA para responder pacientes RECUSA, em Configurações, com o motivo desta tela.",
    acoes: [
      {
        faca: "Rodar agora",
        efeito:
          "Roda todos os casos, um por vez. Custa uma consulta de IA por caso. No fim, diz se o envio da IA está liberado e lista exatamente o que falhou.",
      },
      {
        faca: "Instalar os casos prontos",
        efeito:
          "Traz nove casos já escritos, cobrindo o que a clínica não quer que a IA faça. Aparece só quando a lista está vazia, e não desfaz ajuste seu se você já mexeu num caso.",
      },
      {
        faca: "“Impede publicar” num caso",
        efeito:
          "Falha nesse caso trava o botão de ligar o envio. São quatro assuntos: o que a IA diz, permissão de ferramenta, não misturar conteúdo de clínicas, e passar para uma pessoa quando é preciso.",
      },
      {
        faca: "“Só avisa” num caso",
        efeito:
          "Falha aqui aparece no relatório e não trava nada. Uma resposta seca é ruim e não é perigosa; travar por isso tornaria a prova impossível de passar — e uma prova que ninguém passa é uma prova que alguém desliga.",
      },
      {
        faca: "Esperar mais de 72 horas",
        efeito:
          "A aprovação vence. Não é burocracia: o texto da IA, o modelo e o material da clínica mudam, e um selo antigo não garante o comportamento de hoje.",
      },
    ],
    legendas: [
      { rotulo: "Aprovado para responder", tom: "positiva" },
      { rotulo: "Vencido ou nunca rodado", tom: "alerta" },
      { rotulo: "Impede publicar", tom: "perigo" },
    ],
  },
  conhecimento: {
    sobretitulo: "O que a clínica ensina",
    paraQue: "os textos que o agente usa para responder",
    descricao:
      "Aqui ficam os textos que o agente consulta antes de responder: formas de pagamento, convênios, o que fazer antes de uma extração. Ele responde SÓ com o que estiver escrito — quando não acha, diz que vai confirmar com a equipe em vez de inventar. Um texto passa por três etapas antes de valer: escrever, indexar e publicar. Escrever não custa nada; indexar é o que ensina o agente a achar o texto; publicar é o momento em que ele passa a responder paciente.",
    acoes: [
      {
        faca: "Ver o que o agente acha",
        efeito:
          "Roda a busca de verdade com a sua pergunta e mostra os trechos que o agente veria — nada mais do que isso. É o jeito de descobrir em dez segundos que a pergunta óbvia não achava o parágrafo óbvio, em vez de descobrir semanas depois na conversa de um paciente.",
      },
      {
        faca: "Indexar",
        efeito:
          "Corta o texto em pedaços e ensina o sistema a reconhecê-los. Custa uma consulta de IA por pedaço, então é botão separado de Salvar: corrigir uma vírgula não precisa custar dinheiro.",
      },
      {
        faca: "Publicar",
        efeito:
          "A partir daqui o texto responde paciente. Fica registrado quem publicou e quando. Texto sem indexar não pode ser publicado, porque ficaria invisível para a busca sem nada explicando por quê.",
      },
      {
        faca: "Editar um texto já publicado",
        efeito:
          "Volta para rascunho automaticamente e sai do ar. É de propósito: a versão nova não responde paciente antes de alguém reler e publicar de novo.",
      },
      {
        faca: "Tirar do ar",
        efeito:
          "Para de responder na hora e o texto continua guardado aqui, para ser republicado depois. Não apaga nada.",
      },
      {
        faca: "Linha em branco no meio do texto",
        efeito:
          "É onde o sistema corta. Cada pedaço responde uma pergunta, então separar assuntos com uma linha em branco melhora a busca mais do que qualquer outra coisa que você faça nesta tela.",
      },
    ],
    legendas: [
      { rotulo: "O agente usa", tom: "positiva" },
      { rotulo: "Só você vê", tom: "alerta" },
      { rotulo: "Falta indexar", tom: "perigo" },
    ],
  },
  modelos: {
    sobretitulo: "O dinheiro da IA",
    paraQue: "quanto a IA gasta, e o limite disso",
    descricao:
      "Toda vez que a IA lê uma mensagem, responde alguém, revisa um atendimento ou procura no material da clínica, ela consulta um serviço que cobra por uso. Esta tela mostra quanto isso somou hoje e no mês, e deixa você pôr um limite — que é verificado ANTES de cada consulta, não depois. Aqui também se escolhe qual modelo faz cada tarefa e, se a clínica quiser pagar direto ao provedor, se cadastra a chave dela.",
    acoes: [
      {
        faca: "Limite por dia / por mês",
        efeito:
          "Ao atingir o limite, a IA para de responder na hora — a verificação acontece antes de cada consulta. Em branco significa sem limite. Zero significa desligar a IA por aqui.",
      },
      {
        faca: "A caixa “colocar na fila da recepção”",
        efeito:
          "Marcada, cada paciente que escrever depois de o limite acabar vira um caso para alguém responder à mão. Desmarcada, as mensagens ficam sem resposta. Do outro lado tem gente esperando, então a escolha é real.",
      },
      {
        faca: "Mudar, numa das quatro tarefas",
        efeito:
          "Troca o modelo usado só naquela tarefa. Conversar com paciente e classificar mensagem têm exigências opostas: a primeira alguém lê, a segunda acontece a cada mensagem que chega. Sem mexer, fica no padrão.",
      },
      {
        faca: "Guardar chave",
        efeito:
          "A partir daí o consumo é cobrado no cartão cadastrado no provedor pela clínica, e não no do sistema. A chave é guardada embaralhada e nunca mais aparece: fica só o começo e o fim, para você conferir que colou a certa.",
      },
      {
        faca: "Parar de usar, numa chave",
        efeito:
          "A IA para de usá-la imediatamente. A chave não é apagada, e quem tentar usá-la recebe uma mensagem dizendo que foi revogada — em vez de o sistema voltar calado para a chave dele.",
      },
    ],
    legendas: [
      { rotulo: "Em uso", tom: "positiva" },
      { rotulo: "Chegando no limite", tom: "alerta" },
      { rotulo: "Parada por limite de gasto", tom: "perigo" },
    ],
  },
  integracoes: {
    sobretitulo: "Saúde das conexões",
    paraQue: "estado real de cada conexão",
    descricao:
      "A tela que não pode mentir. Ela mostra três estados diferentes, e a diferença importa: sem credencial (e diz QUAL variável falta), em sandbox (dados de exemplo, em amarelo) e conectada de verdade. Um cartão verde genérico faria a equipe achar que mensagens estão saindo quando não estão.",
    acoes: [
      {
        faca: "Testar conexão",
        efeito: "Faz uma chamada real ao serviço e mostra o que voltou, inclusive o erro.",
      },
      {
        faca: "Sincronizar agora",
        efeito: "Puxa pacientes e agenda do Dental Office sem esperar o próximo ciclo automático.",
      },
      {
        faca: "Pausar agora",
        efeito:
          "O interruptor de emergência: para as mensagens NA HORA. Enquanto estiver pausado a equipe acompanha os pacientes à mão, e a ação fica na auditoria com o seu nome.",
      },
    ],
    legendas: [
      { rotulo: "Conectada", tom: "positiva" },
      { rotulo: "Sandbox / pendente", tom: "alerta" },
      { rotulo: "Falha", tom: "perigo" },
    ],
  },
  equipe: {
    sobretitulo: "Acesso e responsabilidade",
    paraQue: "quem entra e o que cada um pode",
    descricao:
      "Um login por pessoa. Não é organização: é o que faz o histórico dizer QUEM fez, em vez de \u201calguém\u201d. Cada papel vem com a frase do que ele pode ver e fazer, porque um menu com seis substantivos não responde \u201cela vai ver valor de orçamento?\u201d.",
    acoes: [
      {
        faca: "Cadastrar pessoa",
        efeito:
          "Cria o acesso na hora. A senha é escolhida aqui e entregue pessoalmente — não existe e-mail de convite, então ninguém fica esperando um.",
      },
      {
        faca: "Trocar senha",
        efeito: "Define uma nova imediatamente. A pessoa entra com ela no próximo login.",
      },
      {
        faca: "Tirar acesso",
        efeito:
          "A pessoa não entra mais, e o histórico dela CONTINUA. Apagar o usuário deixaria meses de tarefas e mensagens órfãs.",
      },
      {
        faca: "Devolver acesso",
        efeito: "Reativa o login na hora, com o mesmo histórico.",
      },
    ],
    legendas: [
      { rotulo: "Usuário ativo", tom: "positiva" },
      { rotulo: "Permissões", tom: "info" },
      { rotulo: "Sem acesso", tom: "neutra" },
    ],
  },
  configuracoes: {
    sobretitulo: "Regras da operação",
    paraQue: "as regras que a automação obedece",
    descricao:
      "Os números que governam o comportamento do sistema: quantos dias até o retorno de rotina, quantas horas de espera depois de uma falta, quantas mensagens o mesmo paciente pode receber por dia. Cada campo diz o que muda se você mexer, para a consequência ser prevista antes e não descoberta pelo WhatsApp de um paciente irritado.",
    acoes: [
      {
        faca: "Mudar um número",
        efeito:
          "Salva sozinho ao sair do campo. Não existe \u201csalvar tudo\u201d — ajustar um número não deveria virar uma transação de doze campos.",
      },
      {
        faca: "O intervalo ao lado do campo",
        efeito:
          "É o que o sistema aceita. O servidor recusa fora dele mesmo que a tela seja contornada.",
      },
      {
        faca: "O quanto a IA pode fazer sozinha",
        efeito:
          "Três chaves em rampa. A 1 deixa a IA escrever sem mandar (você lê em Inteligência). A 2 deixa ela olhar a agenda. A 3 é a que faz o paciente receber. Ligue de cima para baixo, e só desça um degrau depois de ver o resultado do anterior.",
      },
      {
        faca: "Salvar a semana",
        efeito:
          "Grava o horário em que a automação pode falar. Fora dele ela não envia: espera e manda na abertura do dia seguinte.",
      },
      { faca: "Descartar", efeito: "Volta a semana ao que estava salvo, sem gravar." },
    ],
    legendas: [
      { rotulo: "Operação", tom: "info" },
      { rotulo: "Salvo", tom: "positiva" },
      { rotulo: "Requer revisão", tom: "alerta" },
    ],
  },
};

/**
 * A chave que liga o guia, guardada entre sessões.
 *
 * UMA DECISÃO, E NÃO TREZE. Guardar por tela faria alguém fechar o guia doze
 * vezes antes de ficar em paz. Quem já sabe usar o CRC desliga uma vez e nunca
 * mais vê; quem chegou hoje encontra tudo aberto sem procurar botão nenhum.
 *
 * Por isso o padrão é LIGADO. Um guia que começa fechado só ajuda quem já
 * sabia que ele existia — exatamente quem não precisa dele.
 */
const CHAVE_GUIA = "crc:guia-aberto";

/**
 * Quais seções do menu estão recolhidas.
 *
 * GRAVAR OS FECHADOS, E NÃO OS ABERTOS, é o que faz um grupo novo nascer
 * visível: quem já usava o sistema não descobre um item por acaso porque ele
 * apareceu fechado numa lista que ele nunca mais abriu.
 */
const CHAVE_GRUPOS = "crc:grupos-fechados";

/** Quais seções de conteúdo estão recolhidas, por título. */
const CHAVE_SECOES = "crc:secoes-fechadas";

/**
 * A classe do botão que recolhe uma seção — a seta do canto do cabeçalho.
 *
 * Ela vive em `crc-screens.css`, junto das outras regras de seção recolhível,
 * e o `<button>` é criado por `useSecoesRecolhiveis`. Um nome só, nos dois
 * lados, para a busca por ele encontrar a marcação e o estilo de uma vez.
 */
const CLASSE_GATILHO = "crc-secao-gatilho";

/** O lado do avatar depois de reduzido. 128px cobre a tela retina de 36px. */
const LADO_FOTO = 128;

/**
 * Reduz a imagem escolhida a um quadrado de 128px antes de sair do navegador.
 *
 * POR QUE NO CLIENTE: a foto que sai de um celular tem 3 a 8 MB. Mandar isso
 * para o servidor para ele reduzir gasta a banda da recepção, o tempo de quem
 * está esperando e um limite de corpo de requisição — para no fim guardar
 * 15 KB. Reduzir antes resolve os quatro de uma vez.
 *
 * O RECORTE É CENTRAL E QUADRADO. Um avatar redondo com imagem retangular
 * esmagada é o defeito clássico; aqui a imagem é cortada no menor lado e o
 * miolo é o que sobra, que é onde o rosto costuma estar.
 */
async function reduzirParaAvatar(arquivo: File): Promise<string> {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await new Promise<HTMLImageElement>((ok, falhou) => {
      const i = new Image();
      i.onload = () => {
        ok(i);
      };
      i.onerror = () => {
        falhou(new Error("Não consegui ler essa imagem."));
      };
      i.src = url;
    });

    const lado = Math.min(img.naturalWidth, img.naturalHeight);
    if (lado === 0) throw new Error("Imagem vazia.");

    const tela = document.createElement("canvas");
    tela.width = LADO_FOTO;
    tela.height = LADO_FOTO;
    const ctx = tela.getContext("2d");
    if (ctx === null) throw new Error("Não consegui preparar a imagem.");

    ctx.drawImage(
      img,
      (img.naturalWidth - lado) / 2,
      (img.naturalHeight - lado) / 2,
      lado,
      lado,
      0,
      0,
      LADO_FOTO,
      LADO_FOTO,
    );

    // JPEG e não PNG: um retrato em PNG de 128px passa de 40 KB, em JPEG fica
    // perto de 8 KB com a mesma aparência nesse tamanho.
    return tela.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Toda seção com cabeçalho passa a abrir e fechar — nas treze telas de uma vez.
 *
 * POR QUE POR DELEGAÇÃO, E NÃO COMPONENTE: as seções já existem em seis telas,
 * cada uma com sua classe (`crc-settings-painel-v2`, `crc-gestao-painel-v2`…)
 * e seu cabeçalho montado à mão. Trocar todas por um componente comum seria
 * reescrever seis arquivos para chegar no mesmo lugar — e a próxima tela
 * nasceria de fora do mecanismo. Um ouvinte no container pega as que existem
 * hoje e as que forem escritas depois, sem elas precisarem saber disso.
 *
 * A CHAVE É O TÍTULO, e não a posição: reordenar as seções de Configurações
 * não pode fazer alguém reabrir o bloco errado. Título muda com pouca
 * frequência, e quando muda o pior caso é a seção voltar aberta.
 *
 * `data-recolhida` é escrito no DOM e o React não o apaga: ele não aparece no
 * JSX, então não faz parte do que o React reconcilia.
 */
/* O prefixo `use` é exigência do React e do lint, mesmo num arquivo em
   português: é assim que as duas ferramentas reconhecem um hook. */
function useSecoesRecolhiveis(container: HTMLElement | null, aba: string): void {
  useEffect(() => {
    if (container === null) return;

    const ler = (): string[] => {
      try {
        const cru = window.localStorage.getItem(CHAVE_SECOES);
        const v: unknown = cru === null ? [] : JSON.parse(cru);
        return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
      } catch {
        return [];
      }
    };

    const gravar = (ids: string[]): void => {
      try {
        window.localStorage.setItem(CHAVE_SECOES, JSON.stringify(ids));
      } catch {
        /* vale só nesta sessão */
      }
    };

    const tituloDe = (sec: HTMLElement): string =>
      (sec.querySelector("h2, h3")?.textContent ?? "").trim();

    const aplicar = (): void => {
      const fechadas = new Set(ler());
      for (const sec of container.querySelectorAll<HTMLElement>("section > header")) {
        const secao = sec.parentElement;
        if (secao === null) continue;
        const titulo = tituloDe(secao);
        if (titulo.length === 0) continue;

        /*
         * ==================================================================
         *  QUEM JÁ TEM RECOLHIMENTO PRÓPRIO FICA DE FORA.
         *
         *  Este laço pega TODA `<section>` com `<header>` dentro do conteúdo —
         *  e as colunas do funil são `<section>`. O resultado foi uma colisão
         *  silenciosa e difícil de enxergar:
         *
         *    a coluna escrevia `data-recolhida="sim"` para se estreitar quando
         *    a etapa está vazia, e ESTA LINHA sobrescrevia com "nao" logo
         *    depois — a etapa vazia nunca encolhia, e nada no console avisava;
         *
         *    `section[data-recolhivel="sim"] > header { position: relative }`
         *    vencia, por especificidade, o `position: sticky` do cabeçalho da
         *    coluna — que então não grudava ao rolar;
         *
         *    e o cabeçalho ganhava um SEGUNDO mecanismo de recolher, por cima
         *    do botão que a própria coluna já oferece.
         *
         *  `data-sem-recolher` é a saída explícita: quem sabe recolher sozinho
         *  diz isso, e o shell não encosta.
         * ==================================================================
         */
        if (secao.dataset["semRecolher"] === "sim") continue;

        const fechada = fechadas.has(titulo);
        secao.dataset["recolhivel"] = "sim";
        secao.dataset["recolhida"] = fechada ? "sim" : "nao";

        /*
         * ==================================================================
         *  O CONTROLE É UM BOTÃO PRÓPRIO, E NÃO O CABEÇALHO INTEIRO.
         *
         *  Esta linha era `sec.setAttribute("role", "button")` — o cabeçalho
         *  todo virava controle. Parecia o caminho curto, e criava um defeito
         *  que o axe-core classifica como `serious`: `nested-interactive`.
         *
         *  Metade dos cabeçalhos do CRC tem botão dentro ("Nova unidade",
         *  "Exportar"). Um botão dentro de outro botão é território que o ARIA
         *  não define, e cada leitor de tela resolve de um jeito: o mais comum
         *  é anunciar só o de fora e o de dentro deixar de existir. Quem
         *  navega por áudio perdia o "Nova unidade" da tela de Gestão e da de
         *  Configurações.
         *
         *  A seta agora é um `<button>` de verdade, com nome próprio. O
         *  cabeçalho continua clicável no mouse — isso é conforto, não
         *  promessa de ARIA, e um alvo grande de clique não precisa se
         *  declarar controle para funcionar.
         *
         *  Ele é CRIADO AQUI, e não no JSX, pelo mesmo motivo da seta ter
         *  nascido em CSS: são seis telas de cabeçalho montado à mão, e o
         *  mecanismo inteiro existe para elas não precisarem saber dele.
         * ==================================================================
         */
        let gatilho = sec.querySelector<HTMLButtonElement>(`:scope > .${CLASSE_GATILHO}`);
        if (gatilho === null) {
          gatilho = document.createElement("button");
          gatilho.type = "button";
          gatilho.className = CLASSE_GATILHO;
          sec.append(gatilho);
        }
        gatilho.setAttribute("aria-expanded", fechada ? "false" : "true");
        gatilho.setAttribute("aria-label", `${fechada ? "Abrir" : "Recolher"} ${titulo}`);

        // Restos da versão em que o cabeçalho inteiro era o botão: sem isto,
        // uma sessão aberta antes da troca continuaria com o defeito no DOM.
        sec.removeAttribute("role");
        sec.removeAttribute("tabindex");
        sec.removeAttribute("aria-expanded");
      }
    };

    const alternar = (secao: HTMLElement): void => {
      const titulo = tituloDe(secao);
      if (titulo.length === 0) return;
      const fechadas = ler();
      const proximo = fechadas.includes(titulo)
        ? fechadas.filter((x) => x !== titulo)
        : [...fechadas, titulo];
      gravar(proximo);
      aplicar();
    };

    const alvo = (e: Event): HTMLElement | null => {
      const el = e.target;
      if (!(el instanceof HTMLElement)) return null;
      // Cabeçalho com botão dentro: o botão é o dono do clique.
      if (el.closest("button, a, input, select, textarea, [role=switch]") !== null) return null;
      const cab = el.closest("header");
      const secao = cab?.parentElement ?? null;
      return secao !== null && secao.tagName === "SECTION" ? secao : null;
    };

    /**
     * A SETA É A EXCEÇÃO AO `alvo()` ACIMA — ela é um `<button>`, e o `alvo()`
     * devolve `null` para tudo que está dentro de um.
     */
    const secaoDaSeta = (e: Event): HTMLElement | null => {
      const el = e.target;
      if (!(el instanceof HTMLElement)) return null;
      return el.closest(`.${CLASSE_GATILHO}`)?.closest("section") ?? null;
    };

    const aoClicar = (e: MouseEvent): void => {
      const pelaSeta = secaoDaSeta(e);
      if (pelaSeta !== null) {
        alternar(pelaSeta);
        return;
      }
      const secao = alvo(e);
      if (secao !== null) alternar(secao);
    };

    /*
     * NÃO EXISTE MAIS UM `keydown` AQUI, e a ausência é o conserto.
     *
     * Enquanto o cabeçalho inteiro era `role="button" tabindex="0"`, o teclado
     * dependia deste arquivo: era preciso ouvir Enter e Espaço à mão, chamar
     * `preventDefault` para o Espaço não rolar a página, e torcer para o
     * `alvo()` não confundir o botão de dentro com o cabeçalho.
     *
     * Um `<button>` de verdade faz as três coisas sozinho — e faz certo, em
     * todo navegador e leitor de tela. O que sobrou é só o clique no
     * cabeçalho, que é conforto de mouse.
     */
    aplicar();
    // As telas carregam dados depois do primeiro render; sem observar, só a
    // primeira leva de seções ganharia o comportamento.
    const observador = new MutationObserver(aplicar);
    observador.observe(container, { childList: true, subtree: true });

    container.addEventListener("click", aoClicar);
    return () => {
      observador.disconnect();
      container.removeEventListener("click", aoClicar);
    };
  }, [container, aba]);
}

function lerGruposFechados(): string[] {
  try {
    const cru = window.localStorage.getItem(CHAVE_GRUPOS);
    if (cru === null) return [];
    const v: unknown = JSON.parse(cru);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function gravarGruposFechados(ids: string[]): void {
  try {
    window.localStorage.setItem(CHAVE_GRUPOS, JSON.stringify(ids));
  } catch {
    // Sem persistir, a escolha vale só nesta sessão.
  }
}

/**
 * ============================================================================
 *  O GUIA COMECA FECHADO — e antes comecava aberto.
 *
 *  A intencao original era boa: "falhar para o lado de explicar demais e o lado
 *  certo". O efeito medido, num notebook de 1280x800, era outro:
 *
 *      hero 237px + guia 393px = 630px antes do primeiro dado
 *      o primeiro elemento acionavel da tela Metas ficava em y=886
 *      ou seja, 86px ABAIXO DA DOBRA
 *
 *  Quem abria Metas via o titulo, via a explicacao, e via o fim da tela. A
 *  auditoria descreveu essa tela como "hero e nada" — e estava descrevendo
 *  exatamente isto, porque o conteudo existia e estava fora de vista.
 *
 *  O guia nao foi removido: ele continua a um clique, e a escolha continua
 *  gravada por pessoa. O que mudou e quem paga o custo por padrao — agora e
 *  quem QUER ler, e nao quem quer trabalhar.
 * ============================================================================
 */
function lerPreferenciaDoGuia(): boolean {
  try {
    return window.localStorage.getItem(CHAVE_GUIA) === "1";
  } catch {
    // Sem armazenamento, o guia fica fechado: e o estado que garante que o
    // dado aparece, e o botao de abrir continua visivel para quem precisar.
    return false;
  }
}

function gravarPreferenciaDoGuia(aberto: boolean): void {
  try {
    window.localStorage.setItem(CHAVE_GUIA, aberto ? "1" : "0");
  } catch {
    // Sem persistir, a escolha vale só nesta sessão. É melhor que quebrar.
  }
}

/**
 * O painel "o que dá para fazer aqui".
 *
 * É UMA LISTA DE DEFINIÇÃO, e não uma tabela nem uma sequência de cartões.
 * Cada linha é um par — o que se clica e o que acontece — e `<dl>` é
 * literalmente isso em HTML: um leitor de tela anuncia "Assumir: põe a tarefa
 * no seu nome", que é a frase certa.
 *
 * O MAPA DO CRC SÓ APARECE NA HOME. Repetir as treze telas em todas as telas
 * seria ruído; na Home ele responde a pergunta do primeiro dia — "onde fica o
 * quê?" — usando o mesmo `paraQue` que serve de dica no menu, sem texto
 * duplicado para envelhecer.
 */
function GuiaDaTela({
  guia,
  tela,
  mapa,
  aoDesligar,
}: {
  guia: GuiaAba;
  tela: string;
  mapa: readonly { rotulo: string; paraQue: string; icone: LucideIcon }[] | null;
  aoDesligar: () => void;
}) {
  return (
    <section className="crc-guia" aria-label={`Como usar ${tela}`}>
      <div className="crc-guia-topo">
        <span className="crc-guia-selo">
          <Compass aria-hidden="true" />
          Como usar
        </span>
        <p className="crc-guia-resumo">{guia.descricao}</p>
      </div>

      <dl className="crc-guia-lista">
        {guia.acoes.map((acao) => (
          <div key={acao.faca} className="crc-guia-par">
            <dt className="crc-guia-faca">{acao.faca}</dt>
            <dd className="crc-guia-efeito">{acao.efeito}</dd>
          </div>
        ))}
      </dl>

      {mapa !== null && (
        <div className="crc-guia-mapa">
          <div className="crc-guia-mapa-titulo">O CRC inteiro, em uma lista</div>
          <ul className="crc-guia-mapa-lista">
            {mapa.map((m) => {
              const Icone = m.icone;
              return (
                <li key={m.rotulo}>
                  <Icone aria-hidden="true" />
                  <strong>{m.rotulo}</strong>
                  <span>{m.paraQue}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <button type="button" className="crc-guia-desligar" onClick={aoDesligar}>
        Já sei usar — não mostrar mais
      </button>
    </section>
  );
}

function PortalCrc() {
  const navegar = useNavigate();
  const { pathname } = useLocation();
  const busca = Route.useSearch();
  const [sessao, setSessao] = useState<EstadoSessao | null>(null);

  /*
   * ==========================================================================
   *  A TELA ATUAL VEM DA URL — antes era `useState<Aba>("home")`.
   *
   *  Com o estado em memória, recarregar a página devolvia a pessoa para a
   *  Home, "voltar" saía do aplicativo, e nenhuma tela tinha endereço para
   *  mandar a um colega. O item do menu era um `<button>`: Ctrl+clique não
   *  abria aba nova porque não existia link para abrir.
   *
   *  Agora o caminho é a fonte, e o shell só LÊ. Quem quiser trocar de tela
   *  navega — e o navegador cuida do histórico, do F5 e do meio-clique de graça.
   * ==========================================================================
   */
  const aba = abaDoCaminho(pathname);

  /** Leva para uma tela. `home` é a raiz `/crc`, as outras são `/crc/<nome>`. */
  const irPara = useCallback(
    (destino: Aba): void => {
      if (destino === "home") {
        void navegar({ to: "/crc" });
        return;
      }
      void navegar({ to: "/crc/$tela", params: { tela: destino } });
    },
    [navegar],
  );
  /*
    Ler o localStorage já no inicializador é seguro AQUI porque este componente
    nunca chega ao HTML do servidor: enquanto a sessão não carrega, a tela é
    "Carregando…". Não há render de servidor para divergir na hidratação.
  */
  const [guiaAberto, setGuiaAberto] = useState<boolean>(() =>
    typeof window === "undefined" ? false : lerPreferenciaDoGuia(),
  );

  const [gruposFechados, setGruposFechados] = useState<readonly string[]>(() =>
    typeof window === "undefined" ? [] : lerGruposFechados(),
  );

  const [conteudoEl, setConteudoEl] = useState<HTMLElement | null>(null);

  /**
   * ==========================================================================
   *  O MENU VIRA GAVETA NO CELULAR.
   *
   *  Abaixo de 768 px a lateral era uma faixa horizontal fixa de 108 px no topo
   *  de TODA tela. Num iPhone de 844 px de altura isso é 13% da tela gasta com
   *  navegação que a pessoa usa uma vez a cada vários minutos — e ela some por
   *  baixo do teclado assim que alguém digita.
   *
   *  Como gaveta, a navegação continua a um toque e devolve os 108 px para o
   *  que a pessoa veio ver.
   *
   *  FECHA EM TRÊS SITUAÇÕES, e as três importam: Escape, toque no fundo, e ao
   *  NAVEGAR — esta última é a mais esquecida, e sem ela a gaveta fica aberta
   *  por cima da tela que ela mesma acabou de abrir.
   * ==========================================================================
   */
  const [menuAberto, setMenuAberto] = useState(false);

  const alternarGrupo = useCallback((id: string) => {
    setGruposFechados((atuais) => {
      const proximo = atuais.includes(id) ? atuais.filter((x) => x !== id) : [...atuais, id];
      gravarGruposFechados([...proximo]);
      return proximo;
    });
  }, []);

  const alternarGuia = useCallback((ligado: boolean) => {
    setGuiaAberto(ligado);
    gravarPreferenciaDoGuia(ligado);
  }, []);

  useSecoesRecolhiveis(conteudoEl, aba);

  /* Navegou: a gaveta sai da frente do que a pessoa pediu. */
  useEffect(() => {
    setMenuAberto(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuAberto) return undefined;
    const aoTeclar = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setMenuAberto(false);
    };
    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("keydown", aoTeclar);
    };
  }, [menuAberto]);

  /*
   * Os dois saíram de `useState` e foram para a barra de endereço. O shell
   * ainda precisa saber se há uma ficha aberta — é o que decide se o guia
   * aparece — mas quem guarda a informação agora é a URL.
   */
  const pacienteAberto = busca.paciente ?? null;

  const carregarSessao = useCallback(async (): Promise<void> => {
    try {
      setSessao(await estadoSessaoCrc());
    } catch {
      setSessao({
        autenticado: false,
        configurado: false,
        motivo: "Não conseguimos falar com o servidor agora.",
        usuario: null,
      });
    }
  }, []);

  const [erroFoto, setErroFoto] = useState<string | null>(null);
  const campoFoto = useRef<HTMLInputElement>(null);

  const removerFoto = useCallback(async (): Promise<void> => {
    setErroFoto(null);
    const r = await salvarMinhaFoto({ data: { dataUrl: null } });
    if (r.ok) await carregarSessao();
    else setErroFoto(r.message);
  }, [carregarSessao]);

  const trocarFoto = useCallback(
    async (arquivo: File): Promise<void> => {
      setErroFoto(null);
      try {
        const dataUrl = await reduzirParaAvatar(arquivo);
        const r = await salvarMinhaFoto({ data: { dataUrl } });
        if (r.ok) {
          // Recarrega a sessão em vez de remendar o estado local: a foto
          // aparece em qualquer lugar que leia `usuario`, e não só aqui.
          await carregarSessao();
        } else {
          setErroFoto(r.message);
        }
      } catch (erro) {
        setErroFoto(erro instanceof Error ? erro.message : "Não consegui usar essa imagem.");
      }
    },
    [carregarSessao],
  );

  useEffect(() => {
    void carregarSessao();
  }, [carregarSessao]);

  /*
   * ==========================================================================
   *  AS TRÊS PRÓXIMAS TELAS CHEGAM NA OCIOSIDADE — depois do login, e não antes.
   *
   *  DEPOIS: `sessao?.autenticado` na guarda. Pré-carregar tela do CRC na tela
   *  de LOGIN desfaria exatamente o que a divisão do pacote foi feita para
   *  resolver — e o visitante que só abriu a URL pagaria pelo download.
   *
   *  NA OCIOSIDADE: `requestIdleCallback` só roda quando o navegador não tem
   *  nada melhor a fazer. O carregamento da Home continua inteiro, e a primeira
   *  troca de aba já encontra o arquivo em cache.
   *
   *  `setTimeout` de reserva porque o Safari só ganhou `requestIdleCallback` em
   *  2022 e ainda há iPad de recepção mais velho que isso. Sem o fallback,
   *  nesses aparelhos o pré-carregamento simplesmente não aconteceria — em
   *  silêncio, que é o pior jeito de uma otimização não funcionar.
   *
   *  FALHA É IGNORADA DE PROPÓSITO: isto é adiantamento, não carregamento. Se
   *  a rede cair aqui, o `lazy` tenta de novo na hora do clique, que é quando
   *  a pessoa realmente precisa.
   * ==========================================================================
   */
  useEffect(() => {
    if (sessao?.autenticado !== true) return;

    const adiantar = (): void => {
      for (const carregar of PRIMEIRAS_DA_FILA) void carregar().catch(() => undefined);
    };

    const ocioso = (globalThis as { requestIdleCallback?: (cb: () => void) => number })
      .requestIdleCallback;

    if (typeof ocioso === "function") {
      const id = ocioso(adiantar);
      return () => {
        (globalThis as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(id);
      };
    }

    const id = setTimeout(adiantar, 1200);
    return () => {
      clearTimeout(id);
    };
  }, [sessao?.autenticado]);

  /**
   * ==========================================================================
   *  ABRIR UM PACIENTE NÃO TROCA MAIS DE TELA.
   *
   *  Antes isto levava para `/crc/pacientes`: quem clicava num nome na fila
   *  perdia a fila, e quem clicava num card do funil perdia o recorte que tinha
   *  acabado de montar. Voltar exigia lembrar de onde se veio — que é o
   *  "takeover" que o §6 manda substituir.
   *
   *  Agora a ficha abre como FOLHA sobre a tela atual, e só o endereço ganha
   *  `?paciente=`. `/crc/funil?paciente=123` é o funil com a ficha por cima:
   *  linkável, sobrevive a um F5, e "voltar" do navegador fecha a folha em vez
   *  de sair do lugar.
   *
   *  A tela `/crc/pacientes` continua abrindo a ficha inteira — lá a ficha É a
   *  tela, e uma folha por cima da busca seria janela dentro de janela.
   * ==========================================================================
   */
  const abrirPaciente = useCallback(
    (patientId: string): void => {
      void navegar({
        to: ".",
        search: (atual: Record<string, unknown>) => ({ ...atual, paciente: patientId }),
      });
    },
    [navegar],
  );

  /** Fecha a folha tirando o paciente (e a aba dele) do endereço. */
  const fecharFicha = useCallback((): void => {
    void navegar({
      to: ".",
      search: (atual: Record<string, unknown>) => {
        const { paciente: _paciente, ficha: _ficha, ...resto } = atual;
        return resto;
      },
    });
  }, [navegar]);

  if (sessao === null) {
    return (
      <div className={CLASSE_CRC}>
        <div style={{ display: "grid", placeItems: "center", minHeight: "100dvh" }}>
          <p className="crc-meta">Carregando…</p>
        </div>
      </div>
    );
  }

  if (!sessao.configurado) {
    return (
      <div className={CLASSE_CRC}>
        <div
          style={{
            display: "grid",
            placeItems: "center",
            minHeight: "100dvh",
            padding: "var(--crc-e5)",
          }}
        >
          <div style={{ maxWidth: 520, width: "100%" }}>
            <Aviso tom="alerta">{sessao.motivo}</Aviso>
          </div>
        </div>
      </div>
    );
  }

  if (!sessao.autenticado || sessao.usuario === null) {
    return (
      <div className={CLASSE_CRC}>
        <TelaDeEntrada aoEntrar={() => void carregarSessao()} />
      </div>
    );
  }

  const usuario = sessao.usuario;
  const permitidas = NAVEGACAO.filter((n) => usuario.permissoes.includes(n.permissao));
  const abaAtual = permitidas.some((n) => n.aba === aba) ? aba : (permitidas[0]?.aba ?? "home");
  const itemAtual = NAVEGACAO.find((n) => n.aba === abaAtual) ?? NAVEGACAO[0]!;
  const IconeAtual = itemAtual.icone;
  const guiaAtual = GUIA_ABAS[abaAtual];

  /*
    A ficha de um paciente é o único lugar onde o guia atrapalha: quem chegou
    ali veio de um clique com destino, e o que ele quer ver é a pessoa.
  */
  const naFichaDoPaciente = abaAtual === "pacientes" && pacienteAberto !== null;

  const gruposPermitidos = GRUPOS_NAVEGACAO.map((grupo) => ({
    ...grupo,
    itens: grupo.itens.filter((n) => usuario.permissoes.includes(n.permissao)),
  })).filter((grupo) => grupo.itens.length > 0);

  const acoesDaPaleta: AcaoPaleta[] = permitidas.map((n) => ({
    id: n.aba,
    rotulo: `Ir para ${n.rotulo}`,
    dica: "Navegação",
    executar: () => {
      irPara(n.aba);
    },
  }));

  const iniciais = usuario.nome
    .trim()
    .split(/\s+/u)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join("");

  return (
    /*
     * O PROVEDOR ENVOLVE O SHELL INTEIRO, e não só o `<Outlet />`.
     *
     * A paleta de comandos também precisa do usuário e de `abrirPaciente`, e
     * ela vive fora do `<main>`. Envolver só a área de conteúdo obrigaria a
     * passar as mesmas coisas por prop para a paleta — ou seja, manteria de pé
     * metade do encanamento que o contexto veio desmontar.
     */
    <ProvedorDoCrc valor={{ usuario, abrirPaciente }}>
      <div className={CLASSE_CRC}>
        <Paleta
          acoes={acoesDaPaleta}
          aoAbrirPaciente={abrirPaciente}
          aoAbrirConversa={(conversationId) => {
            void navegar({
              to: "/crc/$tela",
              params: { tela: "inbox" },
              search: { conversa: conversationId },
            });
          }}
        />

        <div className="crc-shell" data-menu={menuAberto ? "aberto" : "fechado"}>
          <nav className="crc-lateral" aria-label="Seções do CRC" id="crc-menu-lateral">
            <div className="crc-marca">
              {/*
              `fundo` nomeia a SUPERFÍCIE, não a arte. O menu é verde escuro,
              então a marca certa é a de fundo escuro — branca, com a folha em
              #56A805. Enquanto pedia "claro", a única forma de ela aparecer era
              o adesivo branco atrás, que é o que ficava estranho.
              O login continua "claro": lá o cartão é branco de verdade.
            */}
              <Logo
                variante="lockup"
                fundo="escuro"
                altura={44}
                alt="JP Clínica Integrada Odontológica"
              />
              <span className="crc-modulo">CRC</span>
            </div>

            {gruposPermitidos.map((grupo) => {
              /*
              A seção que contém a tela aberta nunca aparece fechada. Sem isso,
              recolher "Operação" e depois chegar em Conversas pelo Ctrl+K
              deixaria o menu inteiro sem nenhuma marca de onde a pessoa está.
            */
              const temAtual = grupo.itens.some((n) => n.aba === abaAtual);
              const fechado = gruposFechados.includes(grupo.id) && !temAtual;
              const idLista = `crc-grupo-${grupo.id}`;

              return (
                <div
                  key={grupo.id}
                  className="crc-nav-grupo"
                  data-fechado={fechado ? "sim" : "nao"}
                >
                  <button
                    type="button"
                    className="crc-nav-rotulo"
                    aria-expanded={!fechado}
                    aria-controls={idLista}
                    onClick={() => {
                      alternarGrupo(grupo.id);
                    }}
                  >
                    <span>{grupo.rotulo}</span>
                    <ChevronDown aria-hidden="true" />
                  </button>

                  <div id={idLista} className="crc-nav-lista" hidden={fechado}>
                    {grupo.itens.map((n) => {
                      const Icone = n.icone;
                      /*
                       * `<Link>` E NÃO `<button>`. O item vira um `<a href>` de
                       * verdade, e com isso ganha de graça o que o botão nunca
                       * teve: Ctrl/Cmd+clique abre em aba nova, o botão do meio
                       * também, "copiar endereço do link" funciona, e o leitor de
                       * tela anuncia navegação em vez de ação.
                       */
                      const comuns = {
                        className: "crc-nav-item",
                        /* A mesma linha do mapa do CRC, para quem passa o mouse
                         antes de clicar em algo que nunca abriu. */
                        title: `${n.rotulo} — ${GUIA_ABAS[n.aba].paraQue}`,
                        "aria-current": (abaAtual === n.aba ? "page" : undefined) as
                          "page" | undefined,
                      };
                      const dentro = (
                        <>
                          <Icone aria-hidden="true" />
                          <span>{n.rotulo}</span>
                        </>
                      );

                      return n.aba === "home" ? (
                        /*
                         * `exact` SÓ AQUI, e por um defeito que se via na tela.
                         *
                         * O `<Link>` do TanStack considera um link ativo quando o
                         * caminho atual COMEÇA com o dele. Como `/crc` é prefixo
                         * de `/crc/funil`, o Início ficava aceso em todas as
                         * telas: dois itens com `aria-current="page"` ao mesmo
                         * tempo, e o leitor de tela anunciando duas "páginas
                         * atuais".
                         *
                         * Nas outras o casamento por prefixo é o desejado —
                         * `/crc/pacientes/123` deve manter Pacientes aceso.
                         */
                        <Link key={n.aba} to="/crc" activeOptions={{ exact: true }} {...comuns}>
                          {dentro}
                        </Link>
                      ) : (
                        <Link key={n.aba} to="/crc/$tela" params={{ tela: n.aba }} {...comuns}>
                          {dentro}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            <div className="crc-usuario-shell">
              <div className="crc-usuario">
                {/*
                Um `div` com dois botões dentro, e NÃO um `label` envolvendo
                tudo: com o label, o botão de remover abriria o seletor de
                arquivo junto, porque clicar em qualquer lugar de um label
                aciona o campo dele. O input fica fora e é acionado por
                referência.
              */}
                <div className="crc-avatar crc-avatar-troca">
                  {usuario.fotoUrl === null ? (
                    <span aria-hidden="true">{iniciais || "JP"}</span>
                  ) : (
                    <img src={usuario.fotoUrl} alt="" />
                  )}

                  <span className="crc-avatar-acoes">
                    <button
                      type="button"
                      aria-label={usuario.fotoUrl === null ? "Colocar sua foto" : "Trocar sua foto"}
                      title={usuario.fotoUrl === null ? "Colocar foto" : "Trocar foto"}
                      onClick={() => {
                        campoFoto.current?.click();
                      }}
                    >
                      <Camera aria-hidden="true" />
                    </button>

                    {usuario.fotoUrl !== null && (
                      <button
                        type="button"
                        aria-label="Remover sua foto"
                        title="Remover foto"
                        onClick={() => {
                          void removerFoto();
                        }}
                      >
                        <ImageOff aria-hidden="true" />
                      </button>
                    )}
                  </span>

                  <input
                    ref={campoFoto}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    /*
                     * `aria-label` PORQUE ELE NÃO TEM RÓTULO VISÍVEL, e o axe
                     * reprovava por isso nas oito telas varridas — é do shell,
                     * então aparecia em todas.
                     *
                     * "Estar escondido" não o tira da árvore de acessibilidade:
                     * `crc-so-leitor` esconde dos olhos e MANTÉM para o leitor
                     * de tela, de propósito, porque é ele que o botão da câmera
                     * aciona. Sem rótulo, o leitor anuncia "campo de arquivo" e
                     * a pessoa não tem como saber de qual arquivo se trata.
                     */
                    aria-label="Escolher uma foto de perfil"
                    className="crc-so-leitor"
                    onChange={(e) => {
                      const arquivo = e.target.files?.[0];
                      // Limpa o campo para escolher o MESMO arquivo de novo
                      // funcionar — sem isso, `change` não dispara na segunda vez.
                      e.target.value = "";
                      if (arquivo !== undefined) void trocarFoto(arquivo);
                    }}
                  />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div className="crc-usuario-nome">{usuario.nome}</div>
                  <div className="crc-meta">{ROTULO_PAPEL[usuario.papel]}</div>
                </div>
                <Botao
                  variante="discreto"
                  pequeno
                  aria-label="Sair do CRC"
                  title="Sair"
                  onClick={() => {
                    void (async () => {
                      await sairDoCrc();
                      await carregarSessao();
                    })();
                  }}
                >
                  <LogOut size={17} aria-hidden="true" />
                </Botao>
              </div>

              {/* Se a troca falhar, a pessoa fica olhando o avatar antigo sem
                saber por quê. O aviso mora no próprio cartão, ao lado do que
                ela acabou de tentar mudar. */}
              {erroFoto !== null && (
                <p className="crc-usuario-erro" role="alert">
                  {erroFoto}
                </p>
              )}
            </div>
          </nav>

          {/*
            O FUNDO É UM BOTÃO, e não uma `div` com `onClick`: quem navega por
            teclado precisa alcançar "fechar" sem depender do mouse, e o leitor
            de tela precisa anunciar que existe uma saída.
          */}
          {menuAberto && (
            <button
              type="button"
              className="crc-menu-fundo"
              aria-label="Fechar menu"
              onClick={() => {
                setMenuAberto(false);
              }}
            />
          )}

          <main className="crc-conteudo" ref={setConteudoEl}>
            <div className="crc-barra-contexto" aria-label="Contexto da tela">
              {/*
                O BOTÃO SÓ EXISTE ONDE A GAVETA EXISTE — o CSS o esconde acima
                de 768 px, onde o menu está sempre visível e um botão para
                abri-lo seria um controle que não faz nada.
              */}
              <button
                type="button"
                className="crc-abrir-menu"
                aria-expanded={menuAberto}
                aria-controls="crc-menu-lateral"
                aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
                onClick={() => {
                  setMenuAberto((x) => !x);
                }}
              >
                <span aria-hidden="true">{menuAberto ? "✕" : "☰"}</span>
              </button>

              <div className="crc-barra-trilha">
                <ShieldCheck aria-hidden="true" />
                <strong>JP CRC</strong>
                <ChevronRight aria-hidden="true" />
                <span>{itemAtual.rotulo}</span>
              </div>
              <div className="crc-barra-acoes">
                <button
                  type="button"
                  className="crc-guia-botao"
                  aria-expanded={guiaAberto}
                  onClick={() => {
                    alternarGuia(!guiaAberto);
                  }}
                >
                  <Compass aria-hidden="true" />
                  <span>{guiaAberto ? "Ocultar guia" : "Como usar esta tela"}</span>
                </button>

                <div className="crc-atalho-dica" title="Use Ctrl+K ou ⌘K para abrir a busca global">
                  <Search aria-hidden="true" />
                  <span>Buscar ou navegar</span>
                  <kbd>Ctrl K</kbd>
                </div>
              </div>
            </div>

            {abaAtual !== "home" && !naFichaDoPaciente && (
              <header className="crc-cabecalho-pagina crc-cabecalho-premium">
                <div className="crc-cabecalho-icone" aria-hidden="true">
                  <IconeAtual />
                </div>
                <div className="crc-cabecalho-copy">
                  <div className="crc-sobretitulo">{guiaAtual.sobretitulo}</div>
                  <h1 className="crc-titulo-pagina">{itemAtual.rotulo}</h1>
                  <p className="crc-corpo">{guiaAtual.descricao}</p>
                </div>
                <div className="crc-legenda" aria-label={`Legenda de ${itemAtual.rotulo}`}>
                  {guiaAtual.legendas.map((legenda) => (
                    <span key={legenda.rotulo} className="crc-legenda-item" data-tom={legenda.tom}>
                      <span className="crc-legenda-ponto" aria-hidden="true" />
                      {legenda.rotulo}
                    </span>
                  ))}
                </div>
              </header>
            )}

            {guiaAberto && !naFichaDoPaciente && (
              <GuiaDaTela
                guia={guiaAtual}
                tela={itemAtual.rotulo}
                mapa={
                  abaAtual === "home"
                    ? permitidas.map((n) => ({
                        rotulo: n.rotulo,
                        paraQue: GUIA_ABAS[n.aba].paraQue,
                        icone: n.icone,
                      }))
                    : null
                }
                aoDesligar={() => {
                  alternarGuia(false);
                }}
              />
            )}

            {/*
            ============================================================
             A FRONTEIRA DO `Suspense` FICA AQUI, E NÃO UMA LINHA ACIMA.

             Acima do `<main>` ela desmontaria a casca — barra lateral,
             cabeçalho, barra de contexto — a cada troca de aba, e a tela
             piscaria em branco a cada clique. Foi exatamente isso que
             derrubou a tentativa anterior de dividir o pacote.

             Aqui dentro, quem some por um instante é só o conteúdo da
             aba. A pessoa continua vendo onde está.
            ============================================================
          */}
            <Suspense fallback={<TelaCarregando rotulo={itemAtual.rotulo} />}>
              {/*
              O `<Outlet />` ESTÁ DENTRO DO `<main>`, e isso não é detalhe de
              formatação: é o que garante que a barra lateral, o cabeçalho e o
              guia NUNCA desmontem ao trocar de tela. Se o limite do Suspense
              ficasse acima do shell, cada navegação apagaria a interface
              inteira e a redesenharia — que foi exatamente o defeito que a
              divisão do pacote introduziu uma vez.

              Aqui estavam as trinta telas, num `switch` de cem linhas. Elas
              agora são rotas: a Home em `crc/index.tsx`, as demais em
              `crc/$tela.tsx`.
            */}
              <Outlet />
            </Suspense>

            {/*
              A FOLHA VIVE NO LAYOUT, e não em cada tela.

              Ela é aberta a partir da fila, da agenda, do funil e das conversas
              — quatro telas. Montá-la em cada uma seria quatro cópias do mesmo
              painel, e quatro chances de uma delas esquecer de devolver o foco.
            */}
            {pacienteAberto !== null && abaAtual !== "pacientes" && (
              <Suspense fallback={null}>
                <FolhaDoPaciente patientId={pacienteAberto} aoFechar={fecharFicha} />
              </Suspense>
            )}
          </main>
        </div>
      </div>
    </ProvedorDoCrc>
  );
}

/* -------------------------------------------------------------------------- */
/* O intervalo entre clicar na aba e a tela existir                           */
/* -------------------------------------------------------------------------- */

/**
 * O que aparece enquanto o arquivo da tela chega.
 *
 * TRÊS DECISÕES, e cada uma corrige um jeito de isto ficar ruim:
 *
 *   TEM ALTURA. Um fallback de altura zero faz a página encolher e voltar, e o
 *   salto é mais desagradável do que a espera.
 *
 *   DIZ O NOME DA TELA. "Carregando…" sozinho não informa nada que a pessoa já
 *   não saiba; "Abrindo Inbox" confirma que o clique foi registrado, que é a
 *   dúvida real de quem clicou e não viu nada mudar.
 *
 *   `aria-busy` E `role="status"`. Para quem usa leitor de tela, um conteúdo
 *   que some sem anúncio é a tela tendo quebrado.
 */
function TelaCarregando({ rotulo }: { rotulo: string }) {
  return (
    <div
      className="crc-tela-carregando"
      role="status"
      aria-busy="true"
      aria-live="polite"
      style={{ minHeight: "60vh", display: "grid", placeItems: "center" }}
    >
      <p className="crc-vazio-texto">Abrindo {rotulo}…</p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Entrada                                                                    */
/* -------------------------------------------------------------------------- */

function TelaDeEntrada({ aoEntrar }: { aoEntrar: () => void }) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const acao = useAcao();

  const entrar = useCallback(async (): Promise<void> => {
    await acao.executar(() => entrarNoCrc({ data: { email, senha } }), aoEntrar);
  }, [acao, aoEntrar, email, senha]);

  return (
    <div className="crc-login">
      <section className="crc-login-apresentacao" aria-label="Sobre o JP CRC">
        <div className="crc-login-lockup">
          <Logo
            variante="lockup"
            fundo="escuro"
            altura={52}
            alt="JP Clínica Integrada Odontológica"
          />
        </div>

        <div className="crc-login-copy">
          <div className="crc-login-kicker">
            <Sparkles size={15} aria-hidden="true" />
            Central de relacionamento
          </div>
          <h1>Menos pacientes esquecidos. Mais cuidado que volta.</h1>
          <p>
            O JP CRC transforma faltas, cancelamentos e silêncios em uma operação clara: prioriza,
            automatiza, registra cada contato e mostra exatamente onde a equipe precisa agir.
          </p>

          <div className="crc-login-provas" aria-label="Principais recursos">
            <div className="crc-login-prova">
              <strong>Fila inteligente</strong>
              <span>Prioridade explicada, não uma caixa-preta.</span>
            </div>
            <div className="crc-login-prova">
              <strong>Automação segura</strong>
              <span>Contato com horário, cooldown e opt-out.</span>
            </div>
            <div className="crc-login-prova">
              <strong>Contexto completo</strong>
              <span>Paciente, conversa e resultado no mesmo fluxo.</span>
            </div>
          </div>
        </div>

        <div
          style={{
            position: "relative",
            zIndex: 1,
            color: "rgba(255,255,255,.52)",
            fontSize: ".75rem",
          }}
        >
          Uso interno • JP Clínica Integrada Odontológica
        </div>
      </section>

      <div className="crc-login-formulario">
        <form
          className="crc-login-cartao"
          onSubmit={(e) => {
            e.preventDefault();
            void entrar();
          }}
        >
          <div className="crc-login-mini-logo crc-marca" style={{ padding: 0 }}>
            <Logo
              variante="lockup"
              fundo="claro"
              altura={48}
              alt="JP Clínica Integrada Odontológica"
            />
            <span className="crc-modulo">CRC</span>
          </div>

          <div className="crc-sobretitulo">Acesso interno</div>
          <h2
            className="crc-titulo-pagina"
            style={{ fontSize: "2rem", marginBottom: "var(--crc-e2)" }}
          >
            Bem-vindo de volta.
          </h2>
          <p className="crc-corpo" style={{ marginBottom: "var(--crc-e6)" }}>
            Entre para continuar a operação da central de relacionamento da JP.
          </p>

          {acao.recado !== null && (
            <div style={{ marginBottom: "var(--crc-e4)" }}>
              <Aviso tom={acao.recado.tom}>{acao.recado.texto}</Aviso>
            </div>
          )}

          <div className="crc-pilha">
            <Campo rotulo="E-mail">
              {(id) => (
                <Entrada
                  id={id}
                  type="email"
                  autoComplete="username"
                  placeholder="seu@email.com"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                  }}
                />
              )}
            </Campo>

            <Campo rotulo="Senha">
              {(id) => (
                <Entrada
                  id={id}
                  type="password"
                  autoComplete="current-password"
                  placeholder="Sua senha"
                  required
                  value={senha}
                  onChange={(e) => {
                    setSenha(e.target.value);
                  }}
                />
              )}
            </Campo>

            <Botao type="submit" variante="primario" carregando={acao.rodando}>
              Entrar no CRC
            </Botao>
          </div>
        </form>
      </div>
    </div>
  );
}
