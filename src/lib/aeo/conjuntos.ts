/**
 * Conjuntos de perguntas do monitor AEO: o das 101 (docs/auditoria/aeo-perguntas.json)
 * e o de benchmark (docs/auditoria/aeo-conjuntos/benchmark.json), só com
 * perguntas NÃO marcadas. Sem imports com "@/": o script carrega pelo Node.
 *
 * A versão gravada em cada linha é o HASH do conteúdo do arquivo inteiro
 * (não o recorte filtrado): dois recortes da mesma versão são comparáveis,
 * e qualquer edição de pergunta muda a versão sozinha.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { PerguntaAeo } from "./cobertura.ts";
import { ESTAGIOS } from "./cobertura.ts";
import { tipoDaPergunta } from "./classificar.ts";

export const NOMES_CONJUNTO = ["101", "benchmark"] as const;
export type NomeConjunto = (typeof NOMES_CONJUNTO)[number];

export const GRUPOS_BENCHMARK = [
  "descoberta",
  "decisao",
  "servico",
  "geografica",
  "urgencia",
  "pos_atendimento",
] as const;

export type Conjunto = {
  nome: NomeConjunto;
  /** Rótulo humano do arquivo (benchmark) ou "101". */
  versaoArquivo: string;
  /** sha256 (12 hex) do conteúdo bruto do arquivo. */
  versaoConjunto: string;
  perguntas: PerguntaAeo[];
};

export class ErroConjunto extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroConjunto";
  }
}

/**
 * Recorte efetivo de uma rodada: as perguntas que de fato entraram no plano
 * (depois de --grupo, --regiao, --estagio, --tipo e --limite) e os concorrentes
 * analisados. Duas séries só são comparáveis com o mesmo recorte: o piloto de
 * 10 perguntas não vira baseline da bateria inteira.
 */
export function recorteDaRodada(
  perguntas: readonly string[],
  concorrentes: readonly string[],
): string {
  const ordenar = (l: readonly string[]) =>
    [...new Set(l)].sort((a, b) => a.localeCompare(b, "pt-BR"));
  return hashConteudo(
    JSON.stringify({ perguntas: ordenar(perguntas), concorrentes: ordenar(concorrentes) }),
  );
}

export const hashConteudo = (texto: string): string =>
  createHash("sha256").update(texto.replace(/\r\n/gu, "\n")).digest("hex").slice(0, 12);

type ItemBenchmark = {
  id?: string;
  grupo?: string;
  estagio?: string;
  pergunta?: string;
  regiao?: string | null;
  localizada?: boolean;
  observacao?: string;
};

/** Valida e converte o JSON do benchmark. Lança ErroConjunto com a causa. */
export function lerBenchmark(texto: string): Omit<Conjunto, "nome"> {
  const j = JSON.parse(texto) as { versao?: string; perguntas?: ItemBenchmark[] };
  if (typeof j.versao !== "string" || j.versao === "")
    throw new ErroConjunto("benchmark sem `versao`");
  if (!Array.isArray(j.perguntas) || j.perguntas.length === 0)
    throw new ErroConjunto("benchmark sem perguntas");
  const vistas = new Set<string>();
  const perguntas = j.perguntas.map((i, n): PerguntaAeo => {
    const rotulo = `benchmark[${String(n)}]`;
    const pergunta = i.pergunta ?? "";
    if (pergunta.trim() === "") throw new ErroConjunto(`${rotulo}: pergunta vazia`);
    if (!(GRUPOS_BENCHMARK as readonly string[]).includes(i.grupo ?? ""))
      throw new ErroConjunto(`${rotulo}: grupo inválido (${String(i.grupo)})`);
    if (!(ESTAGIOS as readonly string[]).includes(i.estagio ?? ""))
      throw new ErroConjunto(`${rotulo}: estágio inválido (${String(i.estagio)})`);
    // Benchmark mede DESCOBERTA: nunca o nome da JP, da Dra. Juliana ou apelido.
    if (tipoDaPergunta(pergunta) !== "descoberta")
      throw new ErroConjunto(`${rotulo}: pergunta nomeia a clínica (não pode ser do benchmark)`);
    const chave = pergunta.toLowerCase();
    if (vistas.has(chave)) throw new ErroConjunto(`${rotulo}: pergunta repetida`);
    vistas.add(chave);
    const regiao = i.regiao ?? null;
    if (i.localizada === true && regiao === null)
      throw new ErroConjunto(`${rotulo}: localizada exige regiao`);
    return {
      estagio: i.estagio as string,
      tipo: "descoberta",
      pergunta,
      localizada: i.localizada === true,
      cobertura: "LACUNA",
      paginaAlvo: null,
      observacao: i.observacao ?? "",
      grupo: i.grupo as string,
      regiao,
    };
  });
  return { versaoArquivo: j.versao, versaoConjunto: hashConteudo(texto), perguntas };
}

export function carregarConjunto(raiz: string, nome: NomeConjunto): Conjunto {
  if (nome === "benchmark") {
    const texto = readFileSync(join(raiz, "docs/auditoria/aeo-conjuntos/benchmark.json"), "utf8");
    return { nome, ...lerBenchmark(texto) };
  }
  const texto = readFileSync(join(raiz, "docs/auditoria/aeo-perguntas.json"), "utf8");
  return {
    nome,
    versaoArquivo: "101",
    versaoConjunto: hashConteudo(texto),
    perguntas: JSON.parse(texto) as PerguntaAeo[],
  };
}

export type FiltroPerguntas = {
  estagio: string | null;
  tipo: string | null;
  grupo: string | null;
  regiao: string | null;
};

const semAcento = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export function filtrarPerguntas(
  perguntas: readonly PerguntaAeo[],
  f: FiltroPerguntas,
): PerguntaAeo[] {
  return perguntas.filter(
    (p) =>
      (f.estagio === null || p.estagio === f.estagio) &&
      (f.tipo === null || p.tipo === f.tipo) &&
      (f.grupo === null || p.grupo === f.grupo) &&
      (f.regiao === null || (p.regiao != null && semAcento(p.regiao) === semAcento(f.regiao))),
  );
}
