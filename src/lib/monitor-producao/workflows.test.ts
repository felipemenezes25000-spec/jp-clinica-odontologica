import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { ROTULO_ISSUE, TITULO_ISSUE } from "./verificacoes";

const ler = (nome: string) =>
  readFileSync(join(process.cwd(), ".github/workflows", nome), "utf8").replaceAll("\r\n", "\n");

/** `permissions:` na coluna 0 = bloco no topo do workflow. */
const temPermissoesNoTopo = (yml: string) => /^permissions:\n {2}contents: read$/mu.test(yml);

describe("workflows do GitHub Actions", () => {
  // Todos os workflows da pasta: um novo não entra sem permissões mínimas.
  const TODOS = readdirSync(join(process.cwd(), ".github/workflows")).filter((n) =>
    /.ya?ml$/u.test(n),
  );

  it("a pasta tem os workflows conhecidos (a lista não está vazia)", () => {
    expect(TODOS).toEqual(expect.arrayContaining(["quality.yml", "monitor-producao.yml"]));
  });

  it.each(TODOS)("%s declara permissions mínimas no topo", (nome) => {
    expect(temPermissoesNoTopo(ler(nome))).toBe(true);
  });

  it("o monitor só ganha issues: write no job, e nada além disso", () => {
    const yml = ler("monitor-producao.yml");
    // sem os comentários, que citam "issues: write" para explicar o porquê
    const codigo = yml.replace(/^\s*#.*$/gmu, "");
    const topo = codigo.split(/^jobs:/mu)[0] ?? "";
    expect(topo).not.toMatch(/issues:\s*write/u);
    expect(codigo).toMatch(/^ {4}permissions:\n {6}contents: read\n {6}issues: write$/mu);
    expect(codigo).not.toMatch(/(contents|pull-requests|actions|packages):\s*write/u);
  });

  it("o monitor chama o verificador e delega a decisão do alerta ao script testado", () => {
    const yml = ler("monitor-producao.yml");
    expect(yml).toContain("scripts/verificar-producao.mjs");
    expect(yml).toContain("scripts/alerta-issue.mjs");
    // a decisão (criar/editar/fechar) mora em alerta.ts; o YAML só executa o gh
    expect(yml).toContain("gh issue create");
    expect(yml).toContain("gh issue close");
    expect(yml).toContain("gh issue edit");
    expect(yml).not.toMatch(/gh issue list[^\n]*--jq/u);
  });

  it("o monitor roda uma execução por vez, sem cancelar a que está em andamento", () => {
    const codigo = ler("monitor-producao.yml").replace(/^\s*#.*$/gmu, "");
    // bloco no topo (coluna 0), antes de jobs:
    const topo = codigo.split(/^jobs:/mu)[0] ?? "";
    expect(topo).toMatch(
      /^concurrency:\n {2}group: monitor-producao\n {2}cancel-in-progress: false$/mu,
    );
  });

  it("o título e o rótulo do workflow são os do código que decide o alerta", () => {
    const yml = ler("monitor-producao.yml");
    expect(yml).toContain(`TITULO_ISSUE: "${TITULO_ISSUE}"`);
    expect(yml).toContain(`ROTULO_ISSUE: ${ROTULO_ISSUE}`);
  });

  it("quality.yml e supply-chain.yml usam a mesma versão de upload-artifact", () => {
    const versao = (yml: string) => /actions\/upload-artifact@(v\d+)/u.exec(yml)?.[1];
    expect(versao(ler("quality.yml"))).toBe(versao(ler("supply-chain.yml")));
  });
});
