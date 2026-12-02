import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { slugPessoa } from "./dadosEstruturados";
import { EQUIPE } from "./jp";

/**
 * As peças do Instagram puxam nome e registro de `{{equipe.N.*}}`, mas a FOTO
 * é um caminho fixo. Quando a lista da equipe muda de ordem, a peça passa a
 * mostrar o rosto de uma pessoa com o nome e o CRO de outra — aconteceu no
 * reel R11 em 02/12/2026 depois que uma pessoa saiu. Este teste amarra as duas.
 */
const BASE = join(process.cwd(), "social/instagram/source");
const arquivos = ["manifests", "roteiros"].flatMap((d) =>
  readdirSync(join(BASE, d))
    .filter((f) => f.endsWith(".json"))
    .map((f) => join(BASE, d, f)),
);

type Peca = { foto?: string; nome?: string };
function pecas(no: unknown, saida: Peca[] = []): Peca[] {
  if (Array.isArray(no)) for (const x of no) pecas(x, saida);
  else if (no !== null && typeof no === "object") {
    const o = no as Record<string, unknown>;
    if (typeof o["foto"] === "string") saida.push(o as Peca);
    for (const v of Object.values(o)) pecas(v, saida);
  }
  return saida;
}

describe("peças do Instagram", () => {
  const todas = arquivos.flatMap((a) =>
    pecas(JSON.parse(readFileSync(a, "utf8"))).map((p) => ({ a, p })),
  );

  it("toda foto referenciada existe", () => {
    for (const { a, p } of todas) {
      expect(existsSync(join(process.cwd(), p.foto ?? "")), `${a}: ${p.foto ?? ""}`).toBe(true);
    }
  });

  it("foto e {{equipe.N.nome}} são da mesma pessoa", () => {
    for (const { a, p } of todas) {
      const n = /\{\{equipe\.(\d+)\.nome\}\}/u.exec(p.nome ?? "")?.[1];
      if (n === undefined) continue;
      const pessoa = EQUIPE[Number(n)];
      expect(pessoa, `${a}: equipe.${n} não existe`).toBeDefined();
      expect(p.foto, `${a}: equipe.${n}`).toContain(`/${slugPessoa(pessoa?.nome ?? "")}.webp`);
    }
  });
});
