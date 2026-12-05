/**
 * A base dos adaptadores de fontes externas (Search Console, GA4, Perfil da
 * Empresa, Ads).
 *
 * ============================================================================
 *  HOJE NENHUM TEM CREDENCIAL, e é assim que deve ser: segredo mora em variável
 *  de ambiente do SERVIDOR, e este módulo só é carregado por `await import()`
 *  dentro do handler da server function. O valor da variável nunca é copiado
 *  para o resultado — só o NOME das que faltam.
 *
 *  Sem as variáveis: `sem_credenciais`. Com elas, mas sem um leitor: `sem_dados`
 *  com o aviso de que o conector ainda não existe (e não um zero inventado).
 *  O `leitor` é injetável: o dia em que a conexão for aprovada, ele entra aqui
 *  sem mexer no contrato, no orquestrador nem na tela. Um leitor é SOMENTE
 *  LEITURA.
 * ============================================================================
 */
import type { Adaptador, ContextoDeLeitura, IdDaFonte, Leitura } from "../contrato";
import { FRESCOR_MAXIMO_EM_DIAS } from "../frescor";

export type MetricaExterna = { id: string; rotulo: string; valor: number };
export type DadosExternos = { metricas: readonly MetricaExterna[] };

export type DefinicaoExterna = {
  fonte: Extract<IdDaFonte, "gsc" | "ga4" | "gbp" | "ads">;
  versaoMetrica: string;
  responsavel: string;
  proximoPasso: string;
  /** Nomes das variáveis de servidor exigidas (nunca os valores). */
  variaveis: readonly string[];
  leitor?: (contexto: ContextoDeLeitura) => Promise<Leitura<DadosExternos>>;
};

export function ehDadosExternos(dados: unknown): dados is DadosExternos {
  if (typeof dados !== "object" || dados === null) return false;
  const m = (dados as { metricas?: unknown }).metricas;
  return (
    Array.isArray(m) &&
    m.every((x) => {
      if (typeof x !== "object" || x === null) return false;
      const o = x as Record<string, unknown>;
      return (
        typeof o["id"] === "string" &&
        typeof o["rotulo"] === "string" &&
        typeof o["valor"] === "number" &&
        Number.isFinite(o["valor"])
      );
    })
  );
}

export function criarAdaptadorExterno(def: DefinicaoExterna): Adaptador<DadosExternos> {
  return {
    fonte: def.fonte,
    versaoMetrica: def.versaoMetrica,
    responsavel: def.responsavel,
    proximoPasso: def.proximoPasso,
    frescorMaximoEmDias: FRESCOR_MAXIMO_EM_DIAS[def.fonte],
    validar: ehDadosExternos,
    ler(contexto) {
      const faltam = def.variaveis.filter((nome) => {
        const v = contexto.ambiente(nome);
        return v === undefined || v.trim().length === 0;
      });
      if (faltam.length > 0) return Promise.resolve({ tipo: "sem_credenciais", faltam });

      if (def.leitor === undefined) {
        return Promise.resolve({
          tipo: "sem_dados",
          aviso:
            "As credenciais existem, mas o conector de leitura desta fonte ainda não foi implementado neste build.",
        });
      }
      return def.leitor(contexto);
    },
  };
}
