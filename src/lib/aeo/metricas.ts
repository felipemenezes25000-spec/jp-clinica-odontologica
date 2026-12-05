/**
 * Métricas do monitor AEO. Sem imports com "@/": o script as carrega pelo Node.
 *
 * REGRA CENTRAL: o denominador de toda taxa é o número de consultas VÁLIDAS
 * (status "ok" com resposta não vazia). Consulta com erro, sem credencial ou
 * com resposta vazia é INDISPONÍVEL: sai do denominador e a taxa nunca vira 0
 * por causa disso. Se não há nenhuma consulta válida, a taxa é null ("sem
 * dado"), nunca 0. A métrica principal é a de DESCOBERTA (pergunta sem o nome
 * da clínica); a de marca só mede se a IA conhece a JP quando é citada.
 */
import type { LinhaConsulta } from "./registro.ts";

export type Metricas = {
  /** Consultas realmente feitas (status ok ou erro). */
  tentadas: number;
  validas: number;
  /** erro + resposta vazia: tentadas e inúteis (= semResposta + erros). */
  indisponiveis: number;
  /** Resposta vazia: a plataforma respondeu, sem texto. NÃO é falha de rede/HTTP. */
  semResposta: number;
  /** Falhas (HTTP, timeout, rede, teto, credencial). */
  erros: number;
  /** Respostas válidas em que a classe de evidência é (ou inclui) confusão de entidade. */
  confusoes: number;
  taxaConfusao: number | null;
  mencoes: number;
  sitesCitados: number;
  recomendadas: number;
  homonimos: number;
  taxaMencao: number | null;
  taxaSiteCitado: number | null;
  taxaRecomendada: number | null;
};

export type ResumoPlataforma = {
  total: Metricas;
  marca: Metricas;
  descoberta: Metricas;
  /** Sem chave no ambiente: plataforma inteira indisponível na rodada. */
  semCredencial: boolean;
  credencialInvalida: boolean;
};

export type ResumoRodada = {
  runId: string | null;
  porPlataforma: Record<string, ResumoPlataforma>;
};

const taxa = (x: number, validas: number) => (validas === 0 ? null : x / validas);

const ehValida = (l: LinhaConsulta) => l.status === "ok" && (l.resposta ?? "").trim() !== "";

/** Resposta vazia: status "erro" com causa resposta_vazia, ou "ok" sem texto. */
export const ehSemResposta = (l: LinhaConsulta): boolean =>
  (l.status === "erro" && l.erro === "resposta_vazia") ||
  (l.status === "ok" && (l.resposta ?? "").trim() === "");

/** Confusão de entidade: classe principal ou secundária (linhas v2 caem no booleano antigo só em `homonimos`). */
export const temConfusao = (l: LinhaConsulta): boolean =>
  l.classeEvidencia === "confusao_entidade" ||
  (l.classesSecundarias ?? []).includes("confusao_entidade");

export function metricasDe(linhas: readonly LinhaConsulta[]): Metricas {
  const feitas = linhas.filter((l) => l.status === "ok" || l.status === "erro");
  const validas = feitas.filter(ehValida);
  const conta = (f: (l: LinhaConsulta) => boolean) => validas.filter(f).length;
  const mencoes = conta((l) => l.marcaMencionada);
  const sitesCitados = conta((l) => l.siteCitado);
  const recomendadas = conta((l) => l.recomendada);
  const semResposta = feitas.filter(ehSemResposta).length;
  const confusoes = conta(temConfusao);
  return {
    tentadas: feitas.length,
    validas: validas.length,
    indisponiveis: feitas.length - validas.length,
    semResposta,
    erros: feitas.length - validas.length - semResposta,
    confusoes,
    taxaConfusao: taxa(confusoes, validas.length),
    mencoes,
    sitesCitados,
    recomendadas,
    homonimos: conta((l) => l.homonimoDetectado),
    taxaMencao: taxa(mencoes, validas.length),
    taxaSiteCitado: taxa(sitesCitados, validas.length),
    taxaRecomendada: taxa(recomendadas, validas.length),
  };
}

/** `runId` filtra uma rodada; sem ele resume tudo que foi passado. */
export function resumir(
  linhas: readonly LinhaConsulta[],
  runId: string | null = null,
): ResumoRodada {
  const base = runId === null ? linhas : linhas.filter((l) => l.runId === runId);
  const porPlataforma: Record<string, ResumoPlataforma> = {};
  for (const nome of new Set(base.map((l) => l.plataforma))) {
    const dela = base.filter((l) => l.plataforma === nome);
    porPlataforma[nome] = {
      total: metricasDe(dela),
      marca: metricasDe(dela.filter((l) => l.tipo === "marca")),
      descoberta: metricasDe(dela.filter((l) => l.tipo === "descoberta")),
      semCredencial: dela.some((l) => l.status === "sem_credencial"),
      credencialInvalida: dela.some((l) => (l.erro ?? "").startsWith("credencial_invalida")),
    };
  }
  return { runId, porPlataforma };
}

export const formatarTaxa = (t: number | null) =>
  t === null ? "indisponível" : `${(t * 100).toFixed(1)}%`;
