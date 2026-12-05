import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * TEXTO FORA DO AR NÃO ENTRA NO CÓDIGO PÚBLICO (AEO-03).
 *
 * em-revisao.ts e tratamentos-em-revisao.ts guardam o que a responsável técnica
 * ainda não aprovou. Se uma rota ou componente os importasse, o texto iria para
 * o JavaScript de todo visitante. artigos.test.ts já varre todo o src atrás de
 * em-revisao.ts; esta guarda cobre também tratamentos-em-revisao.ts e olha,
 * especificamente, src/routes e src/components do site público.
 */
const RAIZ = join(import.meta.dirname, "..", "..", "..");

function fontes(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const caminho = join(dir, d.name);
    if (d.isDirectory()) return fontes(caminho);
    return /\.tsx?$/u.test(d.name) && !/\.test\.tsx?$/u.test(d.name) ? [caminho] : [];
  });
}
const rel = (f: string) => relative(RAIZ, f).replace(/\\/gu, "/");

const PUBLICOS = [...fontes(join(RAIZ, "src/routes")), ...fontes(join(RAIZ, "src/components"))];

describe("guarda: texto em revisão não chega ao código público", () => {
  it("há arquivos para varrer (a varredura não passa em silêncio)", () => {
    expect(PUBLICOS.length).toBeGreaterThan(50);
  });

  it("nenhuma rota ou componente importa em-revisao.ts nem tratamentos-em-revisao.ts", () => {
    const importam = PUBLICOS.filter((f) =>
      /(?:from|import)\s*\(?\s*["'][^"']*(?:tratamentos-)?em-revisao(?:\.ts)?["']/u.test(
        readFileSync(f, "utf8"),
      ),
    ).map(rel);
    expect(importam).toEqual([]);
  });

  it("nenhum marcador {{variavel}} cru no site público (fora do painel interno /crc e /rh)", () => {
    const interno = /(?:^|\/)(?:crc|rh)(?:[/.]|$)/u;
    const crus = PUBLICOS.filter(
      (f) => !interno.test(rel(f).replace(/^src\/(?:routes|components)\//u, "")),
    )
      .filter((f) => /\{\{\s*[A-Za-zÀ-ú_][\wÀ-ú.]*\s*\}\}/u.test(readFileSync(f, "utf8")))
      .map(rel);
    expect(crus).toEqual([]);
  });
});
