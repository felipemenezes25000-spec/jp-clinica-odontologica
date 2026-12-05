import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

import { EXPEDIENTE } from "@/components/site/sistema/horario";
import { analisarResposta } from "@/lib/aeo/analisar";
import { URGENCIA_TEXTO } from "@/lib/conteudo/urgencia";
import { CLINICA, HORARIO_ESTRUTURADO, URGENCIA } from "@/lib/jp";

/**
 * NAP (nome, endereço, telefone) em FONTE ÚNICA: src/lib/jp.ts.
 *
 * Três duplicações restavam fora dela, todas por motivo declarado:
 * - urgencia.ts: texto aprovado pela RT e congelado por impressão digital; não
 *   se edita, então o teste o amarra a CLINICA/URGENCIA;
 * - horario.ts: agora DERIVA de HORARIO_ESTRUTURADO (sem número paralelo);
 * - aeo/analisar.ts: dígitos em regex de detecção, carregados direto pelo Node
 *   (não pode importar jp.ts, que importa imagens com "@/"); o teste prova que
 *   as regex reconhecem exatamente os valores de CLINICA.
 */
describe("urgencia.ts (texto aprovado) bate com a fonte única", () => {
  const texto = [
    URGENCIA_TEXTO.respostaDireta,
    ...URGENCIA_TEXTO.secoes.map((s) => s.texto),
    URGENCIA_TEXTO.sinaisDeAlarme,
  ].join("\n");

  it("traz o logradouro, o bairro e a região de CLINICA", () => {
    // "R. Rio Verde, 1029" é a forma do cadastro; a página de urgência a escreve
    // assim mesmo, então o logradouro tem de aparecer inteiro.
    expect(texto).toContain(CLINICA.local.logradouro);
    expect(texto).toContain(CLINICA.local.bairro);
    expect(texto).toContain("Freguesia do Ó");
    expect(texto).toContain(CLINICA.local.cidade);
  });

  it("traz o WhatsApp e o fixo de CLINICA", () => {
    expect(texto).toContain(CLINICA.whatsapp);
    expect(texto).toContain(CLINICA.telefoneFixo);
  });
});

describe("horário", () => {
  const horas = (hhmm: string) => Number(hhmm.split(":")[0]);

  it("EXPEDIENTE vem de HORARIO_ESTRUTURADO", () => {
    expect(EXPEDIENTE.abre).toBe(horas(HORARIO_ESTRUTURADO.abre));
    expect(EXPEDIENTE.fecha).toBe(horas(HORARIO_ESTRUTURADO.fecha));
    expect(HORARIO_ESTRUTURADO.abre).toMatch(/^\d{2}:00$/u);
    expect(HORARIO_ESTRUTURADO.fecha).toMatch(/^\d{2}:00$/u);
  });

  it("as duas fontes de texto coincidem com o estruturado (urgência abre 1 h depois, por decisão)", () => {
    expect(CLINICA.horario).toContain(HORARIO_ESTRUTURADO.abre);
    expect(CLINICA.horario).toContain(HORARIO_ESTRUTURADO.fecha);
    // A urgência fecha junto com a clínica; só a abertura da urgência é mais tarde.
    expect(URGENCIA.horario).toContain(HORARIO_ESTRUTURADO.fecha);
  });
});

describe("regex de detecção do AEO reconhecem os valores de CLINICA", () => {
  const marcaPorContato = (t: string) => analisarResposta(t, [], []).marcaPorContato;

  it("telefone principal, fixo e CEP", () => {
    expect(marcaPorContato(`Ligue ${CLINICA.telefone}`)).toBe(true);
    expect(marcaPorContato(`Ligue ${CLINICA.telefoneFixo}`)).toBe(true);
    expect(marcaPorContato(`CEP ${CLINICA.local.cep}`)).toBe(true);
    expect(marcaPorContato(`Ligue ${CLINICA.telefoneHref.replace("tel:", "")}`)).toBe(true);
  });
});

describe("NAP não é escrito à mão fora da fonte única", () => {
  const RAIZ = join(import.meta.dirname, "..");
  // Fonte única, texto aprovado congelado e regex de detecção (provada acima).
  const PERMITIDOS = new Set(["lib/jp.ts", "lib/conteudo/urgencia.ts", "lib/aeo/analisar.ts"]);

  function arquivos(dir: string): string[] {
    return readdirSync(dir).flatMap((nome) => {
      const caminho = join(dir, nome);
      if (statSync(caminho).isDirectory()) return arquivos(caminho);
      return /\.(ts|tsx)$/u.test(nome) && !/\.(test|spec)\.tsx?$/u.test(nome) ? [caminho] : [];
    });
  }

  // Comentário não é texto renderizado: só código conta.
  const semComentarios = (src: string) =>
    src
      .split("\n")
      .filter((l) => !/^\s*(\/\/|\/\*|\*)/u.test(l))
      .join("\n");

  const PADROES: [string, RegExp][] = [
    ["telefone principal", /97616[\s.-]?5117|976165117/u],
    ["telefone fixo", /3975[\s.-]?9902|39759902/u],
    ["CEP", /02934[\s.-]?201/u],
    ["logradouro", /Rio Verde,\s*1029/u],
  ];

  it("telefone, CEP e logradouro só aparecem em jp.ts, urgencia.ts e no detector do AEO", () => {
    const achados: string[] = [];
    for (const arquivo of arquivos(RAIZ)) {
      const rel = relative(RAIZ, arquivo).replaceAll("\\", "/");
      if (PERMITIDOS.has(rel)) continue;
      const codigo = semComentarios(readFileSync(arquivo, "utf8"));
      for (const [nome, re] of PADROES) if (re.test(codigo)) achados.push(`${rel}: ${nome}`);
    }
    expect(achados, "use CLINICA de src/lib/jp.ts").toEqual([]);
  }, 120_000);
});
