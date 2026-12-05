/**
 * Matriz de intenção JP × concorrentes, gerada SÓ dos snapshots já gravados
 * (leitor; não coleta nada). Sem imports com "@/": o script carrega pelo Node.
 *
 * Regras que o módulo impõe:
 * - "observado" = o termo da intenção apareceu em título, descrição, headings,
 *   links ou caminho do sitemap de uma página PÚBLICA lida, com URL e data.
 * - "nao_observado" = a página foi lida e o termo NÃO apareceu. Não prova que
 *   o concorrente não oferece o serviço (a página pode não detalhar).
 * - "sem_leitura" = lacuna, sem URL ou retrato do esquema 1 (sem campos de
 *   serviço). Nunca vira "nao_observado".
 * - INFERÊNCIA é lista separada, escrita por pessoa, e NUNCA entra na célula
 *   de observado. A matriz não compara qualidade clínica nem afirma
 *   superioridade; só diz o que se vê em páginas públicas.
 */
import { INTENCOES, type Intencao, type Retrato } from "./retrato.ts";
import type { SnapshotConcorrentes } from "./snapshots.ts";

export type EstadoIntencao = "observado" | "nao_observado" | "sem_leitura";

export const ROTULOS_INTENCAO: Record<Intencao, string> = {
  familiar: "Clínico geral / família",
  odontopediatria: "Odontopediatria",
  implantes: "Implantes",
  protese: "Prótese",
  ortodontia: "Ortodontia",
  urgencia: "Urgência",
  estetica: "Estética",
};

/** Páginas da JP no site e a intenção que cada uma atende (conferido contra TRATAMENTOS no teste). */
export type PaginaJp = { slug: string; rota: string; intencao: Intencao };

export const PAGINAS_JP: readonly PaginaJp[] = [
  { slug: "limpeza-profilaxia", rota: "/limpeza-dental", intencao: "familiar" },
  { slug: "restauracoes", rota: "/restauracao-dentaria", intencao: "familiar" },
  { slug: "odontopediatria", rota: "/odontopediatria", intencao: "odontopediatria" },
  { slug: "implantes-dentarios", rota: "/implante-dentario", intencao: "implantes" },
  { slug: "proteses-dentarias", rota: "/protese-dentaria", intencao: "protese" },
  { slug: "ortodontia", rota: "/ortodontia", intencao: "ortodontia" },
  { slug: "clareamento-dental", rota: "/clareamento-dental", intencao: "estetica" },
  { slug: "harmonizacao-orofacial", rota: "/harmonizacao-facial", intencao: "estetica" },
  // Página própria, fora de TRATAMENTOS.
  { slug: "urgencia-odontologica", rota: "/urgencia-odontologica", intencao: "urgencia" },
];

export type Celula = {
  estado: EstadoIntencao;
  /** URL lida (para observado/nao_observado). */
  url: string | null;
  /** AAAA-MM-DD do snapshot em que foi lido. */
  data: string | null;
  /** Onde o termo apareceu: páginas lidas ou caminhos do sitemap. */
  onde: ("pagina" | "sitemap")[];
};

export type LinhaConcorrente = {
  nome: string;
  celulas: Record<Intencao, Celula>;
};

export type EntradaMatriz = {
  snapshots: readonly SnapshotConcorrentes[];
  /** Nomes do catálogo, na ordem de exibição (inclui os sem URL). */
  concorrentes: readonly { nome: string; unidade?: string | null }[];
  paginasJp?: readonly PaginaJp[];
  /** Inferências humanas, rotuladas; nunca misturadas ao observado. */
  inferencias?: readonly { concorrente: string; intencao: Intencao; texto: string }[];
};

export type Matriz = {
  jp: Record<Intencao, string[]>;
  concorrentes: LinhaConcorrente[];
  inferencias: { concorrente: string; intencao: Intencao; texto: string }[];
};

const vazia = (): Celula => ({ estado: "sem_leitura", url: null, data: null, onde: [] });

/** Último retrato por nome, com a data do snapshot de onde veio (lacuna não apaga o ok anterior). */
function ultimoPorNome(
  snapshots: readonly SnapshotConcorrentes[],
): Record<string, { retrato: Retrato; data: string }> {
  const saida: Record<string, { retrato: Retrato; data: string }> = {};
  for (const s of snapshots) {
    for (const [nome, retrato] of Object.entries(s.retratos)) {
      const antigo = saida[nome];
      // Lacuna mais nova NÃO substitui um ok mais antigo: o ok ainda é o que se viu.
      if (retrato.estado === "lacuna" && antigo?.retrato.estado === "ok") continue;
      saida[nome] = { retrato, data: s.data.slice(0, 10) };
    }
  }
  return saida;
}

export function montarMatriz(e: EntradaMatriz): Matriz {
  const ultimos = ultimoPorNome(e.snapshots);
  const jp = Object.fromEntries(INTENCOES.map((i) => [i, [] as string[]])) as Record<
    Intencao,
    string[]
  >;
  for (const p of e.paginasJp ?? PAGINAS_JP) jp[p.intencao].push(p.rota);

  const concorrentes: LinhaConcorrente[] = e.concorrentes.map((c) => {
    const celulas = Object.fromEntries(INTENCOES.map((i) => [i, vazia()])) as Record<
      Intencao,
      Celula
    >;
    const u = ultimos[c.nome];
    // Só esquema 2 traz serviços; esquema 1 e lacuna ficam "sem_leitura".
    if (u?.retrato.estado === "ok" && u.retrato.servicos !== undefined) {
      const r = u.retrato;
      for (const i of INTENCOES) {
        const naPagina = r.servicos?.includes(i) === true;
        const noSitemap = r.servicosNoSitemap?.includes(i) === true;
        celulas[i] = {
          estado: naPagina || noSitemap ? "observado" : "nao_observado",
          url: r.url,
          data: u.data,
          onde: [
            ...(naPagina ? (["pagina"] as const) : []),
            ...(noSitemap ? (["sitemap"] as const) : []),
          ],
        };
      }
    }
    return { nome: c.nome, celulas };
  });

  return { jp, concorrentes, inferencias: [...(e.inferencias ?? [])] };
}

const SIMBOLO: Record<EstadoIntencao, string> = {
  observado: "observado",
  nao_observado: "não observado",
  sem_leitura: "sem leitura",
};

/** Relatório em Markdown: observado e inferência em seções separadas. */
export function relatorioComparativo(m: Matriz, geradoEm: string): string {
  const L: string[] = [
    `# Comparativo de intenção: JP × concorrentes (${geradoEm})`,
    "",
    "Gerado de snapshots já gravados em `docs/monitoramento/concorrentes/`; nenhuma coleta nova. Mostra o que aparece em páginas públicas, sem juízo clínico e sem afirmar superioridade de ninguém.",
    "",
    "## Observado em páginas públicas",
    "",
    `| Intenção | JP (páginas do site) | ${m.concorrentes.map((c) => c.nome).join(" | ")} |`,
    `| --- | --- | ${m.concorrentes.map(() => "---").join(" | ")} |`,
  ];
  for (const i of INTENCOES) {
    const jp = m.jp[i].length === 0 ? "sem página própria" : `página: ${m.jp[i].join(", ")}`;
    const cols = m.concorrentes.map((c) => {
      const cel = c.celulas[i];
      return cel.estado === "sem_leitura"
        ? SIMBOLO.sem_leitura
        : `${SIMBOLO[cel.estado]} (${cel.data ?? "?"})`;
    });
    L.push(`| ${ROTULOS_INTENCAO[i]} | ${jp} | ${cols.join(" | ")} |`);
  }
  L.push("", "### Evidências (URL e data)", "");
  let alguma = false;
  for (const c of m.concorrentes) {
    for (const i of INTENCOES) {
      const cel = c.celulas[i];
      if (cel.estado !== "observado") continue;
      alguma = true;
      L.push(
        `- ${c.nome}, ${ROTULOS_INTENCAO[i]}: ${cel.url ?? "?"} em ${cel.data ?? "?"} (${cel.onde.join(" e ")})`,
      );
    }
  }
  if (!alguma) L.push("- Nenhuma intenção observada em concorrente até o momento.");

  L.push("", "## Inferência (NÃO observado)", "");
  if (m.inferencias.length === 0) {
    L.push(
      "- Nenhuma inferência registrada. Inferência só entra escrita por uma pessoa, rotulada, e nunca conta como observado.",
    );
  } else {
    for (const x of m.inferencias) {
      L.push(`- INFERIDO, ${x.concorrente}, ${ROTULOS_INTENCAO[x.intencao]}: ${x.texto}`);
    }
  }

  L.push(
    "",
    "## Como ler",
    "",
    '- "Observado": o termo apareceu em título, descrição, headings, links ou caminho do sitemap da página lida. "Não observado": a página foi lida e o termo não apareceu; isso NÃO prova que o serviço não existe.',
    '- "Sem leitura": concorrente sem URL, lacuna (403, timeout, robots) ou retrato antigo sem esses campos. Não conclui nada.',
    "- Rank local depende de ponto geográfico, consulta, dispositivo e horário; esta matriz não mede posição em buscas.",
    "- Painéis de Search Console, SERP/Maps licenciado e AEO são separados e ficam em arquivos próprios (AEO: `docs/monitoramento/aeo/`); não se misturam aqui.",
    "- A coluna da JP lista páginas que o próprio site publica, não qualidade nem resultado.",
    "",
  );
  return L.join("\n");
}
