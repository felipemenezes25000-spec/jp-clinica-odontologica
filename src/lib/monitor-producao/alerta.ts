/**
 * Decisão PURA do alerta do monitor de produção: dado o resultado dos passos
 * e as issues abertas, diz o que fazer com as issues. Quem executa é o
 * workflow (`gh`); aqui não há rede, relógio nem shell, então cada cenário
 * tem teste (alerta.test.ts), em vez de depender de um disparo no GitHub.
 *
 * Sem imports com "@/" nem sintaxe não apagável: scripts/alerta-issue.mjs
 * carrega este arquivo direto pelo Node (type stripping).
 *
 * REGRAS
 *  - Passo que não terminou em "success" (failure, skipped, cancelled, vazio)
 *    conta como falha: "skipped" quer dizer que o monitor nem rodou, e isso
 *    não é "voltou ao normal".
 *  - Falha sem issue aberta: criar UMA.
 *  - Falha com issue aberta: editar a mais antiga e comentar. Se houver
 *    duplicatas com o mesmo título (corrida entre schedule e dispatch, ou
 *    abertura manual), fecham-se as mais novas. Nunca se cria outra.
 *  - Tudo em "success": fechar toda issue aberta com o título; sem issue, nada.
 */

export type IssueAberta = { number: number; title: string };

export type AcaoDeAlerta =
  | { tipo: "criar"; titulo: string; rotulo: string }
  | { tipo: "editar"; numero: number; comentario: string }
  | { tipo: "fechar"; numero: number; comentario: string };

export type EntradaDoAlerta = {
  /** Resultado dos passos (`steps.<id>.outcome`), separados por espaço ou em lista. */
  resultados: string | readonly string[];
  titulo: string;
  rotulo: string;
  issuesAbertas: readonly IssueAberta[];
  /** Link da execução, para os comentários. */
  execucao: string;
  /** Data UTC (AAAA-MM-DD), injetada para o teste ser determinístico. */
  data: string;
};

export function listaDeResultados(resultados: string | readonly string[]): string[] {
  const lista = typeof resultados === "string" ? resultados.split(/\s+/u) : [...resultados];
  return lista.map((r) => r.trim()).filter((r) => r !== "");
}

/** Tudo "success" e pelo menos um passo: só então o site está normal. */
export function tudoNormal(resultados: string | readonly string[]): boolean {
  const lista = listaDeResultados(resultados);
  return lista.length > 0 && lista.every((r) => r === "success");
}

export function decidirAlerta(e: EntradaDoAlerta): AcaoDeAlerta[] {
  const iguais = e.issuesAbertas
    .filter((i) => i.title === e.titulo)
    .sort((a, b) => a.number - b.number);
  const [principal, ...duplicadas] = iguais;

  if (!tudoNormal(e.resultados)) {
    if (principal === undefined) return [{ tipo: "criar", titulo: e.titulo, rotulo: e.rotulo }];
    return [
      {
        tipo: "editar",
        numero: principal.number,
        comentario: `Ainda com falha em ${e.data}. ${e.execucao}`,
      },
      ...duplicadas.map((d): AcaoDeAlerta => ({
        tipo: "fechar",
        numero: d.number,
        comentario: `Duplicada de #${String(principal.number)}: o alerta fica numa issue só. ${e.execucao}`,
      })),
    ];
  }

  return iguais.map((i): AcaoDeAlerta => ({
    tipo: "fechar",
    numero: i.number,
    comentario: `Voltou ao normal em ${e.data}. ${e.execucao}`,
  }));
}

/**
 * Corpo final da issue: o texto do verificador (ou, sem ele, uma frase) mais
 * o resultado de cada passo e o link do log. Só caminhos públicos e mensagens
 * técnicas; nenhum dado pessoal.
 */
export function montarCorpoFinal(e: {
  corpoDoVerificador: string;
  site: string;
  resultados: string | readonly string[];
  execucao: string;
}): string {
  const base =
    e.corpoDoVerificador.trim() === "" ? `O monitor falhou em ${e.site}.` : e.corpoDoVerificador;
  return [
    base,
    "",
    `Passos (verificador / auditor de SEO / orçamento): ${listaDeResultados(e.resultados).join(" ")}`,
    `Detalhes de cada passo no log da execução: ${e.execucao}`,
    "",
  ].join("\n");
}
