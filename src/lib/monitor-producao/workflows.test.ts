import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const ler = (nome: string) =>
  readFileSync(join(process.cwd(), ".github/workflows", nome), "utf8").replaceAll("\r\n", "\n");

/** `permissions:` na coluna 0 = bloco no topo do workflow. */
const temPermissoesNoTopo = (yml: string) => /^permissions:\n {2}contents: read$/mu.test(yml);

describe("workflows do GitHub Actions", () => {
  it.each(["quality.yml", "monitor-producao.yml", "supply-chain.yml"])(
    "%s declara permissions mínimas no topo",
    (nome) => {
      expect(temPermissoesNoTopo(ler(nome))).toBe(true);
    },
  );

  it("o monitor só ganha issues: write no job, e nada além disso", () => {
    const yml = ler("monitor-producao.yml");
    // sem os comentários, que citam "issues: write" para explicar o porquê
    const codigo = yml.replace(/^\s*#.*$/gmu, "");
    const topo = codigo.split(/^jobs:/mu)[0] ?? "";
    expect(topo).not.toMatch(/issues:\s*write/u);
    expect(codigo).toMatch(/^ {4}permissions:\n {6}contents: read\n {6}issues: write$/mu);
    expect(codigo).not.toMatch(/(contents|pull-requests|actions|packages):\s*write/u);
  });

  it("o monitor chama o verificador, deduplica a issue por título e fecha ao normalizar", () => {
    const yml = ler("monitor-producao.yml");
    expect(yml).toContain("scripts/verificar-producao.mjs");
    expect(yml).toContain("$ENV.TITULO_ISSUE");
    expect(yml).toContain("gh issue close");
    expect(yml).toContain("gh issue edit");
  });

  it("quality.yml e supply-chain.yml usam a mesma versão de upload-artifact", () => {
    const versao = (yml: string) => /actions\/upload-artifact@(v\d+)/u.exec(yml)?.[1];
    expect(versao(ler("quality.yml"))).toBe(versao(ler("supply-chain.yml")));
  });
});
