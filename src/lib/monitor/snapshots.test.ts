import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { classificarRetrato } from "./retrato";
import {
  gravarSnapshot,
  lerSnapshots,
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
});
