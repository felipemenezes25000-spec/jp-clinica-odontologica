/**
 * `scripts/varrer-segredos.mjs`: acha o que deve achar, não imprime o trecho e
 * respeita a lista de exceções (com teto).
 *
 * Os "segredos" aqui são MONTADOS em tempo de execução por concatenação: o
 * arquivo de teste, rastreado pelo git, não contém nenhum literal que a própria
 * varredura reprovaria.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it } from "vitest";

const SCRIPT = fileURLToPath(new URL("../../scripts/varrer-segredos.mjs", import.meta.url));
const letras = (n: number, c = "a") => c.repeat(n);

const FIXTURES: Record<string, string> = {
  ghp_: "gh" + "p_" + letras(36, "A"),
  github_pat_: "github" + "_pat_" + letras(40, "B"),
  "sk-": "s" + "k-" + letras(32, "c"),
  AKIA: "AK" + "IA" + letras(16, "D"),
  PEM: "-----BEGIN " + "RSA PRIVATE KEY-----",
  JWT: ["eyJ" + letras(20, "h"), "eyJ" + letras(20, "p"), letras(20, "s")].join("."),
};

let pasta = "";
function montar(arquivos: Record<string, string>): string {
  pasta = mkdtempSync(join(tmpdir(), "varrer-segredos-"));
  for (const [nome, conteudo] of Object.entries(arquivos)) {
    const destino = join(pasta, nome);
    mkdirSync(join(destino, ".."), { recursive: true });
    writeFileSync(destino, conteudo);
  }
  return pasta;
}
function rodar(dir: string) {
  const r = spawnSync(process.execPath, [SCRIPT, "--dir", dir], { encoding: "utf-8" });
  return { codigo: r.status, saida: `${r.stdout}\n${r.stderr}` };
}

describe("scripts/varrer-segredos.mjs", () => {
  afterEach(() => {
    if (pasta) rmSync(pasta, { recursive: true, force: true });
    pasta = "";
  });

  it.each(Object.entries(FIXTURES))("reprova %s e NÃO imprime o trecho", (nome, valor) => {
    const dir = montar({ "config/exemplo.txt": `dado = ${valor}\n` });
    const { codigo, saida } = rodar(dir);
    expect(codigo).toBe(1);
    expect(saida).toContain("config/exemplo.txt");
    // O valor (e qualquer pedaço longo dele) nunca aparece na saída.
    expect(saida).not.toContain(valor);
    expect(saida).not.toContain(valor.slice(0, 14));
    expect(nome.length).toBeGreaterThan(0);
  });

  it("aprova uma árvore limpa e ignora binário", () => {
    const dir = montar({ "a.txt": "olá, mundo\n", "b.bin": `\0${FIXTURES["ghp_"] ?? ""}` });
    const { codigo, saida } = rodar(dir);
    expect(codigo).toBe(0);
    expect(saida).toContain("Nenhum segredo");
  });

  it("não confunde slug comum com chave sk-", () => {
    const dir = montar({ "a.md": "o task-force-de-implantacao-da-clinica-toda\n" });
    expect(rodar(dir).codigo).toBe(0);
  });

  it("a exceção do AKIA de terceiro vale até o teto e reprova acima dele", () => {
    const k = FIXTURES["AKIA"] ?? "";
    const ate = montar({ "docs/crc/dental-office-api/customers.yml": `${k}\n${k}\n${k}\n` });
    expect(rodar(ate).codigo).toBe(0);
    rmSync(ate, { recursive: true, force: true });
    const acima = montar({
      "docs/crc/dental-office-api/customers.yml": `${k}\n${k}\n${k}\n${k}\n`,
    });
    expect(rodar(acima).codigo).toBe(1);
  });

  it("a exceção é por arquivo: o mesmo AKIA em outro lugar reprova", () => {
    const dir = montar({ "docs/outro.yml": `${FIXTURES["AKIA"] ?? ""}\n` });
    expect(rodar(dir).codigo).toBe(1);
  });

  it("o script não imprime trecho em lugar nenhum (varredura estática)", () => {
    const fonte = readFileSync(SCRIPT, "utf-8");
    expect(fonte).not.toMatch(/console\.(log|error)\([^)]*\.match\(/u);
  });
});
