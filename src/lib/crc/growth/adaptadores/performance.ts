/**
 * Performance: o laboratório documentado e o orçamento de bundle.
 *
 * ============================================================================
 *  TRÊS HONESTIDADES:
 *
 *   1. É LABORATÓRIO (PageSpeed/Lighthouse), NÃO DADO DE CAMPO. O CrUX é
 *      `null` até o site ter tráfego suficiente; a tela escreve "indisponível",
 *      e o arquivo diz `tipo: "laboratorio"` em cada medição.
 *   2. É CURADO À MÃO em `docs/auditoria/performance-lab.json`, a partir do
 *      que `PERFORMANCE.md` já documenta. Nenhuma medição nova é inventada.
 *   3. É UM RETRATO DO BUILD, como o AEO: o arquivo entra no pacote do servidor
 *      por `import.meta.glob(?raw)`. Uma medição nova só aparece depois de novo
 *      deploy.
 *
 *  O orçamento de bundle vem de `scripts/orcamento-de-bundle.json` (o mesmo
 *  que `scripts/conferir-bundle.mjs` aplica), e não é copiado.
 * ============================================================================
 */
import type { Adaptador } from "../contrato";
import { FRESCOR_MAXIMO_EM_DIAS } from "../frescor";

export type MedicaoDeLaboratorio = {
  id: string;
  data: string;
  ambiente: "producao" | "local";
  pagina: string;
  ferramenta: string;
  deploy: string | null;
  commit: string | null;
  tipo: "laboratorio";
  execucoes: number;
  desempenho: readonly number[];
  lcpSegundos: number | null;
  tbtMs: number | null;
  cls: number | null;
  fonteDoRegistro: string;
};

export type OrcamentoDePagina = {
  pagina: string;
  jsKbGz: number;
  cssKbGz: number;
  htmlKbGz: number;
};

export type DadosPerformance = {
  /** A medição mais recente de cada página. */
  ultimaPorPagina: readonly MedicaoDeLaboratorio[];
  /** Sempre `null` por enquanto: o dado de campo não existe. */
  crux: null;
  orcamentoDeBundle: readonly OrcamentoDePagina[];
};

const CARREGADOR_LAB = import.meta.glob<string>("/docs/auditoria/performance-lab.json", {
  query: "?raw",
  import: "default",
});
const CARREGADOR_ORCAMENTO = import.meta.glob<string>("/scripts/orcamento-de-bundle.json", {
  query: "?raw",
  import: "default",
});

export type TextosDoBuild = { laboratorio: string | null; orcamento: string | null };

export async function lerTextosDoBuildPerformance(): Promise<TextosDoBuild> {
  const primeiro = async (m: Record<string, () => Promise<string>>): Promise<string | null> => {
    const carregar = Object.values(m)[0];
    return carregar === undefined ? null : carregar();
  };
  return {
    laboratorio: await primeiro(CARREGADOR_LAB),
    orcamento: await primeiro(CARREGADOR_ORCAMENTO),
  };
}

const ehTexto = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const ehNumeroOuNulo = (v: unknown): v is number | null =>
  v === null || (typeof v === "number" && Number.isFinite(v));
const ehObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Valida UMA medição. Devolve o motivo da recusa, ou `null` se estiver certa. */
export function motivoDaMedicaoInvalida(m: unknown): string | null {
  if (!ehObjeto(m)) return "medição não é um objeto";
  if (!ehTexto(m["id"])) return "id ausente";
  if (!ehTexto(m["data"]) || Number.isNaN(Date.parse(m["data"])))
    return `${String(m["id"])}: data inválida`;
  if (m["ambiente"] !== "producao" && m["ambiente"] !== "local")
    return `${m["id"]}: ambiente inválido`;
  if (!ehTexto(m["pagina"]) || !m["pagina"].startsWith("/")) return `${m["id"]}: página inválida`;
  if (!ehTexto(m["ferramenta"])) return `${m["id"]}: ferramenta ausente`;
  if (m["tipo"] !== "laboratorio") return `${m["id"]}: o tipo precisa ser "laboratorio"`;
  if (!(m["deploy"] === null || ehTexto(m["deploy"]))) return `${m["id"]}: deploy inválido`;
  if (!(m["commit"] === null || ehTexto(m["commit"]))) return `${m["id"]}: commit inválido`;
  if (!Number.isInteger(m["execucoes"]) || (m["execucoes"] as number) < 1) {
    return `${m["id"]}: execucoes inválido`;
  }
  const notas = m["desempenho"];
  if (!Array.isArray(notas) || notas.length === 0) return `${m["id"]}: desempenho vazio`;
  if (!notas.every((n) => typeof n === "number" && n >= 0 && n <= 100)) {
    return `${m["id"]}: nota fora de 0 a 100`;
  }
  if (
    !ehNumeroOuNulo(m["lcpSegundos"]) ||
    !ehNumeroOuNulo(m["tbtMs"]) ||
    !ehNumeroOuNulo(m["cls"])
  ) {
    return `${m["id"]}: LCP, TBT ou CLS inválido`;
  }
  if (!ehTexto(m["fonteDoRegistro"])) return `${m["id"]}: fonte do registro ausente`;
  return null;
}

/** Valida o arquivo inteiro. Pura: o teste passa o JSON real e JSONs quebrados. */
export function lerLaboratorio(
  texto: string,
): { ok: true; medicoes: MedicaoDeLaboratorio[] } | { ok: false; motivo: string } {
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    return { ok: false, motivo: "JSON inválido" };
  }
  if (!ehObjeto(bruto)) return { ok: false, motivo: "raiz não é um objeto" };
  if (bruto["esquema"] !== 1) return { ok: false, motivo: "esquema desconhecido" };
  if (bruto["tipoDeDado"] !== "laboratorio")
    return { ok: false, motivo: "tipoDeDado precisa ser laboratorio" };
  // CrUX só entra com dado de campo de verdade; enquanto não existir, é null.
  if (bruto["crux"] !== null)
    return { ok: false, motivo: "crux deveria ser null enquanto não houver dado de campo" };

  const lista = bruto["medicoes"];
  if (!Array.isArray(lista)) return { ok: false, motivo: "medicoes ausente" };

  for (const m of lista) {
    const motivo = motivoDaMedicaoInvalida(m);
    if (motivo !== null) return { ok: false, motivo };
  }
  return { ok: true, medicoes: lista as MedicaoDeLaboratorio[] };
}

export function lerOrcamento(texto: string | null): OrcamentoDePagina[] {
  if (texto === null) return [];
  try {
    const bruto = JSON.parse(texto) as unknown;
    if (!ehObjeto(bruto)) return [];
    const saida: OrcamentoDePagina[] = [];
    for (const [pagina, v] of Object.entries(bruto)) {
      if (!pagina.startsWith("/") || !ehObjeto(v)) continue;
      const js = v["jsKbGz"];
      const css = v["cssKbGz"];
      const html = v["htmlKbGz"];
      if (typeof js === "number" && typeof css === "number" && typeof html === "number") {
        saida.push({ pagina, jsKbGz: js, cssKbGz: css, htmlKbGz: html });
      }
    }
    return saida;
  } catch {
    return [];
  }
}

export function ultimaMedicaoPorPagina(
  medicoes: readonly MedicaoDeLaboratorio[],
): MedicaoDeLaboratorio[] {
  const porPagina = new Map<string, MedicaoDeLaboratorio>();
  for (const m of medicoes) {
    const atual = porPagina.get(m.pagina);
    if (atual === undefined || Date.parse(m.data) >= Date.parse(atual.data)) {
      porPagina.set(m.pagina, m);
    }
  }
  return [...porPagina.values()].sort((a, b) => a.pagina.localeCompare(b.pagina, "pt-BR"));
}

export function adaptadorPerformance(
  carregar: () => Promise<TextosDoBuild> = lerTextosDoBuildPerformance,
): Adaptador<DadosPerformance> {
  return {
    fonte: "performance",
    versaoMetrica: "performance-lab-v1",
    responsavel: "Felipe (medir no PageSpeed e registrar em performance-lab.json)",
    proximoPasso:
      "Medir de novo no PageSpeed Insights após cada deploy relevante, acrescentar a medição em docs/auditoria/performance-lab.json e fazer novo deploy. O dado de campo (CrUX) depende de tráfego.",
    frescorMaximoEmDias: FRESCOR_MAXIMO_EM_DIAS.performance,
    async ler() {
      const textos = await carregar();
      if (textos.laboratorio === null) {
        return {
          tipo: "sem_dados",
          aviso: "O arquivo performance-lab.json não está no build.",
        };
      }

      const lab = lerLaboratorio(textos.laboratorio);
      if (!lab.ok) {
        return { tipo: "sem_dados", aviso: `performance-lab.json recusado: ${lab.motivo}.` };
      }
      if (lab.medicoes.length === 0) {
        return { tipo: "sem_dados", aviso: "performance-lab.json não tem nenhuma medição." };
      }

      const maisRecente = lab.medicoes.reduce((a, b) =>
        Date.parse(b.data) > Date.parse(a.data) ? b : a,
      );

      return {
        tipo: "ok",
        dados: {
          ultimaPorPagina: ultimaMedicaoPorPagina(lab.medicoes),
          crux: null,
          orcamentoDeBundle: lerOrcamento(textos.orcamento),
        },
        dadosAte: new Date(Date.parse(maisRecente.data)).toISOString(),
        aviso:
          "Laboratório, não dado de campo (CrUX indisponível). Retrato do build: uma medição nova só aparece depois de novo deploy.",
      };
    },
  };
}
