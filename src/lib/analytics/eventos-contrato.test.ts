/**
 * CONTRATO DO DATALAYER E DO CONSENTIMENTO.
 *
 * Três coisas que um evento novo costuma quebrar sem ninguém ver:
 *   1. o dicionário (`ESPECIFICACAO_DE_EVENTOS`) e o documento divergirem do
 *      que o código realmente empurra;
 *   2. um parâmetro novo (talvez um dado pessoal) entrar no `dataLayer` sem
 *      revisão;
 *   3. o consentimento nascer permitido, ou a Meta receber evento de página
 *      que revela saúde.
 */
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

import { afterEach, describe, expect, it, vi } from "vitest";

import { AVALIACOES } from "@/lib/jp";

import {
  decidirEventoDeClique,
  ESPECIFICACAO_DE_EVENTOS,
  META_POR_EVENTO,
  rastrear,
  type Evento,
} from "./eventos";
import { rastrearEnvioDeFormulario } from "./formulario";
import { SCRIPT_CONSENTIMENTO } from "./scripts";

type Item = Record<string, unknown>;

const EVENTOS = Object.keys(ESPECIFICACAO_DE_EVENTOS) as Evento[];

function emPagina(pathname: string, search = "") {
  const dataLayer: Item[] = [];
  const fbq = vi.fn();
  vi.stubGlobal("window", { location: { pathname, search }, dataLayer, fbq });
  return { dataLayer, fbq };
}

const form = { id: "form-contato", getAttribute: () => null } as unknown as HTMLFormElement;
const wa = (texto: string) => `https://wa.me/5511976165117?text=${encodeURIComponent(texto)}`;

describe("dicionário de eventos", () => {
  it("todo evento da Meta existe no dicionário e o treatment_view não vai à Meta", () => {
    for (const nome of Object.keys(META_POR_EVENTO)) expect(EVENTOS).toContain(nome);
    expect(META_POR_EVENTO).toEqual({
      generate_lead: "Lead",
      contact_click: "Contact",
      phone_click: "Contact",
    });
  });

  it("generate_lead é o único evento que leva atribuição e event_id", () => {
    const comAtribuicao = EVENTOS.filter((e) =>
      ESPECIFICACAO_DE_EVENTOS[e].parametros.includes("event_id"),
    );
    expect(comAtribuicao).toEqual(["generate_lead"]);
  });

  it("nenhum parâmetro permitido é dado pessoal", () => {
    const proibidos = /nome|telefone|phone|email|cpf|mensagem|message|sintoma|diagnostico/iu;
    for (const e of EVENTOS) {
      for (const p of ESPECIFICACAO_DE_EVENTOS[e].parametros) expect(p).not.toMatch(proibidos);
    }
  });
});

describe("o que o código realmente empurra está no dicionário", () => {
  afterEach(() => vi.unstubAllGlobals());

  function conferir(camada: Item[]) {
    expect(camada.length).toBeGreaterThan(0);
    for (const item of camada) {
      const nome = item["event"] as Evento;
      const permitidos = new Set(ESPECIFICACAO_DE_EVENTOS[nome].parametros);
      for (const chave of Object.keys(item)) {
        if (chave === "event") continue;
        expect(permitidos.has(chave), `${nome}.${chave}`).toBe(true);
      }
    }
  }

  const CLIQUES = [
    { href: wa("Olá! Gostaria de agendar uma avaliação."), rotulo: "Agendar" },
    { href: wa("Olá! Fiquei com uma dúvida."), rotulo: "WhatsApp" },
    { href: "tel:+551128001234", rotulo: "Ligar" },
    { href: "https://www.google.com/maps/place/x", rotulo: `${AVALIACOES.total} avaliações` },
    { href: "https://www.google.com/maps/dir/?api=1", rotulo: "Como chegar" },
    { href: "/trabalhe-conosco", rotulo: "Trabalhe conosco" },
  ];

  it.each(["/", "/tratamentos/ortodontia", "/implante-dentario", "/conteudo/gengiva-sangrando"])(
    "cliques em %s",
    (pathname) => {
      const { dataLayer } = emPagina(pathname);
      for (const c of CLIQUES) {
        const plano = decidirEventoDeClique({ ...c, origem: "hero", pathname });
        if (plano !== null) rastrear(plano.evento, plano.dados);
      }
      conferir(dataLayer);
    },
  );

  it.each(["/", "/tratamentos/ortodontia", "/trabalhe-conosco"])(
    "envio de formulário em %s",
    (pathname) => {
      const { dataLayer } = emPagina(pathname, "?vaga=recepcao");
      rastrearEnvioDeFormulario(form);
      conferir(dataLayer);
    },
  );

  it("generate_lead leva event_id", () => {
    const { dataLayer } = emPagina("/");
    rastrear("generate_lead", { channel: "formulario" });
    expect(dataLayer[0]?.["event_id"]).toEqual(expect.any(String));
  });
});

describe("Meta e páginas sensíveis", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    "/conteudo/gengiva-sangrando",
    "/conteudo",
    "/tratamentos/implantes-dentarios",
    "/implante-dentario",
  ])("em %s o dataLayer recebe o evento e o fbq não é chamado", (pathname) => {
    const { dataLayer, fbq } = emPagina(pathname);
    rastrear("generate_lead", { channel: "whatsapp" });
    rastrear("contact_click", { channel: "whatsapp" });
    expect(dataLayer).toHaveLength(2);
    expect(fbq).not.toHaveBeenCalled();
  });

  it("na home o Lead vai à Meta só com channel e eventID", () => {
    const { fbq } = emPagina("/");
    rastrear("generate_lead", { channel: "whatsapp", pagina: "/", utm_term: "x" });
    expect(fbq).toHaveBeenCalledTimes(1);
    const [acao, nome, carga, opcoes] = fbq.mock.calls[0] as unknown[];
    expect([acao, nome, carga]).toEqual(["track", "Lead", { channel: "whatsapp" }]);
    expect(opcoes).toEqual({ eventID: expect.any(String) });
  });

  it("treatment_view nunca chama o fbq, nem fora de página sensível", () => {
    const { fbq } = emPagina("/");
    rastrear("treatment_view", { pagina: "/tratamentos/x", treatment: "x" });
    expect(fbq).not.toHaveBeenCalled();
  });
});

describe("privacidade: nenhum parâmetro carrega conteúdo clínico, telefone, e-mail ou CPF", () => {
  afterEach(() => vi.unstubAllGlobals());

  /**
   * LISTA FECHADA de parâmetros que podem existir em QUALQUER evento. Um
   * parâmetro novo reprova aqui até alguém, de propósito, decidir (com a
   * revisão de privacidade/jurídico) que ele pode entrar. Atualizar também o
   * ANALYTICS-CONVERSOES.md.
   */
  const PARAMETROS_APROVADOS = new Set([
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
    "event_id",
    "origem",
    "rotulo",
    "pagina",
    "treatment",
    "formulario",
    "channel",
    "lead_stage",
    "etapa",
    "vaga",
  ]);

  /**
   * Os ÚNICOS parâmetros que, sozinhos, revelam interesse em saúde: o
   * tratamento da página, o caminho dela, a palavra digitada na busca paga e a
   * URL de entrada. Fixados aqui para que ninguém acrescente outro sem
   * perceber. Se o jurídico mandar tirar `treatment`/`utm_term` do
   * `generate_lead`, a mudança é neste teste, em `eventos.ts` e no documento.
   */
  const INTERESSE_EM_SAUDE = ["landing_page", "pagina", "treatment", "utm_term"];

  it("todo parâmetro de todo evento está na lista aprovada", () => {
    for (const e of EVENTOS) {
      for (const p of ESPECIFICACAO_DE_EVENTOS[e].parametros) {
        expect(PARAMETROS_APROVADOS.has(p), `${e}.${p}`).toBe(true);
      }
    }
  });

  it("os parâmetros de interesse em saúde são exatamente os quatro documentados", () => {
    const emUso = new Set(EVENTOS.flatMap((e) => ESPECIFICACAO_DE_EVENTOS[e].parametros));
    for (const p of INTERESSE_EM_SAUDE) expect(emUso.has(p), p).toBe(true);
    // Os demais parâmetros não podem ser de conteúdo livre: são rótulos fixos,
    // identificadores opacos ou nomes de página/seção.
    const livres = [...emUso].filter(
      (p) =>
        !INTERESSE_EM_SAUDE.includes(p) && /text|mensagem|message|obs|queixa|sintoma/iu.test(p),
    );
    expect(livres).toEqual([]);
  });

  it("nenhum nome de parâmetro sugere nome, telefone, e-mail, CPF, mensagem ou sintoma", () => {
    const proibidos =
      /(^|_)(nome|name|tel|fone|phone|mail|email|cpf|rg|doc|mensagem|message|texto|text|obs|sintoma|diagnostico|queixa|dor)($|_)/iu;
    for (const p of PARAMETROS_APROVADOS) expect(p, p).not.toMatch(proibidos);
  });

  const TELEFONE = /(?:\+?55\s?)?\(?\d{2}\)?[\s-]?9?\d{4}[\s-]?\d{4}/u;
  const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/u;
  const CPF = /\d{3}\.?\d{3}\.?\d{3}-?\d{2}/u;
  const CLINICO =
    /\b(dor|sangr\w*|infec\w*|inchad\w*|abscess\w*|fratur\w*|quebrou|sensibilidade|c[aá]rie|gengivite|periodontite|sintoma\w*)\b/iu;

  it("os valores realmente empurrados não têm telefone, e-mail, CPF, texto clínico nem a mensagem", () => {
    const { dataLayer } = emPagina("/implante-dentario", "?utm_source=google");
    const mensagens = [
      "Olá! Vi a página sobre Implantes dentários no site da JP Clínica Odontológica e gostaria de agendar uma avaliação.",
      "Olá! Vim pelo site da JP e fiquei com uma dúvida.",
    ];
    for (const m of mensagens) {
      const plano = decidirEventoDeClique({
        href: wa(m),
        rotulo: "Agendar avaliação",
        origem: "hero",
        pathname: "/implante-dentario",
      });
      if (plano !== null) rastrear(plano.evento, plano.dados);
    }
    const tel = decidirEventoDeClique({
      href: "tel:+551139759902",
      rotulo: "Ligar",
      origem: "topo",
      pathname: "/",
    });
    if (tel !== null) rastrear(tel.evento, tel.dados);
    rastrearEnvioDeFormulario(form);

    expect(dataLayer.length).toBeGreaterThan(0);
    for (const item of dataLayer) {
      for (const [chave, valor] of Object.entries(item)) {
        if (chave === "event") continue;
        expect(PARAMETROS_APROVADOS.has(chave), chave).toBe(true);
        // `event_id` e click ids são identificadores opacos, não telefone.
        if (chave === "event_id" || chave.endsWith("clid")) continue;
        const v = String(valor);
        expect(v, `${String(item["event"])}.${chave}`).not.toMatch(TELEFONE);
        expect(v, chave).not.toMatch(EMAIL);
        expect(v, chave).not.toMatch(CPF);
        expect(v, chave).not.toMatch(CLINICO);
        // O texto da mensagem do WhatsApp nunca vira parâmetro.
        expect(v, chave).not.toMatch(/gostaria de agendar|fiquei com uma d[uú]vida/iu);
      }
    }
  });

  it.each(["/rh", "/rh/candidaturas", "/crc", "/crc/inbox"])(
    "rastrear() em %s (rota interna) não empurra nada nem chama o fbq",
    (pathname) => {
      const { dataLayer, fbq } = emPagina(pathname);
      rastrear("generate_lead", { channel: "whatsapp" });
      rastrear("contact_click", { channel: "whatsapp" });
      rastrear("phone_click", { channel: "telefone" });
      expect(dataLayer).toEqual([]);
      expect(fbq).not.toHaveBeenCalled();
    },
  );

  it.each(["/rhum", "/crc-vitrine"])("rastrear() em %s (pública) continua emitindo", (pathname) => {
    const { dataLayer } = emPagina(pathname);
    rastrear("contact_click", { channel: "whatsapp" });
    expect(dataLayer).toHaveLength(1);
  });
});

describe("consentimento no <head>", () => {
  function rodar(guardado: string | null) {
    const dataLayer: unknown[] = [];
    const sandbox: Record<string, unknown> = {
      dataLayer,
      localStorage: { getItem: () => guardado },
    };
    sandbox["window"] = sandbox;
    runInNewContext(SCRIPT_CONSENTIMENTO, sandbox);
    return (sandbox["dataLayer"] as unknown[]).map((a) => Array.from(a as ArrayLike<unknown>));
  }

  it("o padrão nasce com os quatro sinais negados", () => {
    const [primeiro, ...resto] = rodar(null);
    expect(primeiro?.slice(0, 2)).toEqual(["consent", "default"]);
    expect(primeiro?.[2]).toMatchObject({
      ad_storage: "denied",
      analytics_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    expect(resto).toEqual([]);
  });

  it("recusado ou desconhecido não concede nada", () => {
    expect(rodar("recusado")).toHaveLength(1);
    expect(rodar("talvez")).toHaveLength(1);
  });

  it("aceito sobe como update DEPOIS do default", () => {
    const [d, u] = rodar("aceito");
    expect(d?.slice(0, 2)).toEqual(["consent", "default"]);
    expect(u?.slice(0, 2)).toEqual(["consent", "update"]);
    expect(u?.[2]).toMatchObject({ analytics_storage: "granted", ad_storage: "granted" });
  });

  it("ad_personalization nunca é concedido, nem com o aceite (site de saúde)", () => {
    for (const escolha of ["aceito", "recusado", null]) {
      for (const comando of rodar(escolha)) {
        const sinaisDoComando = comando[2] as Record<string, unknown> | undefined;
        expect(sinaisDoComando?.["ad_personalization"]).toBe("denied");
      }
    }
    expect(SCRIPT_CONSENTIMENTO).not.toMatch(/ad_personalization:'granted'/u);
  });
});

describe("documento ANALYTICS-CONVERSOES.md espelha o código", () => {
  const doc = readFileSync(
    new URL("../../../docs/auditoria/ANALYTICS-CONVERSOES.md", import.meta.url),
    "utf-8",
  );
  const linhas = doc.split("\n").filter((l) => l.startsWith("| `"));

  // O prettier alinha as colunas da tabela, então a célula é comparada aparada.
  const linhaDe = (evento: string) =>
    linhas.find((l) => l.split("|")[1]?.trim() === `\`${evento}\``);

  it.each(EVENTOS)("%s: linha própria com todos os parâmetros", (evento) => {
    const linha = linhaDe(evento);
    expect(linha, `sem linha para ${evento}`).toBeDefined();
    const colunas = (linha ?? "").split("|").map((c) => c.trim());
    // | evento | gatilho | parâmetros | destino | não enviado |
    const parametros = [...(colunas[3] ?? "").matchAll(/`([^`]+)`/gu)].map((m) => m[1]);
    expect(new Set(parametros)).toEqual(new Set(ESPECIFICACAO_DE_EVENTOS[evento].parametros));
  });

  it("não documenta evento que o código não tem", () => {
    const nomes = linhas.map((l) => /^\| `([^`]+)`/u.exec(l)?.[1]);
    for (const n of nomes) expect(EVENTOS).toContain(n);
  });

  it("diz qual evento vai à Meta", () => {
    for (const [evento, meta] of Object.entries(META_POR_EVENTO)) {
      expect(linhaDe(evento) ?? "").toContain(`Meta \`${meta}\``);
    }
  });
});
