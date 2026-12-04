import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { lerSitemap, montarCorpo, selecionarUrls } from "./monitor/indexnow";

const publico = join(process.cwd(), "public");
const chaves = () => readdirSync(publico).filter((f) => /^[0-9a-f]{32}\.txt$/u.test(f));

describe("chave IndexNow", () => {
  it("existe uma só, e o conteúdo é o próprio nome", () => {
    expect(chaves()).toHaveLength(1);
    const nome = chaves()[0] ?? "";
    expect(readFileSync(join(publico, nome), "utf8").trim()).toBe(nome.replace(/\.txt$/u, ""));
  });

  it("o corpo montado aponta para a chave que existe em public/", () => {
    const arquivo = chaves()[0] ?? "";
    const chave = arquivo.replace(/\.txt$/u, "");
    const corpo = montarCorpo(chave, arquivo, ["https://www.jpclinicaodontologica.com.br/"]);
    expect(corpo.host).toBe("www.jpclinicaodontologica.com.br");
    expect(corpo.key).toBe(chave);
    expect(corpo.keyLocation).toBe(`https://www.jpclinicaodontologica.com.br/${arquivo}`);
  });
});

describe("contrato do sitemap com o IndexNow", () => {
  const entradas = lerSitemap(readFileSync(join(publico, "sitemap.xml"), "utf8"));

  it("toda <loc> é do host oficial e nenhuma é área interna", () => {
    expect(entradas.length).toBeGreaterThan(0);
    for (const e of entradas) {
      expect(e.loc.startsWith("https://www.jpclinicaodontologica.com.br/")).toBe(true);
      expect(e.loc).not.toMatch(/\/(rh|api|crc)(\/|$)/u);
    }
  });

  it("com --tudo nada do sitemap atual é descartado", () => {
    const s = selecionarUrls(entradas, {
      tudo: true,
      robotsTexto: readFileSync(join(publico, "robots.txt"), "utf8"),
    });
    expect(s.descartadas).toEqual([]);
    expect(s.enviar).toHaveLength(entradas.length);
  });
});
