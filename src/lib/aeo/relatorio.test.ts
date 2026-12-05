import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  AVISO_SHARE,
  compararBaseline,
  formatarCelula,
  montarRelatorio,
  relatorioCsv,
  relatorioMarkdown,
} from "./relatorio";
import { anexarLinha, lerAmostrasManuais, lerLinhasDaPasta, type LinhaConsulta } from "./registro";

// Fixtures SINTÉTICAS em pasta temporária: nada disto é medição real e nunca vai
// para docs/monitoramento/aeo.
const pastas: string[] = [];
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), "aeo-rel-"));
  pastas.push(d);
  return d;
};
afterEach(() => {
  for (const p of pastas.splice(0)) rmSync(p, { recursive: true, force: true });
});

const base: LinhaConsulta = {
  esquema: 3,
  runId: "r1",
  data: "2026-12-04T10:00:00.000Z",
  plataforma: "openai",
  modeloPedido: "gpt-x",
  modeloRetornado: "gpt-x",
  ferramentaBusca: "f",
  idioma: "pt-BR",
  localizacaoDeclarada: null,
  canal: "api",
  pergunta: "p",
  tipo: "descoberta",
  estagio: "descoberta",
  promptEnviado: "p",
  status: "ok",
  erro: null,
  resposta: "texto",
  citacoes: [],
  marcaMencionada: false,
  marcaPorContato: false,
  recomendada: false,
  siteCitado: false,
  urlsDaJp: [],
  perfisOficiais: [],
  concorrentesMencionados: [],
  urlsConcorrentes: [],
  homonimoDetectado: false,
  conjunto: "benchmark",
  versaoConjunto: "v1",
  versaoPrompt: "p-1",
  regiao: "Freguesia do Ó",
  classeEvidencia: "ausencia",
  classesSecundarias: [],
  buscaAcionada: true,
};
const l = (o: Partial<LinhaConsulta>): LinhaConsulta => ({ ...base, ...o });
const n = (qtd: number, o: Partial<LinhaConsulta>) => Array.from({ length: qtd }, () => l(o));

const total = (r: ReturnType<typeof montarRelatorio>, plataforma = "openai", tipo = "descoberta") =>
  r.linhas.find(
    (x) =>
      x.plataforma === plataforma && x.tipo === tipo && x.regiao === "todas" && x.etapa === "todas",
  );

describe("denominadores explícitos", () => {
  it("separa válidas, sem resposta e erros por causa; sem_credencial fica fora de tudo", () => {
    const linhas = [
      ...n(6, { marcaMencionada: true }),
      ...n(2, {}),
      l({ status: "erro", erro: "resposta_vazia", resposta: null }),
      l({ status: "erro", erro: "HTTP 503", resposta: null }),
      l({ status: "erro", erro: "HTTP 503", resposta: null }),
      l({ status: "erro", erro: "timeout após 60000 ms", resposta: null }),
      l({ status: "sem_credencial", pergunta: null, tipo: null, resposta: null }),
    ];
    const r = montarRelatorio(linhas, []);
    const t = total(r);
    expect(t).toMatchObject({ tentadas: 12, validas: 8, semResposta: 1, erros: 3 });
    expect(t?.errosPorCausa).toEqual({ "HTTP 503": 2, "timeout após 60000 ms": 1 });
    expect(t?.taxaMencao).toBe(6 / 8);
    expect(r.semCredencial).toBe(1);
    expect(relatorioMarkdown(r)).toContain("75.0% (6/8)");
  });

  it("célula com poucas válidas é inconclusiva; sem nenhuma é não medido (nunca 0)", () => {
    const r = montarRelatorio(
      [
        ...n(3, { marcaMencionada: true }),
        ...n(2, { plataforma: "gemini", status: "erro", erro: "HTTP 500", resposta: null }),
      ],
      [],
    );
    expect(total(r)?.situacao).toBe("inconclusivo");
    const g = total(r, "gemini");
    expect(g?.situacao).toBe("nao_medido");
    expect(g?.taxaMencao).toBeNull();
    const md = relatorioMarkdown(r);
    expect(md).toContain("inconclusivo");
    expect(md).toContain("não medido (n=0)");
    expect(formatarCelula(0, 0, 5)).toBe("não medido (n=0)");
  });

  it("sem nenhum dado diz NÃO MEDIDO, sem taxa inventada", () => {
    const r = montarRelatorio([], []);
    expect(r.linhas).toEqual([]);
    expect(r.avisos.join(" ")).toContain("NÃO MEDIDO");
    expect(relatorioMarkdown(r)).toContain("Não medido");
  });
});

describe("recomendação só na decisão, confusão, share e busca", () => {
  it("recomendação usa só respostas válidas da etapa decisão", () => {
    const r = montarRelatorio(
      [
        ...n(5, { estagio: "decisão", recomendada: true }),
        ...n(5, { estagio: "decisão" }),
        ...n(10, { estagio: "descoberta", recomendada: true }), // não pode entrar
      ],
      [],
    );
    const t = total(r);
    expect(t).toMatchObject({ validasDecisao: 10, recomendadasDecisao: 5 });
    expect(t?.taxaRecomendacaoDecisao).toBe(0.5);
  });

  it("confusão com JP Odonto conta classe principal e secundária", () => {
    const r = montarRelatorio(
      [
        ...n(2, { classeEvidencia: "confusao_entidade" }),
        l({ classeEvidencia: "citacao_oficial", classesSecundarias: ["confusao_entidade"] }),
        ...n(2, {}),
      ],
      [],
    );
    expect(total(r)).toMatchObject({ confusoes: 3, validas: 5 });
  });

  it("participação entre marcas: menções da JP ÷ (JP + concorrentes), com n e ressalva", () => {
    const r = montarRelatorio(
      [
        ...n(2, { marcaMencionada: true, concorrentesMencionados: ["A"] }),
        ...n(2, { concorrentesMencionados: ["A", "B"] }),
      ],
      [],
    );
    const t = total(r);
    expect(t).toMatchObject({ mencoesJp: 2, mencoesConcorrentes: 6 });
    expect(t?.shareEntreMarcas).toBe(2 / 8);
    const md = relatorioMarkdown(r);
    expect(md).toContain("25.0% (n=8)");
    expect(md).toContain(AVISO_SHARE);
  });

  it("conta respostas válidas sem busca acionada", () => {
    const r = montarRelatorio([...n(2, { buscaAcionada: false }), l({})], []);
    expect(total(r)?.semBusca).toBe(2);
  });

  it("descoberta e marca ficam em linhas separadas", () => {
    const r = montarRelatorio([...n(5, {}), ...n(5, { tipo: "marca" })], []);
    expect(total(r, "openai", "descoberta")?.validas).toBe(5);
    expect(total(r, "openai", "marca")?.validas).toBe(5);
    const md = relatorioMarkdown(r);
    expect(md).toContain("## Métricas de descoberta (principal)");
    expect(md).toContain("## Métricas de marca");
  });
});

describe("metodologia, modelo e baseline", () => {
  it("versões de conjunto/prompt diferentes viram blocos separados, nunca somados", () => {
    const r = montarRelatorio(
      [...n(5, { marcaMencionada: true }), ...n(5, { versaoConjunto: "v2" })],
      [],
    );
    const totais = r.linhas.filter((x) => x.regiao === "todas" && x.etapa === "todas");
    expect(totais).toHaveLength(2);
    expect(totais.map((x) => x.validas)).toEqual([5, 5]);
    expect(r.metodologias).toHaveLength(2);
    expect(r.avisos.join(" ")).toContain("NÃO são comparáveis");
  });

  it("linhas v2 (sem versão) ficam num bloco sem-versao", () => {
    // Linha v2 lida do .jsonl: os campos de versão simplesmente não existem.
    const semCampos = new Set(["conjunto", "versaoConjunto", "versaoPrompt"]);
    const v2 = Object.fromEntries(
      Object.entries(l({ esquema: 2 })).filter(([k]) => !semCampos.has(k)),
    ) as unknown as LinhaConsulta;
    const r = montarRelatorio([v2], []);
    expect(r.metodologias[0]).toContain("sem-versao");
    expect(r.avisos.join(" ")).toContain("v2");
  });

  it("baseline: mesma metodologia compara; metodologia ou modelo diferente é RECUSADO", () => {
    const igual = montarRelatorio(
      [
        ...n(5, { data: "2026-12-04T00:00:00Z" }),
        ...n(5, { data: "2027-01-10T00:00:00Z", marcaMencionada: true }),
      ],
      [],
    );
    const ok = compararBaseline(igual, "2026-12", "2027-01")[0];
    expect(ok).toMatchObject({ recusada: false, conclusiva: true, deltaMencaoPp: 100 });

    const modelo = montarRelatorio(
      [
        ...n(5, { data: "2026-12-04T00:00:00Z" }),
        ...n(5, { data: "2027-01-10T00:00:00Z", modeloPedido: "gpt-y" }),
      ],
      [],
    );
    expect(compararBaseline(modelo, "2026-12", "2027-01")[0]).toMatchObject({ recusada: true });

    const versao = montarRelatorio(
      [
        ...n(5, { data: "2026-12-04T00:00:00Z" }),
        ...n(5, { data: "2027-01-10T00:00:00Z", versaoConjunto: "v2" }),
      ],
      [],
    );
    const c = compararBaseline(versao, "2026-12", "2027-01")[0];
    expect(c).toMatchObject({ recusada: true });
    expect(JSON.stringify(c)).toContain("comparação recusada");
  });

  it("baseline: o piloto (recorte de 10 perguntas) não compara com a bateria inteira", () => {
    const r = montarRelatorio(
      [
        ...n(5, { data: "2026-12-04T00:00:00Z", recorte: "piloto-10" }),
        ...n(5, { data: "2027-01-10T00:00:00Z", recorte: "bateria-26", marcaMencionada: true }),
      ],
      [],
    );
    expect(r.metodologias).toHaveLength(2);
    expect(compararBaseline(r, "2026-12", "2027-01")[0]).toMatchObject({ recusada: true });
  });

  it("baseline com amostra pequena é inconclusivo (sem delta)", () => {
    const r = montarRelatorio(
      [
        ...n(2, { data: "2026-12-04T00:00:00Z" }),
        ...n(2, { data: "2027-01-10T00:00:00Z", marcaMencionada: true }),
      ],
      [],
    );
    expect(compararBaseline(r, "2026-12", "2027-01")[0]).toMatchObject({
      recusada: false,
      conclusiva: false,
      deltaMencaoPp: null,
    });
  });
});

describe("distribuição de URLs, exportação e amostras manuais", () => {
  it("conta domínio e classe, uma vez por URL por resposta", () => {
    const cit = (url: string, dominio: string) => ({ url, dominio, urlNormalizada: url });
    const r = montarRelatorio(
      [
        l({
          citacoes: [
            cit("https://jpclinicaodontologica.com.br", "jpclinicaodontologica.com.br"),
            cit("https://jpclinicaodontologica.com.br", "jpclinicaodontologica.com.br"),
            cit("https://dentmap.com.br/x", "dentmap.com.br"),
            cit("https://jpodonto.com.br", "jpodonto.com.br"),
            cit("https://odontocompany.com/a", "odontocompany.com"),
            { url: "https://vertex/r/1", dominio: null },
          ],
        }),
      ],
      [],
      { dominiosConcorrentes: ["odontocompany.com"] },
    );
    const u = r.urls[0];
    expect(u?.citacoes).toBe(5);
    expect(u?.porClasse).toEqual({
      oficial: 1,
      diretorio: 1,
      homonimo_jp_odonto: 1,
      concorrente: 1,
      nao_resolvido: 1,
    });
    expect(u?.porDominio).toContainEqual({ dominio: "dentmap.com.br", n: 1 });
  });

  it("CSV tem cabeçalho, taxas vazias para não medido e aspas quando preciso", () => {
    const r = montarRelatorio([l({ status: "erro", erro: "HTTP 500", resposta: null })], []);
    const csv = relatorioCsv(r);
    const [cab, primeira] = csv.split("\n");
    expect(cab).toContain("taxa_mencao");
    expect(primeira).toContain("nao_medido");
    expect(primeira).not.toMatch(/,0,0,0/u);
  });

  it("amostras manuais aparecem à parte e não alteram nenhuma taxa de API", () => {
    const manual = [
      {
        esquema: 1 as const,
        canal: "manual" as const,
        observador: "x",
        data: "2026-12-05",
        local: "SP",
        logado: true,
        plataforma: "ai-overviews",
        pergunta: "q",
        resumo: "r",
        urlsCitadas: [],
        jpMencionada: true,
        siteOficialCitado: false,
      },
    ];
    const sem = montarRelatorio(n(5, {}), []);
    const com = montarRelatorio(n(5, {}), manual);
    expect(com.linhas).toEqual(sem.linhas);
    expect(com.manual).toEqual([
      {
        plataforma: "ai-overviews",
        amostras: 1,
        jpMencionada: 1,
        siteOficialCitado: 0,
        logadas: 1,
      },
    ]);
    expect(relatorioMarkdown(com)).toContain("NUNCA somada à API");
  });
});

describe("scripts/relatorio-aeo.mjs de ponta a ponta (jsonl sintético)", () => {
  it("lê a pasta temporária e imprime o relatório; pasta vazia diz não medido", () => {
    const d = tmp();
    mkdirSync(join(d, "manual"));
    for (const x of n(5, { marcaMencionada: true })) anexarLinha(join(d, "2026-12.jsonl"), x);
    writeFileSync(join(d, "resumo-r1.json"), "{}");
    expect(lerLinhasDaPasta(d)).toHaveLength(5);
    expect(lerAmostrasManuais(join(d, "manual"))).toEqual([]);
    const rodar = (pasta: string, ...extra: string[]) =>
      execFileSync(
        process.execPath,
        [join(process.cwd(), "scripts/relatorio-aeo.mjs"), "--pasta", pasta, ...extra],
        { encoding: "utf8" },
      );
    expect(rodar(d)).toContain("100.0% (5/5)");
    const json = JSON.parse(rodar(d, "--formato", "json")) as {
      relatorio: { totalLinhas: number };
    };
    expect(json.relatorio.totalLinhas).toBe(5);
    expect(rodar(join(d, "vazia"))).toContain("NÃO MEDIDO");
  });
});
