/**
 * Janela semanal do relatório do Search Console.
 *
 * O Search Console publica os dados com ~2 a 3 dias de atraso, então uma janela
 * que terminasse "hoje" traria os últimos dias vazios e o relatório leria isso
 * como queda. Por isso a janela termina ATRASO_PADRAO_DIAS antes de hoje e tem
 * 7 dias corridos. Sem imports com "@/": o script carrega este arquivo direto
 * pelo Node. A data de hoje entra por parâmetro (nada de `new Date()` aqui
 * dentro), para o teste ser determinístico.
 */
export const ATRASO_PADRAO_DIAS = 3;
export const DIAS_DA_JANELA = 7;

export type Janela = {
  /** AAAA-MM-DD, inclusive. */
  inicio: string;
  /** AAAA-MM-DD, inclusive. */
  fim: string;
  atrasoDias: number;
  dias: number;
};

const DIA_MS = 86_400_000;

/** Meia-noite UTC de uma data AAAA-MM-DD. */
export function dataUtc(iso: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(iso);
  if (m === null) throw new Error(`data inválida: ${iso}`);
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
}

export const formatarData = (d: Date): string => d.toISOString().slice(0, 10);

export const somarDias = (iso: string, dias: number): string =>
  formatarData(new Date(dataUtc(iso).getTime() + dias * DIA_MS));

export function janelaSemanal(
  hoje: Date,
  atrasoDias: number = ATRASO_PADRAO_DIAS,
  dias: number = DIAS_DA_JANELA,
): Janela {
  const fim = somarDias(formatarData(hoje), -atrasoDias);
  return { inicio: somarDias(fim, -(dias - 1)), fim, atrasoDias, dias };
}

/** Semana ISO 8601 da data (AAAA-Wnn), usada no nome do arquivo. */
export function semanaIso(iso: string): string {
  const d = dataUtc(iso);
  const diaSemana = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
  // A quinta-feira da semana decide a qual ano ela pertence.
  const quinta = new Date(d.getTime() + (4 - diaSemana) * DIA_MS);
  const ano = quinta.getUTCFullYear();
  const dias = Math.floor((quinta.getTime() - Date.UTC(ano, 0, 1)) / DIA_MS);
  const semana = Math.floor(dias / 7) + 1;
  return `${String(ano)}-W${String(semana).padStart(2, "0")}`;
}

/**
 * Dias da janela sem linha na série por data: ou o Search Console ainda não
 * publicou, ou de fato não houve impressão. A API não distingue; o relatório
 * registra como "sem dado" e nunca como zero.
 */
export function diasSemDado(janela: Janela, datasComDado: readonly string[]): string[] {
  const tem = new Set(datasComDado);
  const faltando: string[] = [];
  for (let i = 0; i < janela.dias; i++) {
    const d = somarDias(janela.inicio, i);
    if (!tem.has(d)) faltando.push(d);
  }
  return faltando;
}

/** Última data com dado (ou null). */
export function ultimaDataComDado(datasComDado: readonly string[]): string | null {
  if (datasComDado.length === 0) return null;
  return [...datasComDado].sort().at(-1) ?? null;
}

/** Dias da janela dentro da margem de atraso: o Google ainda pode revisá-los. */
export function diasProvisorios(janela: Janela, hoje: Date, margemDias = 3): string[] {
  const limite = somarDias(formatarData(hoje), -margemDias);
  const saida: string[] = [];
  for (let i = 0; i < janela.dias; i++) {
    const d = somarDias(janela.inicio, i);
    if (d > limite) saida.push(d);
  }
  return saida;
}
