/*
 * ============================================================================
 *  O QUE O CRC ACEITA NA URL.
 *
 *  `validateSearch` da rota `/crc`. Fica fora de `src/routes` para ter teste
 *  (arquivo de rota só exporta a rota).
 *
 *  TODA CHAVE CONHECIDA VOLTA PRESENTE, com `undefined` quando o valor não
 *  presta. O roteador (`@tanstack/router-core`, `router.js`, em matchRoutes)
 *  monta a busca de cada rota como `{ ...buscaDoPai, ...validada }`, e a busca
 *  do pai da `/crc` é a busca BRUTA da URL. Uma chave omitida pela validação,
 *  portanto, não some: o valor bruto passa por baixo. Foi assim que
 *  `?periodo=9000` chegou ao painel Growth como 9000 (o servidor recusou, e a
 *  tela mostrou o erro em vez de voltar para 30 dias) e que `?janela=9000`
 *  chegava à agenda. Com a chave presente e `undefined`, o espalhamento a
 *  sobrescreve, e quem lê usa o padrão (`busca.periodo ?? 30`).
 *
 *  Por isso os tipos são `T | undefined`: com `exactOptionalPropertyTypes`,
 *  "ausente" e "undefined" são coisas diferentes, e aqui precisamos da
 *  segunda.
 * ============================================================================
 */

export type BuscaDoCrc = {
  paciente?: string | undefined;
  conversa?: string | undefined;
  janela?: number | undefined;
  q?: string | undefined;
  ficha?: string | undefined;
  tipo?: string | undefined;
  etapa?: string | undefined;
  minhas?: boolean | undefined;
  periodo?: number | undefined;
  clinica?: string | undefined;
};

/** Janelas que a agenda oferece. `?janela=9000` seria uma consulta de 25 anos. */
export const JANELAS_DA_AGENDA = [7, 14, 30] as const;

/** Períodos que o painel Growth oferece. */
export const PERIODOS_DO_GROWTH = [7, 30, 90] as const;

// O roteador lê cada valor como JSON: `?q=123` digitado à mão chega como o
// NÚMERO 123. Número finito vira texto, para não perder a busca.
const texto = (v: unknown): string | undefined => {
  const s = typeof v === "number" && Number.isFinite(v) ? String(v) : v;
  return typeof s === "string" && s.trim().length > 0 ? s.trim() : undefined;
};

const umDe = (lista: readonly number[], v: unknown): number | undefined => {
  const n = Number(v);
  return lista.includes(n) ? n : undefined;
};

export function validarBuscaDoCrc(busca: Record<string, unknown>): BuscaDoCrc {
  // `?minhas=1` e `?minhas=true` são a mesma intenção (o roteador entrega 1 e
  // true já convertidos). Qualquer outra coisa é ausência: um filtro ligado
  // por engano esconde trabalho de alguém.
  const cru = busca["minhas"];
  const minhas = cru === true || cru === "1" || cru === "true" || cru === 1;

  // A unidade é só um identificador: o servidor confere se o usuário a alcança.
  const clinicaBruta = texto(busca["clinica"]);
  const clinica =
    clinicaBruta !== undefined && clinicaBruta.length <= 64 ? clinicaBruta : undefined;

  return {
    paciente: texto(busca["paciente"]),
    conversa: texto(busca["conversa"]),
    janela: umDe(JANELAS_DA_AGENDA, busca["janela"]),
    q: texto(busca["q"]),
    ficha: texto(busca["ficha"]),
    tipo: texto(busca["tipo"]),
    etapa: texto(busca["etapa"]),
    minhas: minhas ? true : undefined,
    periodo: umDe(PERIODOS_DO_GROWTH, busca["periodo"]),
    clinica,
  };
}
