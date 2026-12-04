/**
 * Snapshots datados e IMUTÁVEIS do monitor de concorrentes.
 * Sem imports com "@/": o script carrega este arquivo pelo Node.
 *
 * Um arquivo por rodada (AAAA-MM-DD.json; segunda rodada no dia vira
 * AAAA-MM-DD-2.json), gravado com flag "wx": se o arquivo existe, a gravação
 * falha em vez de sobrescrever. O histórico é a pasta inteira.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { Retrato, RetratoOk } from "./retrato.ts";

export type SnapshotConcorrentes = {
  esquema: 1;
  data: string;
  retratos: Record<string, Retrato>;
  /** Campos que mudaram entre este e o último retrato ok de cada concorrente. */
  mudancas: { nome: string; campo: string; de: string | null; para: string | null }[];
  cobertura: { lidos: number; total: number; texto: string };
  /** Concorrentes sem URL em monitor-concorrentes.json (identificação humana). */
  pendentesDeIdentificacao: string[];
};

export function gravarSnapshot(dir: string, data: Date, conteudo: SnapshotConcorrentes): string {
  mkdirSync(dir, { recursive: true });
  const dia = data.toISOString().slice(0, 10);
  for (let n = 1; n < 1000; n++) {
    const arquivo = join(dir, n === 1 ? `${dia}.json` : `${dia}-${String(n)}.json`);
    try {
      writeFileSync(arquivo, `${JSON.stringify(conteudo, null, 2)}\n`, { flag: "wx" });
      return arquivo;
    } catch (e) {
      if ((e as { code?: string }).code !== "EEXIST") throw e;
    }
  }
  throw new Error("snapshots demais no mesmo dia");
}

/** Ordem cronológica: AAAA-MM-DD < AAAA-MM-DD-2 < … < dia seguinte. */
function ordem(nome: string): [string, number] {
  const m = /^(\d{4}-\d{2}-\d{2})(?:-(\d+))?\.json$/u.exec(nome);
  return [m?.[1] ?? nome, Number(m?.[2] ?? 1)];
}

export function lerSnapshots(dir: string): SnapshotConcorrentes[] {
  let nomes: string[];
  try {
    nomes = readdirSync(dir).filter((f) => /^\d{4}-\d{2}-\d{2}(-\d+)?\.json$/u.test(f));
  } catch {
    return [];
  }
  nomes.sort((a, b) => {
    const [da, na] = ordem(a);
    const [db, nb] = ordem(b);
    return da === db ? na - nb : da < db ? -1 : 1;
  });
  return nomes.map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as SnapshotConcorrentes);
}

/** Último retrato ok de cada concorrente: a base do diff, mesmo após lacunas. */
export function ultimoOkPorConcorrente(
  snapshots: readonly SnapshotConcorrentes[],
): Record<string, RetratoOk> {
  const saida: Record<string, RetratoOk> = {};
  for (const s of snapshots) {
    for (const [nome, r] of Object.entries(s.retratos)) {
      if (r.estado === "ok") saida[nome] = r;
    }
  }
  return saida;
}
