/**
 * Snapshots datados e IMUTÁVEIS do monitor de concorrentes.
 * Sem imports com "@/": o script carrega este arquivo pelo Node.
 *
 * Um arquivo por rodada (AAAA-MM-DD.json; segunda rodada no dia vira
 * AAAA-MM-DD-2.json), gravado com flag "wx": se o arquivo existe, a gravação
 * falha em vez de sobrescrever. O histórico é a pasta inteira.
 */
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

import type { Retrato, RetratoOk } from "./retrato.ts";

/** Esquema 1: só hashes. Esquema 2: + campos observáveis (ver retrato.ts). Leitura aceita os dois. */
export type SnapshotConcorrentes = {
  esquema: 1 | 2;
  data: string;
  retratos: Record<string, Retrato>;
  /** Campos que mudaram entre este e o último retrato ok de cada concorrente. */
  mudancas: { nome: string; campo: string; de: string | null; para: string | null }[];
  cobertura: { lidos: number; total: number; texto: string };
  /** Concorrentes sem URL em monitor-concorrentes.json (identificação humana). */
  pendentesDeIdentificacao: string[];
  /** Esquema 2: o que este snapshot NÃO permite concluir. */
  limitacoes?: string[];
};

/** Limitações que acompanham todo diff e todo relatório (nada disto é ranking). */
export const LIMITACOES_PADRAO: readonly string[] = [
  "Só HTML público permitido pelo robots.txt; sem Google Maps, sem área logada.",
  "Hash diz QUE algo mudou, não o quê; o texto de terceiros não é guardado.",
  "Páginas renderizadas só no navegador (JavaScript) aparecem vazias ou pobres: ausência de termo não prova ausência do serviço.",
  "Lacuna (403, timeout, robots) não é retrato e não permite concluir nada sobre o SEO do concorrente.",
  "Mudança de página não é estratégia nem resultado: nenhuma métrica de tráfego, receita ou posição é estimada.",
];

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
  return nomes.map((f) => normalizarSnapshot(JSON.parse(readFileSync(join(dir, f), "utf8"))));
}

/** Leitura tolerante: esquema 1 e 2 viram o mesmo tipo, com padrões para o que faltar. */
export function normalizarSnapshot(bruto: unknown): SnapshotConcorrentes {
  const b = (bruto ?? {}) as Partial<SnapshotConcorrentes>;
  const retratos = b.retratos ?? {};
  const lidos = Object.values(retratos).filter((r) => r.estado === "ok").length;
  return {
    esquema: b.esquema === 2 ? 2 : 1,
    data: b.data ?? "",
    retratos,
    mudancas: b.mudancas ?? [],
    cobertura: b.cobertura ?? {
      lidos,
      total: Object.keys(retratos).length,
      texto: `${String(lidos)}/${String(Object.keys(retratos).length)}`,
    },
    pendentesDeIdentificacao: b.pendentesDeIdentificacao ?? [],
    ...(b.limitacoes === undefined ? {} : { limitacoes: b.limitacoes }),
  };
}

/**
 * Relatório de mudanças de UMA rodada, em Markdown. Só campos e hashes: o
 * texto de terceiros nunca entra. Rodada sem mudança diz isso em vez de calar.
 */
export function relatorioDeMudancas(s: SnapshotConcorrentes): string {
  const linhas: string[] = [`## Rodada ${s.data} (cobertura ${s.cobertura.texto})`, ""];
  if (s.mudancas.length === 0) {
    linhas.push("Nenhuma mudança significativa entre retratos legíveis.", "");
  } else {
    linhas.push("| Concorrente | Campo | De | Para |", "| --- | --- | --- | --- |");
    for (const m of s.mudancas) {
      linhas.push(`| ${m.nome} | ${m.campo} | ${m.de ?? "—"} | ${m.para ?? "—"} |`);
    }
    linhas.push("");
  }
  const lacunas = Object.entries(s.retratos).filter(
    (e): e is [string, Extract<Retrato, { estado: "lacuna" }>] => e[1].estado === "lacuna",
  );
  if (lacunas.length > 0) {
    linhas.push("Sem leitura nesta rodada (lacuna, não mudança):", "");
    for (const [nome, r] of lacunas) linhas.push(`- ${nome}: ${r.motivoLacuna}`);
    linhas.push("");
  }
  if (s.pendentesDeIdentificacao.length > 0) {
    linhas.push(
      `Pendentes de identificação (sem URL): ${s.pendentesDeIdentificacao.join(", ")}.`,
      "",
    );
  }
  linhas.push("Limitações:", "");
  for (const l of s.limitacoes ?? LIMITACOES_PADRAO) linhas.push(`- ${l}`);
  linhas.push("");
  return linhas.join("\n");
}

/** Anexa a rodada a mudancas-AAAA-MM.md (cria com cabeçalho se não existir). */
export function gravarRelatorioDeMudancas(
  dir: string,
  data: Date,
  s: SnapshotConcorrentes,
): string {
  mkdirSync(dir, { recursive: true });
  const arquivo = join(dir, `mudancas-${data.toISOString().slice(0, 7)}.md`);
  const cabecalho = `# Mudanças observadas nos concorrentes (${data.toISOString().slice(0, 7)})

Gerado por scripts/monitor-concorrentes.mjs --gravar. Só dados públicos e hashes.

`;
  if (!existsSync(arquivo)) writeFileSync(arquivo, cabecalho, { flag: "wx" });
  appendFileSync(arquivo, `${relatorioDeMudancas(s)}\n`);
  return arquivo;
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
