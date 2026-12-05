/**
 * Gravação do relatório do Search Console: nunca sobrescreve. Cada rodada gera
 * AAAA-Wnn-<runId>.json e .md (flag "wx": se o arquivo existir, falha com
 * EEXIST em vez de apagar o histórico). Sem imports com "@/".
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { renderizarMarkdown, type Relatorio } from "./relatorio.ts";

export function gravarRelatorio(dir: string, r: Relatorio): { json: string; md: string } {
  mkdirSync(dir, { recursive: true });
  const base = join(dir, `${r.semana}-${r.runId}`);
  const json = `${base}.json`;
  const md = `${base}.md`;
  writeFileSync(json, `${JSON.stringify(r, null, 2)}\n`, { flag: "wx" });
  writeFileSync(md, renderizarMarkdown(r), { flag: "wx" });
  return { json, md };
}
