/**
 * Privacidade e permissão do painel de Growth, por construção.
 *
 * ============================================================================
 *  O QUE ESTE TESTE GARANTE: o JSON que sai de `montarPainelGrowth` — o mesmo
 *  que `carregarGrowth` devolve ao navegador — não contém chave nem valor de
 *  dado pessoal, mesmo que o leitor do banco VAZE campos por engano. Para
 *  provar isso, o leitor sintético devolve, de propósito, nome, telefone,
 *  e-mail, patient_id, gclid, fbclid, utm_term e landing_page com valores
 *  reconhecíveis, e o teste procura cada um na saída.
 *
 *  Se alguém um dia trocar a montagem campo a campo por um `...dados`, este
 *  arquivo reprova.
 * ============================================================================
 */
import { readFileSync } from "node:fs";

import { beforeEach, describe, expect, it } from "vitest";

import { adaptadorCrc } from "../growth/adaptadores/crc";
import { janelaAnterior, janelaDosUltimosDias } from "../dominio/growth-funil";
import { decidirAcessoGrowth, PERMISSAO_GROWTH } from "../dominio/growth-acesso";
import { pode } from "../dominio/rbac";
import type { Papel } from "../dominio/tipos";

import type { DadosCrc } from "./growth-funil";
import {
  adaptadoresPadrao,
  esvaziarCacheDoPainel,
  montarPainelGrowth,
  TTL_DO_CACHE_MS,
  type EntradaDoPainel,
} from "./growth-painel";

const AGORA = new Date("2026-12-04T18:00:00.000Z");

const PII = {
  nome: "Maria Aparecida Teste",
  telefone: "11987654321",
  email: "maria.teste@exemplo.com",
  patient_id: "8f6c1c1e-0000-4000-8000-00000000abcd",
  gclid: "GCLID-SINTETICO-123",
  fbclid: "FBCLID-SINTETICO-456",
  utm_term: "implante-barato-zona-norte",
  landing_page: "/lp-secreta-de-teste",
  mensagem: "Quero marcar canal com dor",
  procedimento: "Extração do siso",
} as const;

const CHAVES_PROIBIDAS =
  /^(nome|name|telefone|phone|celular|whatsapp|email|e-?mail|patient_?id|paciente|mensagem|message|procedimento|gclid|fbclid|utm_term|landing_page|cpf|senha|password|token|secret|chave_dedupe|lead_?id)$/iu;

function coletarChaves(valor: unknown, saida: string[] = []): string[] {
  if (Array.isArray(valor)) {
    for (const v of valor) coletarChaves(v, saida);
  } else if (typeof valor === "object" && valor !== null) {
    for (const [k, v] of Object.entries(valor)) {
      saida.push(k);
      coletarChaves(v, saida);
    }
  }
  return saida;
}

function dadosDoCrc(sobrescrever: Partial<DadosCrc> = {}): DadosCrc {
  const j = janelaDosUltimosDias(30, AGORA);
  const base: DadosCrc = {
    janela: j,
    janelaAnterior: janelaAnterior(j),
    escopoCompleto: true,
    contatos: 40,
    contatosAnterior: 30,
    contatosComPaciente: 12,
    agendamentos: 3,
    consultasRealizadas: 20,
    faltas: 2,
    porCampanha: [
      { campanha: "implantes", contatos: 25, responderam: 20 },
      { campanha: "clareamento", contatos: 5, responderam: 4 },
      { campanha: "black friday", contatos: 4, responderam: 1 },
      { campanha: "geral", contatos: 3, responderam: 2 },
    ],
    eventosDeFunil: [
      { etapa: "oportunidade_criada", quantidade: 30 },
      { etapa: "consulta_recuperada", quantidade: 4 },
      { etapa: "oportunidade_ganha", quantidade: 9 },
    ],
    porClinica: [
      { clinicaId: "c1", rotulo: "Unidade Centro", contatos: 30 },
      { clinicaId: "c2", rotulo: "Unidade Norte", contatos: 3 },
    ],
    contatosSemClinica: 7,
    mesFechado: {
      mes: "2026-11-01",
      janela: { ...j, dias: 30 },
      gasto: 3000,
      gastoMotivo: null,
      gastoPorCampanha: [
        { campanha: "implantes", valor: 2000 },
        { campanha: "clareamento", valor: 1000 },
      ],
      contatos: 36,
      porCampanha: [
        { campanha: "implantes", contatos: 25, responderam: 20 },
        { campanha: "clareamento", contatos: 11, responderam: 4 },
      ],
      receitaConfirmada: 12000,
      receitaPotencial: 50000,
    },
  };
  // O VAZAMENTO PROPOSITAL: campos que o tipo não tem, vindos "do banco".
  return { ...base, ...sobrescrever, ...PII } as unknown as DadosCrc;
}

function entrada(sobrescrever: Partial<EntradaDoPainel> = {}): EntradaDoPainel {
  return {
    organizationId: "org-1",
    clinicIds: ["c1", "c2"],
    totalDeClinicas: 2,
    clinicas: [
      { id: "c1", rotulo: "Unidade Centro" },
      { id: "c2", rotulo: "Unidade Norte" },
    ],
    clinicaId: null,
    podeVerFinanceiro: true,
    periodo: 30,
    agora: AGORA,
    ambiente: () => undefined,
    ...sobrescrever,
  };
}

const painelCom = (dados: DadosCrc, e: Partial<EntradaDoPainel> = {}) =>
  montarPainelGrowth(
    entrada(e),
    { ...adaptadoresPadrao(), crc: adaptadorCrc(() => Promise.resolve(dados)) },
    { esperar: () => Promise.resolve(), timeoutMs: 500 },
  );

beforeEach(() => {
  esvaziarCacheDoPainel();
});

describe("nenhum dado pessoal sai do servidor", () => {
  it("nenhuma chave proibida, mesmo com o leitor vazando campos", async () => {
    const painel = await painelCom(dadosDoCrc());
    const chaves = coletarChaves(painel);
    expect(chaves.length).toBeGreaterThan(50);
    expect(chaves.filter((k) => CHAVES_PROIBIDAS.test(k))).toEqual([]);
  });

  it("nenhum valor da PII sintética aparece no JSON", async () => {
    const json = JSON.stringify(await painelCom(dadosDoCrc()));
    for (const [campo, valor] of Object.entries(PII)) {
      expect(json, `o valor de ${campo} vazou`).not.toContain(valor);
    }
  });

  it("nenhum padrão de e-mail, telefone ou UUID de paciente no JSON", async () => {
    const json = JSON.stringify(await painelCom(dadosDoCrc()));
    expect(json).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/u);
    expect(json).not.toMatch(/\b\d{10,}\b/u);
    expect(json).not.toMatch(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/iu);
  });

  it("o painel é só dado serializável simples (sem Date, função ou undefined solto)", async () => {
    const painel = await painelCom(dadosDoCrc());
    expect(JSON.parse(JSON.stringify(painel))).toEqual(painel);
  });
});

describe("supressão de células < 5 no painel", () => {
  it("campanha com 4 é suprimida; com 5 é exibida", async () => {
    const painel = await painelCom(dadosDoCrc());
    const porCampanha = painel.aquisicao.porCampanha ?? [];
    const por = Object.fromEntries(porCampanha.map((c) => [c.chave, c]));

    expect(por["black friday"]?.suprimida).toBe(true);
    expect(por["black friday"]?.valor).toBeNull();
    expect(por["black friday"]?.exibicao).toBe("menos de 5");
    expect(por["clareamento"]?.valor).toBe(5);
    expect(por["clareamento"]?.suprimida).toBe(false);
    expect(por["implantes"]?.valor).toBe(25);
  });

  it("supressão complementar: com uma só célula oculta, a menor visível também some", async () => {
    const painel = await painelCom(
      dadosDoCrc({
        porCampanha: [
          { campanha: "implantes", contatos: 25, responderam: 0 },
          { campanha: "clareamento", contatos: 8, responderam: 0 },
          { campanha: "black friday", contatos: 4, responderam: 0 },
        ],
      }),
    );
    const celulas = painel.aquisicao.porCampanha ?? [];
    const complementar = celulas.filter((c) => c.motivo === "complementar");
    expect(complementar.map((c) => c.chave)).toEqual(["clareamento"]);
    expect(complementar[0]?.valor).toBeNull();
    // O total aparece, mas com duas células ocultas a subtração não separa nenhuma.
    expect(painel.aquisicao.totalDeContatos).toBe(37);
    // Nenhum número oculto aparece no JSON da seção.
    expect(JSON.stringify(painel.aquisicao)).not.toMatch(/"valor":(4|8)\b/u);
  });

  it("a origem desconhecida é um balde explícito, e não some", async () => {
    const painel = await painelCom(dadosDoCrc());
    const chaves = (painel.aquisicao.porCampanha ?? []).map((c) => c.chave);
    expect(chaves).toContain("Direto / sem campanha");
    expect(chaves).not.toContain("geral");
  });

  it("quebra por unidade também é suprimida", async () => {
    const painel = await painelCom(dadosDoCrc());
    const norte = (painel.aquisicao.porClinica ?? []).find((c) => c.chave === "Unidade Norte");
    expect(norte?.suprimida).toBe(true);
    expect(norte?.valor).toBeNull();
  });

  it("agendamento com 3 casos é ocultado na visão geral e no funil", async () => {
    const painel = await painelCom(dadosDoCrc());
    const k = painel.visaoGeral.kpis.find((x) => x.id === "agendamentos");
    expect(k?.exibicao).toBe("menos de 5");
    expect(k?.disponivel).toBe(false);
    const etapa = painel.funil.etapas.find((x) => x.id === "agendamento");
    expect(etapa?.exibicao).toBe("menos de 5");
  });

  it("a variação não revela uma ponta oculta", async () => {
    const painel = await painelCom(dadosDoCrc({ contatosAnterior: 3 }));
    const k = painel.visaoGeral.kpis.find((x) => x.id === "variacao_contatos");
    expect(k?.disponivel).toBe(false);
    expect(k?.exibicao).toBe("Indisponível");
    expect(JSON.stringify(painel)).not.toMatch(/"contatosAnterior"/u);
  });

  it("o custo por campanha some quando a contagem da campanha está oculta", async () => {
    const dados = dadosDoCrc();
    if (dados.mesFechado === null) throw new Error("fixture");
    dados.mesFechado.porCampanha = [{ campanha: "clareamento", contatos: 3, responderam: 0 }];
    dados.mesFechado.contatos = 3;
    const painel = await painelCom(dados);
    const linha = painel.custos?.porCampanha.find((l) => l.campanha === "clareamento");
    expect(linha?.contatos).toBe("menos de 5");
    expect(linha?.custoPorContato).toBe("Indisponível");
    // Como o total só revelaria a campanha oculta (gasto ÷ CPL), o CPL geral também some.
    expect(painel.custos?.custoPorContato.disponivel).toBe(false);
    expect(painel.custos?.custoPorContato.motivo).toMatch(/privacidade/u);
  });
});

describe("permissão: financeiro só com ver_financeiro", () => {
  it("o RBAC do projeto: marketing vê analytics e não vê financeiro; recepção e dentista não veem analytics", () => {
    const veAnalytics = (p: Papel) => pode(p, "ver_analytics_gerencial");
    const veFinanceiro = (p: Papel) => pode(p, "ver_financeiro");

    expect(veAnalytics("marketing")).toBe(true);
    expect(veFinanceiro("marketing")).toBe(false);
    expect(veAnalytics("admin") && veFinanceiro("admin")).toBe(true);
    expect(veAnalytics("gestor") && veFinanceiro("gestor")).toBe(true);
    for (const p of ["recepcao", "dentista", "crc"] as const) {
      expect(veAnalytics(p), `${p} não deveria ver analytics`).toBe(false);
    }
  });

  it("a decisão de acesso, por papel: recepção, dentista e crc recebem SEM_PERMISSAO; marketing entra sem financeiro", () => {
    const todas = () => true;
    const pedido = { periodo: 30, clinica: null };

    for (const p of ["recepcao", "dentista", "crc"] as const) {
      const d = decidirAcessoGrowth(p, pedido, todas);
      expect(d.ok, `${p} não deveria abrir o painel`).toBe(false);
      if (!d.ok) expect(d.code).toBe("SEM_PERMISSAO");
    }

    const marketing = decidirAcessoGrowth("marketing", pedido, todas);
    expect(marketing.ok && marketing.podeVerFinanceiro).toBe(false);
    for (const p of ["admin", "gestor"] as const) {
      const d = decidirAcessoGrowth(p, pedido, todas);
      expect(d.ok && d.podeVerFinanceiro, `${p} deveria ver financeiro`).toBe(true);
    }
  });

  it("a decisão valida período e unidade: período fora de 7/30/90 e unidade inalcançável são recusados", () => {
    expect(
      decidirAcessoGrowth("admin", { periodo: null, clinica: null }, () => true),
    ).toMatchObject({ ok: true, periodo: 30 });
    const invalido = decidirAcessoGrowth("admin", { periodo: 45, clinica: null }, () => true);
    expect(invalido).toMatchObject({ ok: false, code: "PERIODO_INVALIDO" });

    const alheia = decidirAcessoGrowth("gestor", { periodo: 7, clinica: "outra" }, () => false);
    expect(alheia).toMatchObject({ ok: false, code: "SEM_PERMISSAO" });
    const propria = decidirAcessoGrowth(
      "gestor",
      { periodo: 7, clinica: "minha" },
      (id) => id === "minha",
    );
    expect(propria).toMatchObject({ ok: true, clinica: "minha" });
  });

  it("a server function usa a decisão e a permissão compartilhada (guarda contra desvio do fonte)", () => {
    const fonte = readFileSync("src/lib/crc/api.ts", "utf8");
    const bloco = fonte.slice(fonte.indexOf("export const carregarGrowth"));
    expect(bloco).toMatch(/comContexto\(\s*"ver_analytics_gerencial"/u);
    expect(PERMISSAO_GROWTH).toBe("ver_analytics_gerencial");
    expect(bloco).toContain("decidirAcessoGrowth(");
    expect(bloco).toContain("podeVerFinanceiro: decisao.podeVerFinanceiro");
    expect(bloco).toContain("organizationId: ctx.organizationId");
    expect(bloco).toContain("clinicIds: ctx.clinicIds");
  });

  it("marketing: o bloco de custos não existe, e nenhum campo financeiro vai no JSON", async () => {
    const painel = await painelCom(dadosDoCrc(), { podeVerFinanceiro: false });
    expect(painel.custos).toBeNull();
    expect(painel.podeVerFinanceiro).toBe(false);
    const json = JSON.stringify(painel);
    expect(json).not.toMatch(
      /receita_confirmada|receita_potencial|"gasto"|custoPorContato|"roas"/u,
    );
    // Marketing ainda vê o funil e a aquisição.
    expect(painel.aquisicao.porCampanha?.length).toBeGreaterThan(0);
    expect(painel.visaoGeral.kpis.length).toBeGreaterThan(0);
  });

  it("o leitor do CRC nem recebe o pedido financeiro quando o usuário não pode", async () => {
    let pediu: boolean | null = null;
    await montarPainelGrowth(
      entrada({ podeVerFinanceiro: false }),
      {
        ...adaptadoresPadrao(),
        crc: adaptadorCrc((escopo) => {
          pediu = escopo.podeVerFinanceiro;
          return Promise.resolve(dadosDoCrc());
        }),
      },
      { esperar: () => Promise.resolve() },
    );
    expect(pediu).toBe(false);
  });

  it("admin e gestor veem custo e receita, com ROAS indisponível sem atribuição", async () => {
    const painel = await painelCom(dadosDoCrc());
    expect(painel.custos).not.toBeNull();
    expect(painel.custos?.gasto.exibicao.replace(/\s/gu, " ")).toBe("R$ 3.000,00");
    expect(painel.custos?.retornoSobreGasto.disponivel).toBe(false);
    expect(painel.custos?.retornoSobreGasto.motivo).toMatch(/atribuição/u);
    expect(painel.custos?.receitaConfirmadaDoMes.disponivel).toBe(true);
    // Confirmada e potencial são dois números separados, nunca somados.
    expect(painel.custos?.receitaPotencialDoMes.exibicao.replace(/\s/gu, " ")).toBe("R$ 50.000,00");
    expect(painel.custos?.custoPorPacienteNovo.disponivel).toBe(false);
    expect(painel.custos?.custoPorAcaoNomeada.disponivel).toBe(false);
  });

  it("sem gasto lançado, o custo é Indisponível e não R$ 0,00", async () => {
    const dados = dadosDoCrc();
    if (dados.mesFechado === null) throw new Error("fixture");
    dados.mesFechado.gasto = null;
    dados.mesFechado.gastoMotivo = "Nenhum gasto lançado para o mês.";
    dados.mesFechado.gastoPorCampanha = [];
    const painel = await painelCom(dados);
    expect(painel.custos?.custoPorContato.exibicao).toBe("Indisponível");
    expect(painel.custos?.gasto.exibicao).toBe("Indisponível");
    expect(JSON.stringify(painel.custos)).not.toMatch(/R\$\s?0,00/u);
  });
});

describe("organização, escopo e isolamento de falhas", () => {
  it("unidade fora do alcance do usuário é ignorada (não vira filtro)", async () => {
    const painel = await painelCom(dadosDoCrc(), { clinicaId: "outra-org-c9" });
    expect(painel.clinica.selecionada).toBeNull();
    expect(painel.escopoCompleto).toBe(true);
  });

  it("com uma unidade escolhida, o escopo deixa de ser completo e a quebra por campanha some", async () => {
    let escopoVisto: { completo: boolean; clinicas: readonly string[] } | null = null;
    const painel = await montarPainelGrowth(
      entrada({ clinicaId: "c1" }),
      {
        ...adaptadoresPadrao(),
        crc: adaptadorCrc((escopo) => {
          escopoVisto = { completo: escopo.escopoCompleto, clinicas: escopo.clinicIds };
          return Promise.resolve(
            dadosDoCrc({
              escopoCompleto: false,
              porCampanha: null,
              eventosDeFunil: null,
              mesFechado: null,
            }),
          );
        }),
      },
      { esperar: () => Promise.resolve() },
    );
    expect(escopoVisto).toEqual({ completo: false, clinicas: ["c1"] });
    expect(painel.aquisicao.porCampanha).toBeNull();
    expect(painel.aquisicao.motivoIndisponivel).toMatch(/unidade/u);
    expect(painel.custos).toBeNull();
    expect(painel.operacao.fontes.find((f) => f.fonte === "crc")?.estado).toBe("parcial");
  });

  it("usuário restrito a uma unidade de duas não tem escopo completo", async () => {
    const painel = await painelCom(
      dadosDoCrc({
        escopoCompleto: false,
        porCampanha: null,
        eventosDeFunil: null,
        mesFechado: null,
      }),
      { clinicIds: ["c1"], clinicas: [{ id: "c1", rotulo: "Unidade Centro" }] },
    );
    expect(painel.escopoCompleto).toBe(false);
    expect(painel.clinica.opcoes.map((o) => o.id)).toEqual(["c1"]);
  });

  it("o CRC falhando não derruba o painel: as outras fontes continuam", async () => {
    const painel = await montarPainelGrowth(
      entrada(),
      {
        ...adaptadoresPadrao(),
        crc: adaptadorCrc(() => Promise.reject(new Error("banco fora do ar"))),
      },
      { esperar: () => Promise.resolve(), timeoutMs: 100 },
    );
    const estados = Object.fromEntries(painel.operacao.fontes.map((f) => [f.fonte, f.estado]));
    expect(estados["crc"]).toBe("erro");
    expect(estados["gsc"]).toBe("sem_credenciais");
    expect(estados["performance"]).toBe("conectado");
    expect(painel.visaoGeral.kpis[0]?.disponivel).toBe(false);
    expect(painel.visaoGeral.kpis[0]?.exibicao).toBe("Indisponível");
    expect(JSON.stringify(painel)).not.toContain("banco fora do ar");
  });

  it("uma fonte lenta não trava o painel (timeout)", async () => {
    const painel = await montarPainelGrowth(
      entrada(),
      { ...adaptadoresPadrao(), crc: adaptadorCrc(() => new Promise(() => undefined)) },
      { esperar: () => Promise.resolve(), timeoutMs: 20 },
    );
    expect(painel.operacao.fontes.find((f) => f.fonte === "crc")?.estado).toBe("erro");
  });

  it("todas as oito fontes aparecem em Operação, cada uma com estado", async () => {
    const painel = await painelCom(dadosDoCrc());
    expect(painel.operacao.fontes.map((f) => f.fonte).sort()).toEqual(
      ["ads", "aeo", "concorrencia", "crc", "ga4", "gbp", "gsc", "performance"].sort(),
    );
    for (const f of painel.operacao.fontes) {
      if (f.estado === "sem_credenciais") {
        expect(f.proximoPasso).toMatch(/\S/u);
        expect(f.responsavel).toMatch(/\S/u);
      }
    }
  });

  it("o fuso é America/Sao_Paulo e as definições provisórias vêm marcadas", async () => {
    const painel = await painelCom(dadosDoCrc());
    expect(painel.fuso).toBe("America/Sao_Paulo");
    expect(painel.definicoesProvisorias.map((d) => d.termo)).toEqual([
      "Agendamento",
      "Paciente novo",
    ]);
    expect(painel.rotuloDaMedida).toMatch(/não é coorte/u);
    expect(painel.funil.etapas.filter((e) => e.situacao === "provisoria")).toHaveLength(2);
  });

  it("as etapas sem emissor ficam escondidas, e GA4 sem credencial é Indisponível com motivo", async () => {
    const painel = await painelCom(dadosDoCrc());
    expect(painel.funil.escondidas.length).toBe(1);
    const sessao = painel.funil.etapas.find((e) => e.id === "sessao");
    expect(sessao?.exibicao).toBe("Indisponível");
    expect(sessao?.motivo).toMatch(/GA4/u);
    expect(painel.funil.etapas.map((e) => e.id)).not.toContain("consulta_agendada_evento");
  });
});

describe("cache em memória", () => {
  it("a segunda chamada dentro do TTL reaproveita o resultado", async () => {
    let leituras = 0;
    const adaptadores = {
      ...adaptadoresPadrao(),
      crc: adaptadorCrc(() => {
        leituras += 1;
        return Promise.resolve(dadosDoCrc());
      }),
    };
    const um = await montarPainelGrowth(entrada(), adaptadores);
    const dois = await montarPainelGrowth(
      entrada({ agora: new Date(AGORA.getTime() + TTL_DO_CACHE_MS - 1) }),
      adaptadores,
    );
    expect(leituras).toBe(1);
    expect(dois).toBe(um);

    await montarPainelGrowth(
      entrada({ agora: new Date(AGORA.getTime() + TTL_DO_CACHE_MS + 1) }),
      adaptadores,
    );
    expect(leituras).toBe(2);
  });

  it("organizações e permissões diferentes nunca compartilham cache", async () => {
    const adaptadores = {
      ...adaptadoresPadrao(),
      crc: adaptadorCrc(() => Promise.resolve(dadosDoCrc())),
    };
    const com = await montarPainelGrowth(entrada(), adaptadores);
    const sem = await montarPainelGrowth(entrada({ podeVerFinanceiro: false }), adaptadores);
    const outra = await montarPainelGrowth(entrada({ organizationId: "org-2" }), adaptadores);
    expect(com.custos).not.toBeNull();
    expect(sem.custos).toBeNull();
    expect(outra).not.toBe(com);
  });
});

describe("a tela não aparece em sitemap, llms, IndexNow nem busca pública", () => {
  it("/crc/growth não está em nenhum arquivo público de descoberta", () => {
    for (const arquivo of ["public/sitemap.xml", "public/robots.txt", "scripts/indexnow.mjs"]) {
      const texto = readFileSync(arquivo, "utf8");
      expect(texto, arquivo).not.toContain("/crc/growth");
    }
  });

  it("o layout do CRC é noindex, e o IndexNow declara que /crc nunca vai", () => {
    expect(readFileSync("src/routes/crc.tsx", "utf8")).toContain('"noindex, nofollow"');
    expect(readFileSync("scripts/indexnow.mjs", "utf8")).toMatch(/\/rh, \/crc, \/api/u);
  });
});
