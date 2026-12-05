import { generateKeyPairSync, createVerify } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, describe, expect, it } from "vitest";

import { ErroFatalCredencial } from "../monitor/http";
import {
  agregar,
  consultasOcultas,
  marcaPorTipoDePagina,
  porTipoDePagina,
  separarPorGrupo,
  tipoDaPagina,
  topConsultas,
  type LinhaApi,
} from "./agregar";
import { assinarJwt, lerCredenciais, ClienteSearchConsole } from "./cliente";
import { diasProvisorios, diasSemDado, janelaSemanal, semanaIso } from "./janela";
import { classificarConsulta, consultaSensivel } from "./marca";
import { gravarRelatorio } from "./registro";
import { gerarRelatorio, renderizarMarkdown } from "./relatorio";

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});
const EMAIL = "leitor@jp-teste.iam.gserviceaccount.com";
const ENV_OK = {
  GSC_CREDENCIAIS_JSON: JSON.stringify({ client_email: EMAIL, private_key: privateKey }),
};
const HOJE = new Date("2026-12-04T12:00:00Z");

describe("janela", () => {
  it("termina 3 dias antes de hoje e tem 7 dias, de forma determinística", () => {
    expect(janelaSemanal(HOJE)).toEqual({
      inicio: "2026-11-25",
      fim: "2026-12-01",
      atrasoDias: 3,
      dias: 7,
    });
    expect(janelaSemanal(HOJE)).toEqual(janelaSemanal(new Date(HOJE)));
  });

  it("atravessa virada de mês e de ano", () => {
    const j = janelaSemanal(new Date("2027-01-02T00:00:00Z"));
    expect(j).toMatchObject({ inicio: "2026-12-24", fim: "2026-12-30" });
  });

  it("semana ISO", () => {
    expect(semanaIso("2026-12-01")).toBe("2026-W49");
    expect(semanaIso("2027-01-01")).toBe("2026-W53");
    expect(semanaIso("2026-01-04")).toBe("2026-W01");
  });

  it("dia sem linha é 'sem dado', e os recentes são provisórios", () => {
    const j = janelaSemanal(HOJE);
    expect(diasSemDado(j, ["2026-11-28", "2026-11-30"])).toHaveLength(5);
    expect(diasProvisorios(j, HOJE)).toEqual([]);
    expect(diasProvisorios(j, HOJE, 5)).toEqual(["2026-11-30", "2026-12-01"]);
  });
});

describe("classificador de marca", () => {
  it.each([
    "jp clinica odontologica",
    "jp clínica freguesia do ó",
    "jpclinicaodontologica.com.br",
    "JP Clínica Integrada",
    "jp clinca odontologica",
    "clinica jp",
  ])("%s é marca", (q) => expect(classificarConsulta(q)).toBe("marca"));

  it("separa 'jp odonto' como homônimo", () => {
    expect(classificarConsulta("jp odonto")).toBe("homonimo");
    expect(classificarConsulta("jpodonto freguesia")).toBe("homonimo");
  });

  it.each(["dentista freguesia do ó", "implante dentário preço", "clareamento dental"])(
    "%s não é marca",
    (q) => expect(classificarConsulta(q)).toBe("nao_marca"),
  );

  it("filtra e-mail e sequências de dígitos, mas não consultas comuns", () => {
    expect(consultaSensivel("joao@x.com dentista")).toBe(true);
    expect(consultaSensivel("(11) 97616-5117")).toBe(true);
    expect(consultaSensivel("123.456.789-09")).toBe(true);
    expect(consultaSensivel("dentista 24 horas")).toBe(false);
  });
});

const L = (keys: string[], clicks: number, impressions: number, position: number): LinhaApi => ({
  keys,
  clicks,
  impressions,
  position,
  ctr: clicks / impressions,
});

describe("agregação", () => {
  it("CTR = Σcliques/Σimpressões e posição ponderada por impressões", () => {
    const m = agregar([L(["a"], 10, 100, 1), L(["b"], 0, 300, 5)]);
    expect(m.ctr).toBeCloseTo(10 / 400);
    expect(m.ctr).not.toBeCloseTo((0.1 + 0) / 2);
    expect(m.posicaoMedia).toBeCloseTo((1 * 100 + 5 * 300) / 400);
  });

  it("sem impressões: null, nunca 0", () => {
    const m = agregar([]);
    expect(m.ctr).toBeNull();
    expect(m.posicaoMedia).toBeNull();
  });

  it("consultas ocultas = total − soma por consulta", () => {
    const total = agregar([{ clicks: 50, impressions: 1000, position: 4 }]);
    const visiveis = agregar([L(["a"], 30, 600, 3), L(["b"], 10, 150, 5)]);
    expect(consultasOcultas(total, visiveis)).toEqual({
      cliques: 10,
      impressoes: 250,
      fracaoImpressoes: 0.25,
    });
  });

  it("separa por grupo e por tipo de página", () => {
    const g = separarPorGrupo([
      L(["jp clinica"], 5, 10, 1),
      L(["dentista freguesia"], 1, 100, 8),
      L(["jp odonto"], 0, 7, 3),
    ]);
    expect(g.marca.cliques).toBe(5);
    expect(g.nao_marca.impressoes).toBe(100);
    expect(g.homonimo.impressoes).toBe(7);

    expect(tipoDaPagina("https://www.jpclinicaodontologica.com.br/")).toBe("home");
    expect(tipoDaPagina("https://x.com/tratamentos/implantes-dentarios")).toBe("tratamentos");
    expect(tipoDaPagina("https://x.com/conteudo/dor-de-dente-a-noite")).toBe("artigos");
    expect(tipoDaPagina("https://x.com/como-chegar/")).toBe("como_chegar");
    expect(porTipoDePagina([L(["https://x.com/sobre"], 2, 20, 2)]).sobre.cliques).toBe(2);
    expect(
      marcaPorTipoDePagina([L(["https://x.com/", "jp clinica"], 3, 6, 1)]).home.marca.cliques,
    ).toBe(3);
  });

  it("top de consultas descarta as sensíveis e conta quantas", () => {
    const t = topConsultas([L(["dentista"], 1, 10, 2), L(["11976165117"], 1, 1, 1)]);
    expect(t.itens.map((i) => i.consulta)).toEqual(["dentista"]);
    expect(t.descartadasPorPrivacidade).toBe(1);
  });
});

describe("credenciais e JWT", () => {
  it("nada configurado = null; par e-mail/chave com \\n literal funciona", () => {
    expect(lerCredenciais({})).toBeNull();
    const c = lerCredenciais({
      GSC_CLIENT_EMAIL: EMAIL,
      GSC_PRIVATE_KEY: privateKey.replaceAll("\n", "\\n"),
    });
    expect(c?.privateKey).toBe(privateKey);
  });

  it("malformada lança erro que não ecoa o conteúdo", () => {
    expect(() => lerCredenciais({ GSC_CREDENCIAIS_JSON: "{lixo-secreto" })).toThrow(
      "credenciais_malformadas",
    );
  });

  it("JWT RS256 com escopo somente leitura, verificável com a chave pública", () => {
    const jwt = assinarJwt({ clientEmail: EMAIL, privateKey }, 1_000);
    const [h, c, s] = jwt.split(".");
    expect(JSON.parse(Buffer.from(h ?? "", "base64url").toString())).toEqual({
      alg: "RS256",
      typ: "JWT",
    });
    const corpo = JSON.parse(Buffer.from(c ?? "", "base64url").toString());
    expect(corpo).toMatchObject({
      iss: EMAIL,
      scope: "https://www.googleapis.com/auth/webmasters.readonly",
      iat: 1_000,
      exp: 4_600,
    });
    const v = createVerify("RSA-SHA256");
    v.update(`${h}.${c}`);
    expect(v.verify(publicKey, Buffer.from(s ?? "", "base64url"))).toBe(true);
  });
});

// ---- fixtures das respostas da API ------------------------------------------
const TOTAL = { rows: [{ clicks: 50, impressions: 1000, ctr: 0.05, position: 6 }] };
const POR_DATA = {
  rows: ["2026-11-28", "2026-11-29", "2026-11-30"].map((d) => L([d], 10, 300, 6)),
}; // 12-01 e a série terminam sem linha: dia sem dado
const POR_CONSULTA = {
  rows: [
    L(["jp clinica odontologica"], 30, 200, 1.2),
    L(["dentista freguesia do ó"], 10, 600, 7),
    L(["11976165117"], 1, 2, 1),
  ],
};
const POR_PAGINA = {
  rows: [L(["https://www.jpclinicaodontologica.com.br/"], 40, 700, 4)],
};
const POR_PAGINA_CONSULTA = {
  rows: [L(["https://www.jpclinicaodontologica.com.br/", "jp clinica odontologica"], 30, 200, 1.2)],
};
const SITEMAPS = {
  sitemap: [
    {
      path: "https://www.jpclinicaodontologica.com.br/sitemap.xml",
      lastDownloaded: "2026-12-03T10:00:00Z",
      errors: "0",
      warnings: "0",
      contents: [{ type: "web", submitted: "30" }],
    },
  ],
};

type Roteador = { chamadas: string[]; fetch: typeof fetch };

function falso(opcoes: { statusApi?: number; statusToken?: number } = {}): Roteador {
  const chamadas: string[] = [];
  const f = (url: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const u = String(url);
    chamadas.push(u);
    const json = (o: unknown, status = 200) =>
      Promise.resolve(new Response(JSON.stringify(o), { status }));
    if (u.includes("oauth2.googleapis.com")) {
      return opcoes.statusToken
        ? json({}, opcoes.statusToken)
        : json({ access_token: "token-de-teste" });
    }
    if (opcoes.statusApi) return json({}, opcoes.statusApi);
    if (u.endsWith("/sitemaps")) return json(SITEMAPS);
    if (u.includes("urlInspection"))
      return json({
        inspectionResult: {
          indexStatusResult: {
            verdict: "PASS",
            coverageState: "Enviada e indexada",
            googleCanonical: "https://www.jpclinicaodontologica.com.br/",
            userCanonical: "https://www.jpclinicaodontologica.com.br/",
          },
        },
      });
    const dims = (JSON.parse(String(init?.body)) as { dimensions: string[] }).dimensions.join(",");
    const tabela: Record<string, unknown> = {
      "": TOTAL,
      date: POR_DATA,
      query: POR_CONSULTA,
      page: POR_PAGINA,
      "page,query": POR_PAGINA_CONSULTA,
    };
    return json(tabela[dims] ?? { rows: [] });
  };
  return { chamadas, fetch: f as typeof fetch };
}

const cliente = (r: Roteador) => ({
  fetchImpl: r.fetch,
  dormir: () => Promise.resolve(),
  aleatorio: () => 0,
  agora: () => HOJE.getTime(),
});

describe("relatório", () => {
  it("sem credenciais: status sem_credenciais, nenhum número e nenhuma rede", async () => {
    const r = falso();
    const rel = await gerarRelatorio({
      env: {},
      hoje: HOJE,
      runId: "r1",
      cliente: cliente(r),
    });
    expect(rel.status).toBe("sem_credenciais");
    expect(rel.mensagem).toBe("indisponível: sem credenciais");
    expect(rel.numeros).toBeNull();
    expect(rel.sitemaps).toBeNull();
    expect(r.chamadas).toEqual([]);
    expect(renderizarMarkdown(rel)).toContain("Indisponível não é zero");
    expect(renderizarMarkdown(rel)).not.toMatch(/\| Total \|/u);
  });

  it("caminho feliz: marca × não marca, ocultos, período e fonte gravados", async () => {
    const r = falso();
    const rel = await gerarRelatorio({
      env: ENV_OK,
      hoje: HOJE,
      runId: "r2",
      inspecionar: 2,
      cliente: cliente(r),
    });
    expect(rel.status).toBe("ok");
    expect(rel.periodo).toMatchObject({ inicio: "2026-11-25", fim: "2026-12-01" });
    expect(rel.fonte).toContain("Search Console API");
    expect(rel.dataState).toBe("final");
    const n = rel.numeros;
    expect(n?.total.cliques).toBe(50);
    expect(n?.porGrupo.marca.cliques).toBe(30);
    expect(n?.porGrupo.nao_marca.impressoes).toBe(602); // 600 + a consulta sensível, que só sai das listas
    // ocultos = total − soma das linhas por consulta (200+600+2 = 802)
    expect(n?.consultasOcultas.impressoes).toBe(198);
    expect(n?.consultasOcultas.cliques).toBe(9);
    expect(n?.consultasDescartadasPorPrivacidade).toBe(1);
    expect(JSON.stringify(rel)).not.toContain("11976165117");
    expect(rel.atraso?.ultimaDataComDado).toBe("2026-11-30");
    expect(rel.atraso?.diasSemDado).toContain("2026-12-01");
    expect(rel.sitemaps?.[0]?.erros).toBe(0);
    expect(rel.sitemaps?.[0]?.porTipo[0]).toEqual({ tipo: "web", enviadas: 30, indexadas: null });
    expect(rel.inspecoes).toHaveLength(2);
    expect(rel.inspecoes?.[0]?.canonicalDiverge).toBe(false);
    expect(r.chamadas.filter((u) => u.includes("urlInspection"))).toHaveLength(2);
  });

  it("sem --inspecionar não chama a inspeção", async () => {
    const r = falso();
    await gerarRelatorio({ env: ENV_OK, hoje: HOJE, runId: "r3", cliente: cliente(r) });
    expect(r.chamadas.some((u) => u.includes("urlInspection"))).toBe(false);
  });

  it("403 vira sem_permissao e NÃO repete a chamada", async () => {
    const r = falso({ statusApi: 403 });
    const rel = await gerarRelatorio({ env: ENV_OK, hoje: HOJE, runId: "r4", cliente: cliente(r) });
    expect(rel.status).toBe("sem_permissao");
    expect(rel.numeros).toBeNull();
    // 1 token + 5 consultas paralelas, uma tentativa cada (nenhum retry).
    expect(r.chamadas.length).toBeLessThanOrEqual(6);
  });

  it("403 em chamada isolada lança ErroFatalCredencial sem retry", async () => {
    const r = falso({ statusApi: 403 });
    const c = new ClienteSearchConsole(
      { clientEmail: EMAIL, privateKey },
      { ...cliente(r), tentativas: 5 },
    );
    await c.autenticar();
    await expect(
      c.consultar("https://x/", {
        startDate: "a",
        endDate: "b",
        dimensions: [],
        dataState: "final",
      }),
    ).rejects.toBeInstanceOf(ErroFatalCredencial);
    expect(r.chamadas.filter((u) => u.includes("searchAnalytics"))).toHaveLength(1);
  });

  it("429 repete com backoff e depois responde", async () => {
    let n = 0;
    const base = falso();
    const f = ((url: string | URL | Request, init?: RequestInit) => {
      if (String(url).includes("searchAnalytics") && n++ === 0)
        return Promise.resolve(new Response("{}", { status: 429 }));
      return base.fetch(url, init);
    }) as typeof fetch;
    const rel = await gerarRelatorio({
      env: ENV_OK,
      hoje: HOJE,
      runId: "r5",
      cliente: { ...cliente(base), fetchImpl: f },
    });
    expect(rel.status).toBe("ok");
  });

  it("token recusado (400) vira credencial_invalida", async () => {
    const r = falso({ statusToken: 400 });
    const rel = await gerarRelatorio({ env: ENV_OK, hoje: HOJE, runId: "r6", cliente: cliente(r) });
    expect(rel.status).toBe("credencial_invalida");
  });

  it("API sem nenhuma linha = sem_dados, nunca zero", async () => {
    const vazio: typeof fetch = (url) =>
      Promise.resolve(
        new Response(JSON.stringify(String(url).includes("oauth2") ? { access_token: "t" } : {}), {
          status: 200,
        }),
      );
    const rel = await gerarRelatorio({
      env: ENV_OK,
      hoje: HOJE,
      runId: "r7",
      cliente: { ...cliente(falso()), fetchImpl: vazio },
    });
    expect(rel.status).toBe("sem_dados");
    expect(rel.numeros).toBeNull();
  });

  it("a chave privada e o token nunca aparecem no relatório nem no markdown", async () => {
    const r = falso();
    const rel = await gerarRelatorio({ env: ENV_OK, hoje: HOJE, runId: "r8", cliente: cliente(r) });
    const saida = JSON.stringify(rel) + renderizarMarkdown(rel);
    expect(saida).not.toContain("PRIVATE KEY");
    expect(saida).not.toContain(privateKey.slice(40, 80));
    expect(saida).not.toContain("token-de-teste");
    expect(saida).not.toContain(EMAIL);

    const ruim = await gerarRelatorio({
      env: {
        GSC_CREDENCIAIS_JSON: `{"client_email":"${EMAIL}","private_key":"-----BEGIN PRIVATE KEY-----\\nSEGREDO\\n-----END PRIVATE KEY-----"}`,
      },
      hoje: HOJE,
      runId: "r9",
      cliente: cliente(r),
    });
    expect(ruim.status).toBe("credencial_invalida");
    expect(JSON.stringify(ruim)).not.toContain("SEGREDO");
  });
});

describe("gravação", () => {
  const dir = mkdtempSync(join(tmpdir(), "gsc-"));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it("nunca sobrescreve: a segunda gravação do mesmo runId falha e o arquivo fica intacto", async () => {
    const rel = await gerarRelatorio({ env: {}, hoje: HOJE, runId: "mesmo", cliente: {} });
    const { json, md } = gravarRelatorio(dir, rel);
    expect(existsSync(md)).toBe(true);
    const antes = readFileSync(json, "utf8");
    expect(() => gravarRelatorio(dir, { ...rel, mensagem: "outra" })).toThrow(/EEXIST/u);
    expect(readFileSync(json, "utf8")).toBe(antes);
    expect(JSON.parse(antes)).toMatchObject({ status: "sem_credenciais", numeros: null });
    expect(readdirSync(dir)).toHaveLength(2);
  });
});
