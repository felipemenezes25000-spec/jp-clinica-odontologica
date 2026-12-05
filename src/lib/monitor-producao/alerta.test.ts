import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { SITE_URL } from "../jp";
import { decidirAlerta, listaDeResultados, montarCorpoFinal, tudoNormal } from "./alerta";
import { verificarProducao } from "./executar";
import { ROTULO_ISSUE, TITULO_ISSUE, montarCorpoDaIssue } from "./verificacoes";

const EXECUCAO = "https://github.com/x/y/actions/runs/1";
const base = { titulo: TITULO_ISSUE, rotulo: ROTULO_ISSUE, execucao: EXECUCAO, data: "2026-12-04" };
const OK = "success success success";
const FALHA = "failure success success";
const aberta = (number: number, title = TITULO_ISSUE) => ({ number, title });

describe("decidirAlerta: os sete cenários do monitor", () => {
  it("1. falha sem issue aberta → criar", () => {
    expect(decidirAlerta({ ...base, resultados: FALHA, issuesAbertas: [] })).toEqual([
      { tipo: "criar", titulo: TITULO_ISSUE, rotulo: ROTULO_ISSUE },
    ]);
  });

  it("2. falha com issue aberta → editar e comentar, sem duplicar", () => {
    const acoes = decidirAlerta({ ...base, resultados: FALHA, issuesAbertas: [aberta(7)] });
    expect(acoes).toEqual([
      { tipo: "editar", numero: 7, comentario: `Ainda com falha em 2026-12-04. ${EXECUCAO}` },
    ]);
    expect(acoes.some((a) => a.tipo === "criar")).toBe(false);
  });

  it("3. falha com duas issues → edita a mais antiga, fecha a duplicada e não cria terceira", () => {
    const acoes = decidirAlerta({
      ...base,
      resultados: FALHA,
      // fora de ordem de propósito: a decisão não depende da ordem da lista
      issuesAbertas: [aberta(12), aberta(7)],
    });
    expect(acoes.map((a) => a.tipo)).toEqual(["editar", "fechar"]);
    expect(acoes[0]).toMatchObject({ tipo: "editar", numero: 7 });
    expect(acoes[1]).toMatchObject({ tipo: "fechar", numero: 12 });
    expect(acoes.some((a) => a.tipo === "criar")).toBe(false);
  });

  it("4. sucesso com issue aberta → fechar", () => {
    expect(decidirAlerta({ ...base, resultados: OK, issuesAbertas: [aberta(7)] })).toEqual([
      { tipo: "fechar", numero: 7, comentario: `Voltou ao normal em 2026-12-04. ${EXECUCAO}` },
    ]);
  });

  it("5. sucesso sem issue aberta → nada", () => {
    expect(decidirAlerta({ ...base, resultados: OK, issuesAbertas: [] })).toEqual([]);
  });

  it("6. passo skipped ou cancelled nunca fecha, e abre se não houver issue", () => {
    for (const r of ["success skipped success", "cancelled success success", ""]) {
      expect(tudoNormal(r), r).toBe(false);
      expect(
        decidirAlerta({ ...base, resultados: r, issuesAbertas: [aberta(7)] })[0]?.tipo,
        r,
      ).toBe("editar");
      expect(decidirAlerta({ ...base, resultados: r, issuesAbertas: [] })[0]?.tipo, r).toBe(
        "criar",
      );
    }
  });

  it("sucesso fecha todas as duplicadas e ignora issues de outro título", () => {
    const acoes = decidirAlerta({
      ...base,
      resultados: OK,
      issuesAbertas: [aberta(7), aberta(9), aberta(3, "Outra coisa")],
    });
    expect(acoes.map((a) => (a.tipo === "fechar" ? a.numero : -1))).toEqual([7, 9]);
  });

  it("issue de outro título não conta como alerta aberto", () => {
    expect(
      decidirAlerta({ ...base, resultados: FALHA, issuesAbertas: [aberta(3, "Outra coisa")] })[0]
        ?.tipo,
    ).toBe("criar");
  });

  it("aceita os resultados como lista ou como texto", () => {
    expect(listaDeResultados(" success   failure ")).toEqual(["success", "failure"]);
    expect(tudoNormal(["success", "success"])).toBe(true);
  });
});

describe("7. corpo da issue gerado de um site quebrado, sem dado pessoal", () => {
  it("o corpo real não tem telefone, e-mail nem CPF", async () => {
    // Site falso totalmente quebrado: tudo 500, e o corpo sai da função de produção.
    const r = await verificarProducao({
      base: SITE_URL,
      buscar: () => Promise.resolve(new Response("erro", { status: 500 })),
      esperar: () => Promise.resolve(),
      pausaMs: 0,
      tentativas: 1,
      sufixo: "abc",
    });
    expect(r.problemas.length).toBeGreaterThan(0);
    const corpoDoVerificador = montarCorpoDaIssue(r.problemas, {
      site: SITE_URL,
      execucao: EXECUCAO,
      verificadas: r.verificadas,
    });
    const corpo = montarCorpoFinal({
      corpoDoVerificador,
      site: SITE_URL,
      resultados: FALHA,
      execucao: EXECUCAO,
    });
    expect(corpo).toContain(
      "Passos (verificador / auditor de SEO / orçamento): failure success success",
    );
    expect(corpo).toContain(EXECUCAO);
    expect(corpo).not.toMatch(/\(?\b\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b/u); // telefone BR
    expect(corpo).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.-]+/u); // e-mail
    expect(corpo).not.toMatch(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/u); // CPF
  });

  it("sem corpo do verificador, cai numa frase com o site", () => {
    const c = montarCorpoFinal({
      corpoDoVerificador: "",
      site: "http://127.0.0.1:1",
      resultados: "skipped skipped skipped",
      execucao: EXECUCAO,
    });
    expect(c).toContain("O monitor falhou em http://127.0.0.1:1.");
  });
});

describe("scripts/alerta-issue.mjs (a mesma decisão, de ponta a ponta, sem GitHub)", () => {
  const pasta = mkdtempSync(join(tmpdir(), "alerta-"));
  const rodar = (resultados: string, issues: unknown[]) => {
    const arquivoIssues = join(pasta, "issues.json");
    const arquivoCorpo = join(pasta, "corpo-final.md");
    writeFileSync(arquivoIssues, JSON.stringify(issues));
    const saida = execFileSync(
      process.execPath,
      [
        join(process.cwd(), "scripts/alerta-issue.mjs"),
        "--resultados",
        resultados,
        "--issues",
        arquivoIssues,
        "--corpo-base",
        join(pasta, "nao-existe.md"),
        "--saida-corpo",
        arquivoCorpo,
        "--execucao",
        EXECUCAO,
        "--site",
        "http://127.0.0.1:1",
      ],
      { encoding: "utf8" },
    );
    return {
      acoes: JSON.parse(saida) as { tipo: string; numero?: number }[],
      corpo: readFileSync(arquivoCorpo, "utf8"),
    };
  };

  it("falha com duas issues: edita a 7, fecha a 12 e grava o corpo", () => {
    const r = rodar(FALHA, [aberta(12), aberta(7)]);
    expect(r.acoes.map((a) => `${a.tipo}:${String(a.numero)}`)).toEqual(["editar:7", "fechar:12"]);
    expect(r.corpo).toContain("O monitor falhou em http://127.0.0.1:1.");
  });

  it("sucesso sem issue: lista vazia", () => {
    expect(rodar(OK, []).acoes).toEqual([]);
  });
});
