import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

describe("chave IndexNow", () => {
  it("existe uma só, e o conteúdo é o próprio nome", () => {
    const publico = join(process.cwd(), "public");
    const chaves = readdirSync(publico).filter((f) => /^[0-9a-f]{32}\.txt$/u.test(f));
    expect(chaves).toHaveLength(1);
    const nome = chaves[0] ?? "";
    expect(readFileSync(join(publico, nome), "utf8").trim()).toBe(nome.replace(/\.txt$/u, ""));
  });
});
