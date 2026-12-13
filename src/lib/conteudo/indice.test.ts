import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

import { ARTIGOS, resumoDoArtigo as resumoDeArtigos } from "./artigos";
import { dadosDoIndice } from "./dados-do-indice";
import { INDICE_DE_ARTIGOS, resumoDoIndice, type ResumoDeArtigo } from "./indice";
import { RASCUNHOS } from "./rascunhos";
import { NOME_DO_INDICE, resumoDoArtigo } from "./resumo";

const RAIZ = join(import.meta.dirname, "..", "..", "..");
const SRC = join(RAIZ, "src");

const ESPERADO: ResumoDeArtigo[] = ARTIGOS.map((a) => ({
  slug: a.slug,
  pergunta: a.pergunta,
  resumo: resumoDoArtigo(a),
  ...(a.tratamentoRelacionado === undefined
    ? {}
    : { tratamentoRelacionado: a.tratamentoRelacionado }),
}));

/** Arquivos .ts/.tsx de uma pasta (recursivo), sem testes. */
function fontes(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const caminho = join(dir, d.name);
    if (d.isDirectory()) return fontes(caminho);
    return /\.tsx?$/u.test(d.name) && !/\.test\.tsx?$/u.test(d.name) ? [caminho] : [];
  });
}
const rel = (f: string) => relative(RAIZ, f).replace(/\\/gu, "/");

describe("índice editorial leve (indice.ts)", () => {
  it("é igual a ARTIGOS mapeado, na mesma ordem; se divergir, mostra o conteúdo novo", () => {
    const igual = JSON.stringify(INDICE_DE_ARTIGOS) === JSON.stringify(ESPERADO);
    expect(
      igual,
      `indice.ts divergiu de ARTIGOS. Rode "node scripts/gerar-indice-editorial.mjs" e o prettier em indice.ts. Conteúdo novo:\n${JSON.stringify(ESPERADO, null, 2)}`,
    ).toBe(true);
  });

  it("o gerador (scripts/gerar-indice-editorial.mjs --conferir) concorda: a regra de publicação é uma só", () => {
    expect(() =>
      execFileSync(process.execPath, ["scripts/gerar-indice-editorial.mjs", "--conferir"], {
        cwd: RAIZ,
        stdio: "pipe",
      }),
    ).not.toThrow();
  });

  it("nenhum slug fora de ARTIGOS, sem repetição", () => {
    const slugs = INDICE_DE_ARTIGOS.map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs)
      expect(
        ARTIGOS.some((a) => a.slug === s),
        s,
      ).toBe(true);
  });

  it("o resumo do índice é o resumoDoArtigo do artigo completo", () => {
    for (const r of INDICE_DE_ARTIGOS) {
      const a = ARTIGOS.find((x) => x.slug === r.slug);
      expect(r.resumo, r.slug).toBe(resumoDeArtigos(a as (typeof ARTIGOS)[number]));
      expect(resumoDoIndice(r)).toBe(r.resumo);
      expect(r.resumo.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("indice.ts e resumo.ts não têm import de runtime (só import type)", () => {
    for (const nome of ["indice.ts", "resumo.ts"]) {
      const texto = readFileSync(join(import.meta.dirname, nome), "utf8");
      const imports = texto.match(/^\s*(?:import|export)\s[^;]*?from\s+["'][^"']+["']/gmu) ?? [];
      for (const i of imports) expect(i, `${nome}: ${i}`).toMatch(/^\s*import\s+type\s/u);
      expect(texto, nome).not.toMatch(/\bimport\s*\(/u);
    }
  });

  it("o JSON-LD do índice sai igual com o índice leve e com ARTIGOS", () => {
    expect(dadosDoIndice(INDICE_DE_ARTIGOS)).toEqual(dadosDoIndice(ARTIGOS));
    expect(dadosDoIndice().name).toBe(NOME_DO_INDICE);
  });
});

describe("o corpo dos artigos fica fora do JavaScript das páginas", () => {
  // Só artigos.ts, rascunhos.ts, o script, o llms (handler de servidor) e testes podem
  // importar o corpo. O cliente (rotas e componentes) só o toca por carregar-artigo.ts,
  // que baixa o pacote de UM texto (import.meta.glob de textos/), no loader e no
  // componente da rota do artigo.
  const IMPORT_ESTATICO = /(?:^|\n)\s*(?:import|export)\s[^;]*?from\s+["']([^"']+)["']/gu;
  const ALVO =
    /(?:^|\/)conteudo\/(artigos|rascunhos|aprovacoes|versao)$|^\.\/(artigos|rascunhos|aprovacoes|versao)$/u;

  it("rotas e componentes não importam artigos/rascunhos/aprovacoes/versao de forma estática", () => {
    const culpados: string[] = [];
    for (const f of [...fontes(join(SRC, "routes")), ...fontes(join(SRC, "components"))]) {
      const texto = readFileSync(f, "utf8");
      for (const m of texto.matchAll(IMPORT_ESTATICO)) {
        const alvo = m[1] ?? "";
        if (!ALVO.test(alvo)) continue;
        // import type some no build; só vale como risco o import de valor.
        if (/^\s*import\s+type\s/u.test(m[0].trimStart())) continue;
        culpados.push(`${rel(f)} → ${alvo}`);
      }
    }
    // Até 05/12/2026 o componente da rota do artigo importava artigos.ts (todos os
    // textos num pacote só). Agora ele usa carregar-artigo.ts e não há exceção.
    expect(culpados).toEqual([]);
  });

  it("em src/lib só artigos.ts, o sitemap, o llms (servidor) e o dado do próprio conteúdo importam o corpo", () => {
    const permitidos = new Set([
      "src/lib/llms.ts",
      // Geração no servidor e no build, sem importação pelas rotas visuais.
      "src/lib/descoberta-publica.ts",
      "src/lib/conteudo/artigos.ts",
      "src/lib/conteudo/rascunhos.ts",
      // A regra de publicação: lê aprovacoes.ts e versao.ts, nunca rascunhos.ts.
      "src/lib/conteudo/publicacao.ts",
    ]);
    const culpados = fontes(join(SRC, "lib"))
      .map(rel)
      .filter((f) => !permitidos.has(f))
      .filter((f) => {
        const texto = readFileSync(join(RAIZ, f), "utf8");
        return [...texto.matchAll(IMPORT_ESTATICO)].some(
          (m) => ALVO.test(m[1] ?? "") && !/^\s*import\s+type\s/u.test(m[0].trimStart()),
        );
      });
    expect(culpados).toEqual([]);
  });

  it("cada texto de textos/ só entra por rascunhos.ts (servidor) e por carregar-artigo.ts (um pacote por texto)", () => {
    const culpados: string[] = [];
    for (const f of [...fontes(SRC)].map(rel)) {
      if (f === "src/lib/conteudo/rascunhos.ts" || /\.test\.tsx?$/u.test(f)) continue;
      const texto = readFileSync(join(RAIZ, f), "utf8");
      for (const m of texto.matchAll(IMPORT_ESTATICO))
        if (/(?:^|\/)textos\//u.test(m[1] ?? "") && !/^\s*import\s+type\s/u.test(m[0].trimStart()))
          culpados.push(`${f} → ${m[1] ?? ""}`);
    }
    expect(culpados).toEqual([]);
    const carregador = readFileSync(join(SRC, "lib/conteudo/carregar-artigo.ts"), "utf8");
    expect(carregador).toMatch(/import\.meta\.glob<Rascunho>\("\.\/textos\/\*\.ts"/u);
    // Só `import type` de artigos/rascunhos: um import de valor traria todos os textos.
    expect(carregador).not.toMatch(
      /^import\s+(?!type\s)[^;]*from\s+["']\.\/(?:artigos|rascunhos)["']/mu,
    );
    // publicacao.ts está em `permitidos` (lê aprovacoes/versao), mas carregar-artigo
    // o importa: um import de valor de artigos/rascunhos ali juntaria os textos.
    const publicacao = readFileSync(join(SRC, "lib/conteudo/publicacao.ts"), "utf8");
    expect(publicacao).not.toMatch(
      /^import\s+(?!type\s)[^;]*from\s+["'](?:\.\/|@\/lib\/conteudo\/)(?:artigos|rascunhos|textos\/[^"']*)["']/mu,
    );
  });

  it("textos/ tem um arquivo por texto de RASCUNHOS, com o slug no nome", () => {
    const arquivos = readdirSync(join(SRC, "lib/conteudo/textos"))
      .filter((n) => n.endsWith(".ts"))
      .map((n) => n.replace(/\.ts$/u, ""))
      .sort();
    expect(arquivos).toEqual(RASCUNHOS.map((r) => r.slug).sort());
  });
});
