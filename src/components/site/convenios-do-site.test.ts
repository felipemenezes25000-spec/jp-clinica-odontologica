import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { TAMANHO_DA_LOGO } from "./convenios-do-site";

const PASTA = join(process.cwd(), "src/assets/convenios");

/** Largura × altura do arquivo: viewBox do SVG ou cabeçalho do WebP. */
function tamanhoDoArquivo(arquivo: string): [number, number] {
  const caminho = join(PASTA, arquivo);
  if (arquivo.endsWith(".svg")) {
    const vb = /viewBox="([^"]+)"/u.exec(readFileSync(caminho, "utf8"))?.[1] ?? "";
    const [, , w = 0, h = 0] = vb
      .trim()
      .split(/[\s,]+/u)
      .map(Number);
    return [w, h];
  }
  const b = readFileSync(caminho);
  const tipo = b.toString("latin1", 12, 16);
  if (tipo === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (tipo === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  const bits = b.readUInt32LE(21);
  return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
}

describe("logos dos convênios", () => {
  const arquivos = readdirSync(PASTA).filter((f) => /\.(svg|webp)$/u.test(f));

  it("toda logo tem tamanho registrado, e o registro bate com o arquivo", () => {
    expect(Object.keys(TAMANHO_DA_LOGO).sort()).toEqual(
      arquivos.map((f) => f.replace(/\.[a-z]+$/u, "")).sort(),
    );
    for (const f of arquivos) {
      const slug = f.replace(/\.[a-z]+$/u, "");
      expect(TAMANHO_DA_LOGO[slug], f).toEqual(tamanhoDoArquivo(f));
    }
  });
});
