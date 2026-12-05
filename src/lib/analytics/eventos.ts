import { atribuicaoDaSessao, camposDeAtribuicao } from "./atribuicao";
import { ehPaginaSensivel, rotaInterna, tratamentoDaRota } from "./rotas";

/**
 * A CAMADA DE EVENTOS — uma ação do usuário, um evento.
 *
 * ============================================================================
 *  O DEFEITO QUE ESTE ARQUIVO FECHA: DUPLA E TRIPLA CONTAGEM.
 *
 *  Um clique em "Agendar avaliação" dentro de uma página de tratamento
 *  disparava TRÊS eventos — `whatsapp_click`, `schedule_click` e
 *  `treatment_cta_click` — e a tradução para a Meta mandava `Contact` no
 *  primeiro e `Lead` nos outros dois. Um único paciente virava um Contact e
 *  dois Leads.
 *
 *  Isso não é imprecisão de relatório. É o Google Ads e a Meta aprendendo que
 *  aquele clique valeu três conversões e subindo o lance para comprar mais
 *  cliques iguais — a clínica pagando mais caro por uma contagem que ela mesma
 *  inflou.
 * ============================================================================
 *
 * A REGRA, E ELA É CURTA: **`generate_lead` é a única conversão.** Tudo o mais
 * é analítico e não deve ser marcado como conversão em lugar nenhum.
 *
 *   generate_lead   contato com intenção comercial inequívoca — pedir avaliação
 *                   ou pedir valores/horários daquela avaliação. É o que o
 *                   Google Ads otimiza e o que vira `Lead` na Meta.
 *   contact_click   contato genérico, sem intenção comercial específica. Vira
 *                   `Contact`.
 *   os demais       leitura de funil. Nenhum vira conversão.
 *
 * `decidirEventoDeClique` devolve **no máximo um** evento. É função pura, e é
 * assim que "um clique não vira dois leads" vira um teste em vez de uma
 * intenção.
 */

export type Evento =
  | "generate_lead"
  | "contact_click"
  | "phone_click"
  | "treatment_view"
  | "form_start"
  | "form_submit"
  | "map_click"
  | "review_click"
  | "career_view"
  | "career_apply";

/** Por onde o contato aconteceu. Entra no evento, não na mensagem do paciente. */
export type Canal = "whatsapp" | "telefone" | "formulario";

export type DadosDeEvento = Record<string, string>;

/**
 * O DICIONÁRIO DE EVENTOS — a especificação que o código obedece e o documento
 * (`docs/auditoria/ANALYTICS-CONVERSOES.md`) espelha.
 *
 * Existe para que um evento ou parâmetro novo NÃO entre sem revisão de
 * privacidade: `eventos-contrato.test.ts` exige uma entrada por valor de `Evento`, exige
 * que cada parâmetro realmente emitido esteja em `parametros`, e exige que o
 * documento cite cada evento e cada parâmetro. Quem configura GTM/GA4 lê o
 * documento; quem mexe no código esbarra no teste.
 *
 *   meta            nome do evento padrão da Meta, quando há. Sem ele, o evento
 *                   NUNCA vai ao Pixel.
 *   parametros      TUDO o que pode viajar no `dataLayer` com este evento (o
 *                   `event_id` e a atribuição só vão em `generate_lead`).
 *
 * Todos os eventos passam por consentimento: o Consent Mode do GTM os trata como
 * negados até o "aceito", e o Pixel fica em `fbq('consent','revoke')`.
 */
const ATRIBUICAO = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "gclid",
  "fbclid",
  "gbraid",
  "wbraid",
  "landing_page",
] as const;
const DO_CLIQUE = ["origem", "rotulo", "pagina", "treatment"] as const;

export type EspecificacaoDeEvento = {
  /** Quando o evento é emitido. */
  gatilho: string;
  /** Evento padrão da Meta correspondente; ausente = nunca vai à Meta. */
  meta?: string;
  /** Parâmetros que podem acompanhar o evento no `dataLayer`. */
  parametros: readonly string[];
};

export const ESPECIFICACAO_DE_EVENTOS: Readonly<Record<Evento, EspecificacaoDeEvento>> = {
  generate_lead: {
    gatilho:
      "Clique em WhatsApp com pedido de avaliação/valores (lead_stage=intencao) ou envio do formulário (lead_stage=formulario_enviado). A única conversão.",
    meta: "Lead",
    parametros: [...ATRIBUICAO, "event_id", ...DO_CLIQUE, "formulario", "channel", "lead_stage"],
  },
  contact_click: {
    gatilho: "Clique em WhatsApp sem intenção comercial específica.",
    meta: "Contact",
    parametros: [...DO_CLIQUE, "channel"],
  },
  phone_click: {
    gatilho: "Clique em link tel:.",
    meta: "Contact",
    parametros: [...DO_CLIQUE, "channel"],
  },
  treatment_view: {
    // Sem `meta` de propósito: o ViewContent na Meta enviaria a URL de uma página
    // de tratamento (interesse de saúde) e nada que otimize Lead precisa dele.
    gatilho:
      "Abertura de página de tratamento (orgânica ou de anúncio), inclusive navegação interna.",
    parametros: ["pagina", "treatment"],
  },
  form_start: {
    gatilho: "Primeiro foco em campo de um formulário público.",
    parametros: ["pagina", "formulario"],
  },
  form_submit: {
    gatilho: "Envio de formulário público; acompanha o generate_lead, não é conversão.",
    parametros: ["pagina", "formulario"],
  },
  map_click: {
    gatilho: "Clique em link do Google Maps (rota).",
    parametros: [...DO_CLIQUE],
  },
  review_click: {
    gatilho: "Clique no selo/link de avaliações do Google.",
    parametros: [...DO_CLIQUE],
  },
  career_view: {
    gatilho: "Abertura de /carreiras ou de uma vaga.",
    parametros: ["pagina", "vaga"],
  },
  career_apply: {
    gatilho: "CTA para /trabalhe-conosco (etapa=cta) ou envio da candidatura (etapa=submit).",
    parametros: [...DO_CLIQUE, "formulario", "etapa", "vaga"],
  },
};

/**
 * De evento nosso para evento padrão da Meta — derivado da especificação acima.
 *
 * A Meta só otimiza campanha em cima do vocabulário dela — `generate_lead` não
 * entra em otimização de conversão; `Lead`, sim.
 *
 * O QUE FICA DE FORA FICA DE PROPÓSITO. `map_click`, `review_click` e os de
 * carreira são navegação, não intenção comercial: mandá-los como conversão
 * ensinaria o algoritmo a buscar quem procura endereço e quem procura emprego.
 * `form_submit` também fica fora, e por um motivo diferente — ele acompanha um
 * `generate_lead` na mesma ação, e mandar os dois seria reabrir a dupla
 * contagem por outra porta. `treatment_view` fica fora por privacidade (ver a
 * especificação).
 */
export const META_POR_EVENTO: Partial<Record<Evento, string>> = Object.fromEntries(
  (Object.entries(ESPECIFICACAO_DE_EVENTOS) as [Evento, EspecificacaoDeEvento][])
    .filter(([, e]) => e.meta !== undefined)
    .map(([nome, e]) => [nome, e.meta]),
);

/**
 * O que a Meta pode receber junto de um evento — e só isto.
 *
 * O `dataLayer` (GTM/GA4) recebe a carga completa, porque é nele que o
 * relatório de funil por tratamento é montado. A Meta, não: `treatment`,
 * `pagina`, `rotulo`, `origem`, `landing_page` e os UTMs (o `utm_term` de
 * busca paga é a própria palavra digitada, como "implante dentário") revelam o
 * interesse de uma pessoa num procedimento de saúde. A otimização de `Lead`
 * não precisa de nenhum deles; ela precisa do evento e do `eventID`.
 *
 * Lista de PERMITIDOS, e não de proibidos: um campo novo adicionado à carga
 * amanhã fica fora da Meta até alguém decidir, de propósito, que ele pode ir.
 */
const CAMPOS_PERMITIDOS_NA_META = new Set(["channel"]);

export function cargaParaMeta(carga: DadosDeEvento): DadosDeEvento {
  const saida: DadosDeEvento = {};
  for (const [chave, valor] of Object.entries(carga)) {
    if (CAMPOS_PERMITIDOS_NA_META.has(chave)) saida[chave] = valor;
  }
  return saida;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    /** O Pixel da Meta, quando configurado. Ver `VITE_META_PIXEL_ID`. */
    fbq?: (...args: unknown[]) => void;
  }
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Identidade do evento — o gancho para a Conversion API                      */
/* ────────────────────────────────────────────────────────────────────────── */

/**
 * Um identificador por conversão, para deduplicação browser/servidor.
 *
 * Hoje nada consome isto: não há Conversion API. Ele existe porque o dia em que
 * houver, o mesmo `generate_lead` vai chegar à Meta pelos dois caminhos, e sem
 * um `event_id` comum ela conta os dois. Adicionar depois exigiria mexer no
 * despacho de novo; adicionar agora custa oito linhas e nenhuma dependência.
 *
 * `crypto.randomUUID` existe em todo navegador que este site suporta; o resto é
 * rede de segurança — um id fraco é melhor do que uma exceção no meio de um CTA.
 */
function novoEventId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    /* segue para o alternativo */
  }
  return `jp-${String(Date.now())}-${Math.random().toString(36).slice(2, 10)}`;
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Despacho                                                                   */
/* ────────────────────────────────────────────────────────────────────────── */

/**
 * Registra um evento.
 *
 * SEM CONTAINER INSTALADO ELA NÃO FAZ NADA, e não lança. O `dataLayer` é um
 * array que o GTM lê quando chega; sem GTM ele só acumula em memória e morre
 * com a aba. Nenhum clique de WhatsApp depende disto para funcionar — é a
 * propriedade mais importante deste arquivo, e o E2E a verifica.
 */
export function rastrear(evento: Evento, dados: DadosDeEvento = {}): void {
  try {
    if (typeof window === "undefined") return;
    // Cinto de segurança: ferramenta interna (/rh, /crc) nunca emite evento de
    // medição, mesmo que algum chamador esqueça de checar.
    if (rotaInterna(window.location.pathname)) return;

    // Só a conversão leva a atribuição junto. Pendurá-la em `map_click` encheria
    // o relatório de colunas repetidas sem responder a pergunta nenhuma.
    const eventId = evento === "generate_lead" ? novoEventId() : null;
    const carga: DadosDeEvento =
      eventId !== null
        ? { ...camposDeAtribuicao(atribuicaoDaSessao()), event_id: eventId, ...dados }
        : { ...dados };

    window.dataLayer ??= [];
    window.dataLayer.push({ event: evento, ...carga });

    const meta = META_POR_EVENTO[evento];
    // Página que revela saúde nunca fala com a Meta, nem com o Pixel já
    // carregado por uma navegação interna: a URL vai junto do evento (ver
    // `ehPaginaSensivel`). O `dataLayer` acima segue valendo para o GA4.
    if (
      meta !== undefined &&
      typeof window.fbq === "function" &&
      !ehPaginaSensivel(window.location.pathname)
    ) {
      // `eventID` (camelCase) é o nome que a Meta espera, e é o que faz o
      // evento do navegador casar com o do servidor quando houver CAPI.
      const paraMeta = cargaParaMeta(carga);
      if (eventId !== null) window.fbq("track", meta, paraMeta, { eventID: eventId });
      else window.fbq("track", meta, paraMeta);
    }
  } catch {
    // Medição nunca pode derrubar um CTA. Se falhar, falha calada.
  }
}

/* ────────────────────────────────────────────────────────────────────────── */
/* A decisão — pura, e por isso testável                                      */
/* ────────────────────────────────────────────────────────────────────────── */

export type Clique = {
  /** O `href` do link clicado. */
  href: string;
  /** O texto visível, já aparado. Entra no relatório, não na decisão de lead. */
  rotulo: string;
  /** De que seção partiu: o `id` do ancestral mais próximo, `topo` ou `rodape`. */
  origem: string;
  /** O caminho da página onde o clique aconteceu. */
  pathname: string;
};

export type EventoPlanejado = { evento: Evento; dados: DadosDeEvento };

/**
 * A intenção é lida da MENSAGEM, não do rótulo visível.
 *
 * Um pedido explícito de avaliação é lead. Numa landing paga, pedir valores,
 * horários e como funciona essa avaliação também é intenção comercial
 * inequívoca: a pessoa saiu da página de um tratamento para conversar com a
 * recepção sobre o próximo passo. Já "fiquei com uma dúvida" continua sendo
 * contato genérico e não vira conversão.
 */
function pedeLeadComercial(href: string): boolean {
  try {
    const texto = decodeURIComponent(href.split("text=")[1] ?? "");
    return /agendar uma avalia|saber valores, horários e como funciona a avalia/iu.test(texto);
  } catch {
    return false;
  }
}

/**
 * Link para o Google Maps, decidido pelo host da URL e não por um trecho do
 * texto: `href.includes("maps.google.com")` também aceitaria
 * `https://outro.site/?maps.google.com` (alerta do CodeQL
 * js/incomplete-url-substring-sanitization).
 */
function ehLinkDoGoogleMaps(href: string): boolean {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return false;
  }
  if (url.hostname === "maps.google.com") return true;
  return (
    (url.hostname === "www.google.com" || url.hostname === "google.com") &&
    url.pathname.startsWith("/maps")
  );
}

/**
 * Qual evento — UM — este clique produz. `null` quando não produz nenhum.
 *
 * A ordem dos testes é a ordem de especificidade, e cada ramo termina em
 * `return`. Não existe caminho neste corpo que devolva dois eventos: é isso que
 * `eventos.test.ts` fixa, e é isso que impedia a conversão de ser contada três
 * vezes.
 */
export function decidirEventoDeClique(clique: Clique): EventoPlanejado | null {
  const { href, rotulo, origem, pathname } = clique;
  const tratamento = tratamentoDaRota(pathname);
  const comum: DadosDeEvento = { origem, rotulo, pagina: pathname };
  if (tratamento !== null) comum["treatment"] = tratamento;

  if (href.includes("wa.me")) {
    // Intenção comercial específica é lead; "tirar uma dúvida" continua sendo
    // contato. Assim a campanha aprende com quem realmente iniciou uma conversa
    // sobre avaliação, sem inflar qualquer clique genérico em WhatsApp.
    return pedeLeadComercial(href)
      ? // `lead_stage` separa no relatório o CLIQUE (intenção) do lead recebido,
        // que só o CRC confirma. O nome do evento fica, para não quebrar a
        // conversão já configurada no Ads; ver ANALYTICS-CONVERSOES.md.
        {
          evento: "generate_lead",
          dados: { ...comum, channel: "whatsapp", lead_stage: "intencao" },
        }
      : { evento: "contact_click", dados: { ...comum, channel: "whatsapp" } };
  }

  if (href.startsWith("tel:")) {
    return { evento: "phone_click", dados: { ...comum, channel: "telefone" } };
  }

  if (ehLinkDoGoogleMaps(href)) {
    // O selo de avaliações aponta para a ficha no Maps (maps.google.com/?cid=…).
    // Diferenciar pelo texto evita contar clique no selo ("N avaliações") como
    // pedido de rota.
    return /avalia|★|estrela/iu.test(rotulo)
      ? { evento: "review_click", dados: comum }
      : { evento: "map_click", dados: comum };
  }

  if (href.includes("google.com/search") || href.includes("g.page")) {
    return { evento: "review_click", dados: comum };
  }

  if (href.startsWith("/trabalhe-conosco") || href.includes("/trabalhe-conosco?")) {
    return { evento: "career_apply", dados: { ...comum, etapa: "cta" } };
  }

  return null;
}
