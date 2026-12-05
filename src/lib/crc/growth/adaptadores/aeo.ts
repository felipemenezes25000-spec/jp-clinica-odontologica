/**
 * AEO: o que o monitor de IA (`scripts/monitor-aeo.mjs`) mediu.
 *
 * ============================================================================
 *  ISTO É UM RETRATO DO BUILD, NÃO UMA LEITURA AO VIVO. Os arquivos
 *  `docs/monitoramento/aeo/AAAA-MM.jsonl` entram no pacote do SERVIDOR por
 *  `import.meta.glob(..., ?raw)`: o runtime da Vercel não enxerga `docs/` em
 *  disco. Uma coleta nova só aparece no painel depois de um novo deploy, e a
 *  tela diz isso.
 *
 *  SEM ARQUIVOS: `sem_dados` (o monitor nunca rodou). DADO MAIS VELHO QUE 35
 *  DIAS: `desatualizado`.
 *
 *  O TEXTO DAS RESPOSTAS DAS PLATAFORMAS NUNCA SAI daqui — só taxas agregadas
 *  por plataforma, calculadas com a regra do monitor: o denominador é a
 *  consulta VÁLIDA, e sem consulta válida a taxa é `null`, nunca 0.
 * ============================================================================
 */
import { metricasDe } from "../../../aeo/metricas";
import type { LinhaConsulta } from "../../../aeo/registro";
import type { Adaptador } from "../contrato";
import { FRESCOR_MAXIMO_EM_DIAS } from "../frescor";

export type ResumoAeoDaPlataforma = {
  plataforma: string;
  consultasValidas: number;
  consultasIndisponiveis: number;
  /** Pergunta SEM o nome da clínica: a métrica principal. */
  taxaDeMencaoNaDescoberta: number | null;
  taxaDeSiteCitadoNaDescoberta: number | null;
  taxaDeRecomendacaoNaDescoberta: number | null;
  semCredencial: boolean;
};

export type DadosAeo = {
  /** Dia da rodada mais recente (AAAA-MM-DD). */
  dataDaRodada: string;
  plataformas: readonly ResumoAeoDaPlataforma[];
  /** Quantas linhas do arquivo não puderam ser lidas. */
  linhasIgnoradas: number;
};

export type ArquivosDoBuild = Record<string, string>;

/** Vite troca isto por um mapa de carregadores em build; nada é lido em disco. */
const CARREGADORES_AEO = import.meta.glob<string>("/docs/monitoramento/aeo/*.jsonl", {
  query: "?raw",
  import: "default",
});

export async function lerArquivosDoBuildAeo(): Promise<ArquivosDoBuild> {
  const saida: ArquivosDoBuild = {};
  for (const [caminho, carregar] of Object.entries(CARREGADORES_AEO)) {
    saida[caminho] = await carregar();
  }
  return saida;
}

const texto = (v: unknown): v is string => typeof v === "string";

/** Guarda manual: só aceita a linha que tem o que as métricas leem. */
function comoLinha(bruto: unknown): LinhaConsulta | null {
  if (typeof bruto !== "object" || bruto === null) return null;
  const o = bruto as Record<string, unknown>;
  if (!texto(o["runId"]) || !texto(o["data"]) || !texto(o["plataforma"]) || !texto(o["status"])) {
    return null;
  }
  if (!["ok", "erro", "sem_credencial"].includes(o["status"])) return null;
  if (Number.isNaN(Date.parse(o["data"]))) return null;

  const bool = (k: string): boolean => o[k] === true;
  return {
    runId: o["runId"],
    data: o["data"],
    plataforma: o["plataforma"],
    status: o["status"] as LinhaConsulta["status"],
    tipo: texto(o["tipo"]) ? (o["tipo"] as LinhaConsulta["tipo"]) : null,
    erro: texto(o["erro"]) ? o["erro"] : null,
    // Só o necessário para a regra de "consulta válida". O texto não é mantido.
    resposta: texto(o["resposta"]) && o["resposta"].trim() !== "" ? "x" : null,
    marcaMencionada: bool("marcaMencionada"),
    siteCitado: bool("siteCitado"),
    recomendada: bool("recomendada"),
    homonimoDetectado: bool("homonimoDetectado"),
  } as unknown as LinhaConsulta;
}

/** Lê os arquivos já em memória. Pura: o teste passa texto sintético. */
export function resumirAeo(
  arquivos: ArquivosDoBuild,
): { dados: DadosAeo; dadosAte: string } | null {
  const linhas: LinhaConsulta[] = [];
  let ignoradas = 0;

  for (const conteudo of Object.values(arquivos)) {
    for (const bruta of conteudo.split(/\r?\n/u)) {
      if (bruta.trim() === "") continue;
      try {
        const l = comoLinha(JSON.parse(bruta) as unknown);
        if (l === null) ignoradas += 1;
        else linhas.push(l);
      } catch {
        ignoradas += 1;
      }
    }
  }

  if (linhas.length === 0) return null;

  const maisRecente = linhas.reduce((a, b) => (Date.parse(b.data) > Date.parse(a.data) ? b : a));
  const daRodada = linhas.filter((l) => l.runId === maisRecente.runId);

  const plataformas = [...new Set(daRodada.map((l) => l.plataforma))].sort().map((nome) => {
    const dela = daRodada.filter((l) => l.plataforma === nome);
    const descoberta = metricasDe(dela.filter((l) => l.tipo === "descoberta"));
    const total = metricasDe(dela);
    return {
      plataforma: nome,
      consultasValidas: total.validas,
      consultasIndisponiveis: total.indisponiveis,
      taxaDeMencaoNaDescoberta: descoberta.taxaMencao,
      taxaDeSiteCitadoNaDescoberta: descoberta.taxaSiteCitado,
      taxaDeRecomendacaoNaDescoberta: descoberta.taxaRecomendada,
      semCredencial: dela.some((l) => l.status === "sem_credencial"),
    };
  });

  return {
    dados: {
      dataDaRodada: new Date(Date.parse(maisRecente.data)).toISOString().slice(0, 10),
      plataformas,
      linhasIgnoradas: ignoradas,
    },
    dadosAte: new Date(Date.parse(maisRecente.data)).toISOString(),
  };
}

export function adaptadorAeo(
  carregar: () => Promise<ArquivosDoBuild> = lerArquivosDoBuildAeo,
): Adaptador<DadosAeo> {
  return {
    fonte: "aeo",
    versaoMetrica: "aeo-v2",
    responsavel: "Felipe (rodar o monitor e subir o resultado ao repositório)",
    proximoPasso:
      "Rodar `node scripts/monitor-aeo.mjs` com as chaves das plataformas no ambiente local, versionar docs/monitoramento/aeo/ e fazer novo deploy: o painel só enxerga o que estava no build.",
    frescorMaximoEmDias: FRESCOR_MAXIMO_EM_DIAS.aeo,
    async ler() {
      const resumo = resumirAeo(await carregar());
      if (resumo === null) {
        return {
          tipo: "sem_dados",
          aviso: "Nenhuma rodada do monitor de IA foi versionada ainda; não há o que mostrar.",
        };
      }
      return {
        tipo: "ok",
        dados: resumo.dados,
        dadosAte: resumo.dadosAte,
        aviso: "Retrato do build: uma coleta nova só aparece depois de um novo deploy.",
      };
    },
  };
}
