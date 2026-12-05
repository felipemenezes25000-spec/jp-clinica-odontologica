import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { classificarRetrato } from "./retrato";
import {
  gravarRelatorioDeMudancas,
  gravarSnapshot,
  lerSnapshots,
  relatorioDeMudancas,
  ultimoOkPorConcorrente,
  type SnapshotConcorrentes,
} from "./snapshots";

let dir = "";
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "snap-"));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

const snap = (
  retratos: SnapshotConcorrentes["retratos"],
  data = "2026-12-04T10:00:00Z",
): SnapshotConcorrentes => ({
  esquema: 1,
  data,
  retratos,
  mudancas: [{ nome: "a", campo: "h1", de: "1", para: "2" }],
  cobertura: { lidos: 1, total: 1, texto: "1/1" },
  pendentesDeIdentificacao: [],
});

const ok = classificarRetrato({
  url: "https://a.test/",
  status: 200,
  html: "<title>T</title><h1>H</h1><p>corpo</p>",
});
const lacuna = classificarRetrato({ url: "https://a.test/", status: 403 });

describe("snapshots datados", () => {
  it("duas gravações no mesmo dia geram AAAA-MM-DD.json e AAAA-MM-DD-2.json", () => {
    const d = new Date("2026-12-04T12:00:00Z");
    const a = gravarSnapshot(dir, d, snap({ a: ok }));
    const b = gravarSnapshot(dir, d, snap({ a: ok }));
    expect(basename(a)).toBe("2026-12-04.json");
    expect(basename(b)).toBe("2026-12-04-2.json");
  });

  it("persiste as mudanças e não sobrescreve o primeiro arquivo", () => {
    const d = new Date("2026-12-04T12:00:00Z");
    const a = gravarSnapshot(dir, d, snap({ a: ok }));
    const antes = readFileSync(a, "utf8");
    gravarSnapshot(dir, d, snap({ a: lacuna }));
    expect(readFileSync(a, "utf8")).toBe(antes);
    expect(JSON.parse(antes).mudancas).toHaveLength(1);
  });

  it("lacuna na 2ª rodada não apaga o último ok da 1ª", () => {
    gravarSnapshot(dir, new Date("2026-12-04T12:00:00Z"), snap({ a: ok }));
    gravarSnapshot(dir, new Date("2026-12-11T12:00:00Z"), snap({ a: lacuna }));
    const base = ultimoOkPorConcorrente(lerSnapshots(dir));
    expect(base["a"]?.estado).toBe("ok");
  });

  it("lê em ordem cronológica, inclusive o sufixo -2 antes do dia seguinte", () => {
    const d = new Date("2026-12-04T12:00:00Z");
    gravarSnapshot(dir, new Date("2026-12-05T12:00:00Z"), snap({}, "dia5"));
    gravarSnapshot(dir, d, snap({}, "dia4a"));
    gravarSnapshot(dir, d, snap({}, "dia4b"));
    expect(lerSnapshots(dir).map((s) => s.data)).toEqual(["dia4a", "dia4b", "dia5"]);
  });

  it("pasta inexistente = sem histórico", () => {
    expect(lerSnapshots(join(dir, "nao-existe"))).toEqual([]);
  });

  it("lê esquema 1 e 2 na mesma pasta, e preenche o que faltar no 1", () => {
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "2026-12-03.json"),
      JSON.stringify({ esquema: 1, data: "2026-12-03", retratos: { a: ok } }),
    );
    gravarSnapshot(dir, new Date("2026-12-04T12:00:00Z"), { ...snap({ a: ok }), esquema: 2 });
    const lidos = lerSnapshots(dir);
    expect(lidos.map((s) => s.esquema)).toEqual([1, 2]);
    expect(lidos[0]?.mudancas).toEqual([]);
    expect(lidos[0]?.cobertura.texto).toBe("1/1");
  });

  it("relatório de mudanças: tabela, lacunas, limitações e nenhum texto de terceiros", () => {
    const md = relatorioDeMudancas({
      ...snap({ a: lacuna }),
      esquema: 2,
      pendentesDeIdentificacao: ["Sem Url"],
    });
    expect(md).toContain("| a | h1 | 1 | 2 |");
    expect(md).toContain("a: HTTP 403");
    expect(md).toContain("Sem Url");
    expect(md).toContain("Limitações");
    const vazio = relatorioDeMudancas({ ...snap({}), mudancas: [] });
    expect(vazio).toContain("Nenhuma mudança significativa");
  });

  it("mudancas-AAAA-MM.md é anexado, não sobrescrito, e não polui a leitura de snapshots", () => {
    const d = new Date("2026-12-04T12:00:00Z");
    gravarSnapshot(dir, d, snap({ a: ok }));
    const a = gravarRelatorioDeMudancas(dir, d, snap({ a: ok }));
    gravarRelatorioDeMudancas(dir, d, snap({ a: ok }));
    expect(basename(a)).toBe("mudancas-2026-12.md");
    expect(readFileSync(a, "utf8").match(/## Rodada/gu)).toHaveLength(2);
    expect(lerSnapshots(dir)).toHaveLength(1);
  });
});
