/**
 * Visibilidade das respostas do mapa AEO (docs/auditoria/aeo-perguntas.json).
 *
 * "RESPONDIDA" só vale se a resposta está VISÍVEL na URL apontada: no conteúdo
 * publicado que a rota renderiza (jp.ts, artigos aprovados, urgencia.ts), e
 * não numa lista de perguntas relacionadas, que o site não renderiza. Cada
 * linha RESPONDIDA traz `evidencia: { tipo, trecho }`; aqui o trecho é
 * procurado na fonte que a rota lê. Falha aponta a pergunta e a URL.
 *
 * Também confere o aprovador (só onde há linha em aprovacoes.ts) e o checklist
 * único da clínica (docs/conteudo/CHECKLIST-CLINICA.md).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { APROVACOES, APROVACOES_DE_BLOCOS } from "../conteudo/aprovacoes";
import { ARTIGOS } from "../conteudo/artigos";
import { TRATAMENTOS_EM_REVISAO } from "../conteudo/tratamentos-em-revisao";
import { URGENCIA_TEXTO } from "../conteudo/urgencia";
import {
  A_CONFIRMAR,
  AVALIACOES,
  CLINICA,
  COMO_CHEGAR,
  CONVENIOS_SITE,
  DESAMBIGUACAO,
  EQUIPE,
  FAQ_SITE,
  HISTORIA,
  RESPONSAVEL_TECNICA,
  TRATAMENTOS,
} from "../jp";
import type { Cobertura } from "./cobertura";

type Evidencia = {
  tipo:
    | "faq-tratamento"
    | "faq-site"
    | "artigo"
    | "urgencia"
    | "pagina-de-tratamento"
    | "dados-do-site";
  trecho: string;
};
type Linha = {
  pergunta: string;
  cobertura: Cobertura;
  paginaAlvo: string | null;
  evidencia: Evidencia | null;
  aprovador: string | null;
};

const raiz = process.cwd();
const mapa = JSON.parse(
  readFileSync(join(raiz, "docs/auditoria/aeo-perguntas.json"), "utf8"),
) as Linha[];
const checklist = readFileSync(join(raiz, "docs/conteudo/CHECKLIST-CLINICA.md"), "utf8");

const SITE = "https://www.jpclinicaodontologica.com.br";
const caminho = (u: string) => u.replace(SITE, "") || "/";
const onde = (p: Linha) => `${p.pergunta} (${p.paginaAlvo ?? "sem URL"})`;

/** Dados que a home, /sobre e /como-chegar leem de jp.ts. */
const DADOS_DO_SITE = JSON.stringify([
  CLINICA,
  HISTORIA,
  DESAMBIGUACAO,
  EQUIPE,
  RESPONSAVEL_TECNICA,
  CONVENIOS_SITE,
  AVALIACOES,
  COMO_CHEGAR,
]);
const TEXTO_DA_URGENCIA = JSON.stringify(URGENCIA_TEXTO);

const PAGINAS_DE_DADOS = new Set(["/", "/sobre", "/como-chegar"]);

/** O artigo que a evidência aponta: pela pergunta (título) ou por título de seção. */
function artigoDaEvidencia(trecho: string) {
  return ARTIGOS.find((a) => a.pergunta === trecho || a.secoes.some((s) => s.titulo === trecho));
}

function visivel(p: Linha): string | null {
  const e = p.evidencia;
  if (!e) return "sem evidência";
  if (p.paginaAlvo === null) return "sem URL";
  const url = caminho(p.paginaAlvo);
  switch (e.tipo) {
    case "faq-tratamento": {
      const slug = url.replace("/tratamentos/", "");
      const t = TRATAMENTOS.find((x) => x.slug === slug);
      if (!url.startsWith("/tratamentos/") || !t) return "a URL não é página de tratamento";
      return t.faq.some((f) => f.q === e.trecho) ? null : `FAQ ausente em ${slug}`;
    }
    case "faq-site":
      if (url !== "/") return "FAQ do site só aparece na home";
      return FAQ_SITE.some((f) => f.q === e.trecho) ? null : "FAQ ausente em FAQ_SITE";
    case "artigo": {
      const a = artigoDaEvidencia(e.trecho);
      if (!a)
        return "nem pergunta nem seção de artigo publicado (perguntas relacionadas não contam)";
      return url === `/conteudo/${a.slug}` ? null : `o artigo está em /conteudo/${a.slug}`;
    }
    case "urgencia":
      if (url !== "/urgencia-odontologica") return "texto de urgência só em /urgencia-odontologica";
      return TEXTO_DA_URGENCIA.includes(e.trecho) ? null : "trecho ausente do texto de urgência";
    case "pagina-de-tratamento": {
      const slug = url.replace("/tratamentos/", "");
      const t = TRATAMENTOS.find((x) => x.slug === slug);
      if (!t || t.titulo !== e.trecho) return "página de tratamento não confere";
      return HISTORIA.regiaoAtual === "Freguesia do Ó" ? null : "região da clínica mudou";
    }
    case "dados-do-site":
      if (!PAGINAS_DE_DADOS.has(url))
        return "dados de jp.ts só são lidos em /, /sobre e /como-chegar";
      return DADOS_DO_SITE.includes(e.trecho) ? null : "trecho ausente dos dados publicados";
  }
}

describe("visibilidade da resposta nas perguntas RESPONDIDA", () => {
  const respondidas = mapa.filter((p) => p.cobertura === "RESPONDIDA");

  it("há perguntas RESPONDIDA a conferir", () => {
    expect(respondidas.length).toBeGreaterThan(40);
  });

  it("toda RESPONDIDA tem a resposta visível na URL apontada", () => {
    const falhas = respondidas
      .map((p) => ({ p, motivo: visivel(p) }))
      .filter((x) => x.motivo !== null)
      .map((x) => `${onde(x.p)}: ${x.motivo ?? ""}`);
    expect(falhas, `RESPONDIDA sem resposta visível:\n${falhas.join("\n")}`).toEqual([]);
  });

  it("só RESPONDIDA e PARCIAL carregam evidência, e nenhuma outra finge ter", () => {
    for (const p of mapa) {
      if (p.cobertura === "LACUNA" || p.cobertura === "BLOQUEADA PELA CLÍNICA")
        expect(p.evidencia, onde(p)).toBeNull();
    }
  });

  it("pergunta relacionada de artigo não é evidência (o site não a renderiza)", () => {
    // Se o título de uma relacionada igualar uma evidência, a conferência acima
    // teria de falhar por outro motivo: aqui garantimos que a conferência olha
    // pergunta e seções, e não perguntasRelacionadas.
    for (const p of respondidas.filter((x) => x.evidencia?.tipo === "artigo")) {
      const a = artigoDaEvidencia(p.evidencia?.trecho ?? "");
      expect(a, onde(p)).toBeDefined();
    }
    for (const p of respondidas.filter((x) => x.evidencia?.tipo === "artigo")) {
      const a = artigoDaEvidencia(p.evidencia?.trecho ?? "");
      const soRelacionada = (a?.perguntasRelacionadas ?? []).filter(
        (q) => q !== a?.pergunta && !a?.secoes.some((s) => s.titulo === q),
      );
      expect(soRelacionada, onde(p)).not.toContain(p.evidencia?.trecho);
    }
  });
});

describe("aprovador do mapa", () => {
  const fmt = (a: { revisor: string; registro: string; aprovadoEm: string }) =>
    `${a.revisor} (${a.registro}), ${a.aprovadoEm}`;

  /** Aprovador derivado só do que existe em aprovacoes.ts; nunca inventado. */
  function esperado(p: Linha): string | null {
    const e = p.evidencia;
    if (p.cobertura !== "RESPONDIDA" || !e) return null;
    if (e.tipo === "artigo") {
      const slug = artigoDaEvidencia(e.trecho)?.slug;
      const linha = APROVACOES.filter((x) => x.slug === slug).at(-1);
      return linha ? fmt(linha) : null;
    }
    if (e.tipo === "urgencia") {
      const b = APROVACOES_DE_BLOCOS.find((x) => x.bloco === "urgencia");
      return b ? fmt(b) : null;
    }
    if (e.tipo === "faq-tratamento") {
      const slug = caminho(p.paginaAlvo ?? "").replace("/tratamentos/", "");
      const doSite = TRATAMENTOS.find((t) => t.slug === slug)?.faq.find((f) => f.q === e.trecho);
      const doRascunho = TRATAMENTOS_EM_REVISAO.find((t) => t.slug === slug)?.perguntas.find(
        (q) => q.q === e.trecho,
      );
      // Aprovada = publicada igual ao rascunho que a RT aprovou (pergunta e resposta).
      if (!doSite || !doRascunho || doSite.a !== doRascunho.a) return null;
      const b = APROVACOES_DE_BLOCOS.find((x) => x.bloco === `tratamento:${slug}`);
      return b ? fmt(b) : null;
    }
    return null;
  }

  it("aprovador só é preenchido onde há linha em APROVACOES ou APROVACOES_DE_BLOCOS", () => {
    for (const p of mapa) expect(p.aprovador, onde(p)).toBe(esperado(p));
  });

  it("há aprovador em parte das RESPONDIDA e ele é sempre a RT do registro", () => {
    const com = mapa.filter((p) => p.aprovador !== null);
    expect(com.length).toBeGreaterThan(10);
    for (const p of com) expect(p.aprovador, onde(p)).toContain(RESPONSAVEL_TECNICA.nome);
  });

  it("nada é atribuído à RT sem registro: linhas só de jp.ts ficam sem aprovador", () => {
    for (const p of mapa.filter((x) => x.evidencia?.tipo === "dados-do-site"))
      expect(p.aprovador, onde(p)).toBeNull();
  });
});

describe("checklist único da clínica (docs/conteudo/CHECKLIST-CLINICA.md)", () => {
  it("cada pergunta BLOQUEADA PELA CLÍNICA do mapa aparece no checklist", () => {
    const bloqueadas = mapa.filter((p) => p.cobertura === "BLOQUEADA PELA CLÍNICA");
    expect(bloqueadas.length).toBeGreaterThan(0);
    const ausentes = bloqueadas.map((p) => p.pergunta).filter((q) => !checklist.includes(q));
    expect(ausentes, `fora do checklist: ${ausentes.join(" | ")}`).toEqual([]);
  });

  it("cada {{PREENCHER}} de tratamentos-em-revisao.ts aparece no checklist", () => {
    const campos = new Set(
      [...JSON.stringify(TRATAMENTOS_EM_REVISAO).matchAll(/\{\{PREENCHER:[^}]*\}\}/gu)].map(
        (m) => m[0],
      ),
    );
    expect(campos.size).toBeGreaterThanOrEqual(2);
    for (const c of campos) expect(checklist, c).toContain(c);
  });

  it("cada item de A_CONFIRMAR de jp.ts aparece no checklist", () => {
    for (const a of A_CONFIRMAR) expect(checklist, a.item).toContain(a.item);
  });

  it("a lista de convênios do site (8) e a do CRC (6) estão no checklist", () => {
    for (const c of CONVENIOS_SITE) expect(checklist, c.nome).toContain(c.nome);
    expect(checklist).toContain("site 8");
    expect(checklist).toContain("CRC 6");
  });
});
