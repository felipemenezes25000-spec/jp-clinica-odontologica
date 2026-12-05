/**
 * Supressão de células pequenas do painel de Growth.
 *
 * ============================================================================
 *  POR QUE EXISTE. O painel mostra contagens por origem, campanha, página e
 *  clínica. Numa clínica pequena, uma campanha com 1 contato é, na prática, uma
 *  pessoa: quem conhece o time identifica quem foi. Como o painel lida com
 *  saúde, a regra é conservadora e vale para QUALQUER quebra.
 *
 *    1. Célula com 1 a 4 casos não mostra o número: mostra "menos de 5".
 *       Zero continua sendo zero — não há ninguém a proteger numa célula vazia.
 *    2. SUPRESSÃO COMPLEMENTAR. Se o total é mostrado e só UMA célula ficou
 *       oculta, qualquer um recupera o número por subtração (total - visíveis).
 *       Então a menor célula visível e não vazia também é ocultada. Se não
 *       houver outra célula a ocultar, o total é que some.
 *
 *  Puro: sem relógio, sem banco, sem formatação de moeda.
 * ============================================================================
 */

/** Abaixo disto (e acima de zero) a célula não é exibida. */
export const LIMITE_DE_SUPRESSAO = 5;

export const TEXTO_SUPRIMIDO = "menos de 5";

export type MotivoDaSupressao = "menos_de_5" | "complementar";

export type CelulaEntrada = { chave: string; valor: number };

export type CelulaSaida = {
  chave: string;
  /** `null` quando suprimida: o número NUNCA sai do servidor. */
  valor: number | null;
  suprimida: boolean;
  motivo: MotivoDaSupressao | null;
  /** O texto pronto para a tela: o número, ou "menos de 5". */
  exibicao: string;
};

export type ResultadoDaSupressao = {
  celulas: CelulaSaida[];
  /** `null` quando o total tornaria possível recuperar uma célula oculta. */
  total: number | null;
  totalSuprimido: boolean;
};

const ehPequena = (valor: number): boolean => valor > 0 && valor < LIMITE_DE_SUPRESSAO;

/** Contagem exibida: inteiro, nunca negativa, nunca NaN. */
function inteiroSeguro(valor: number): number {
  return Number.isFinite(valor) && valor > 0 ? Math.trunc(valor) : 0;
}

/**
 * Aplica as duas regras a uma quebra de contagens.
 *
 * @param mostrarTotal quando `false`, o total nem é devolvido (e então a regra
 *   complementar não é necessária: sem total não há subtração possível).
 */
export function suprimirCelulas(
  entrada: readonly CelulaEntrada[],
  mostrarTotal = true,
): ResultadoDaSupressao {
  const limpas = entrada.map((c) => ({ chave: c.chave, valor: inteiroSeguro(c.valor) }));
  const total = limpas.reduce((t, c) => t + c.valor, 0);

  const ocultas = new Map<string, MotivoDaSupressao>();
  for (const c of limpas) {
    if (ehPequena(c.valor)) ocultas.set(c.chave, "menos_de_5");
  }

  let totalSuprimido = false;

  if (mostrarTotal && ocultas.size === 1) {
    // A menor célula visível e não vazia: a de menor risco de esconder
    // informação útil, e a que deixa a subtração com duas incógnitas.
    const candidata = limpas
      .filter((c) => !ocultas.has(c.chave) && c.valor > 0)
      .sort((a, b) => a.valor - b.valor || a.chave.localeCompare(b.chave, "pt-BR"))[0];

    if (candidata === undefined) totalSuprimido = true;
    else ocultas.set(candidata.chave, "complementar");
  }

  const celulas: CelulaSaida[] = limpas.map((c) => {
    const motivo = ocultas.get(c.chave) ?? null;
    return motivo === null
      ? {
          chave: c.chave,
          valor: c.valor,
          suprimida: false,
          motivo: null,
          exibicao: String(c.valor),
        }
      : { chave: c.chave, valor: null, suprimida: true, motivo, exibicao: TEXTO_SUPRIMIDO };
  });

  // Um total pequeno, sozinho, também identifica pessoas.
  const totalPequeno = mostrarTotal && ehPequena(total);

  return {
    celulas,
    total: mostrarTotal && !totalSuprimido && !totalPequeno ? total : null,
    totalSuprimido: mostrarTotal && (totalSuprimido || totalPequeno),
  };
}

/** Uma contagem isolada (sem quebra): só a regra 1. */
export function suprimirContagem(valor: number): { valor: number | null; exibicao: string } {
  const v = inteiroSeguro(valor);
  return ehPequena(v)
    ? { valor: null, exibicao: TEXTO_SUPRIMIDO }
    : { valor: v, exibicao: String(v) };
}
