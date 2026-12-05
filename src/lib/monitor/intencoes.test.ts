import { describe, expect, it } from "vitest";

import { TRATAMENTOS } from "../jp";
import { montarMatriz, PAGINAS_JP, relatorioComparativo } from "./intencoes";
import { classificarRetrato, INTENCOES } from "./retrato";
import type { SnapshotConcorrentes } from "./snapshots";

const pagina = (corpo: string) =>
  `<html><head><title>T</title></head><body><h1>Unidade</h1>${corpo}</body></html>`;

const snapshot = (
  data: string,
  retratos: SnapshotConcorrentes["retratos"],
): SnapshotConcorrentes => ({
  esquema: 2,
  data: `${data}T10:00:00Z`,
  retratos,
  mudancas: [],
  cobertura: { lidos: 0, total: 0, texto: "0/0" },
  pendentesDeIdentificacao: [],
});

const lido = (url: string, html: string) => classificarRetrato({ url, status: 200, html });
const concorrentes = [{ nome: "A" }, { nome: "B" }, { nome: "C" }, { nome: "Sem URL" }];

describe("matriz de intenção", () => {
  const snaps = [
    snapshot("2026-12-04", {
      A: lido("https://a.test/u", pagina("<h2>Implantes</h2><h2>Ortodontia</h2>")),
      B: classificarRetrato({ url: "https://b.test/u", status: 403 }),
      C: lido("https://c.test/u", pagina("<h2>Nossa história</h2>")),
    }),
  ];
  const m = montarMatriz({ snapshots: snaps, concorrentes });

  it("é determinística", () => {
    expect(montarMatriz({ snapshots: snaps, concorrentes })).toEqual(m);
  });

  it("observado traz URL e data; página lida sem o termo é não observado", () => {
    const a = m.concorrentes.find((c) => c.nome === "A")?.celulas;
    expect(a?.implantes).toMatchObject({
      estado: "observado",
      url: "https://a.test/u",
      data: "2026-12-04",
      onde: ["pagina"],
    });
    expect(a?.urgencia.estado).toBe("nao_observado");
    expect(m.concorrentes.find((c) => c.nome === "C")?.celulas.implantes.estado).toBe(
      "nao_observado",
    );
  });

  it("lacuna e concorrente sem URL são 'sem leitura', nunca 'não observado'", () => {
    for (const nome of ["B", "Sem URL"]) {
      const cel = m.concorrentes.find((c) => c.nome === nome)?.celulas;
      for (const i of INTENCOES) expect(cel?.[i].estado).toBe("sem_leitura");
    }
  });

  it("lacuna nova não apaga o último retrato ok", () => {
    const depois = snapshot("2026-12-11", {
      A: classificarRetrato({ url: "https://a.test/u", status: 503 }),
    });
    const m2 = montarMatriz({ snapshots: [...snaps, depois], concorrentes });
    const a = m2.concorrentes.find((c) => c.nome === "A")?.celulas;
    expect(a?.implantes.data).toBe("2026-12-04");
  });

  it("inferência fica em seção própria e nunca vira 'observado'", () => {
    const comInf = montarMatriz({
      snapshots: snaps,
      concorrentes,
      inferencias: [
        { concorrente: "C", intencao: "implantes", texto: "provável pelo nome da rede" },
      ],
    });
    expect(comInf.concorrentes.find((c) => c.nome === "C")?.celulas.implantes.estado).toBe(
      "nao_observado",
    );
    const md = relatorioComparativo(comInf, "2026-12-04");
    expect(md).toContain("INFERIDO, C, Implantes: provável pelo nome da rede");
    const secaoObservado = md.split("## Inferência")[0] ?? "";
    expect(secaoObservado).not.toContain("provável pelo nome");
  });

  it("esquema 1 (sem campo de serviços) é 'sem leitura'", () => {
    const antigo = lido("https://a.test/u", pagina("<h2>Implantes</h2>"));
    if (antigo.estado !== "ok") throw new Error("esperava ok");
    const { servicos: _s, servicosNoSitemap: _n, ...v1 } = antigo;
    const m1 = montarMatriz({
      snapshots: [{ ...snaps[0]!, esquema: 1, retratos: { A: v1 as typeof antigo } }],
      concorrentes,
    });
    expect(m1.concorrentes[0]?.celulas.implantes.estado).toBe("sem_leitura");
  });

  it("relatório traz a ressalva de rank local, sem superioridade e sem painel misturado", () => {
    const md = relatorioComparativo(m, "2026-12-04");
    expect(md).toContain("ponto geográfico, consulta, dispositivo e horário");
    expect(md).toContain("sem juízo clínico");
    expect(md).toContain("Search Console, SERP/Maps licenciado e AEO são separados");
    expect(md).toContain("https://a.test/u em 2026-12-04");
    expect(md).not.toMatch(/melhor|superior(?!idade)|líder/iu);
  });
});

describe("páginas da JP", () => {
  it("cada tratamento publicado do jp.ts tem intenção mapeada, e cada rota é única", () => {
    const slugs = PAGINAS_JP.map((p) => p.slug);
    for (const t of TRATAMENTOS) expect(slugs).toContain(t.slug);
    expect(new Set(PAGINAS_JP.map((p) => p.rota)).size).toBe(PAGINAS_JP.length);
    for (const i of INTENCOES) expect(PAGINAS_JP.some((p) => p.intencao === i)).toBe(true);
  });
});
