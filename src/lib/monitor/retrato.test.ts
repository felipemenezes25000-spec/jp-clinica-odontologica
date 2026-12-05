import { describe, expect, it } from "vitest";

import {
  classificarRetrato,
  cobertura,
  compararRetratos,
  detectarIntencoes,
  extrairSinaisLocais,
  hashCampo,
  lacunasPersistentes,
  normalizarCorpo,
  type Retrato,
} from "./retrato";

const html = (titulo: string, h1: string, corpo = "Texto da página") =>
  `<html><head><title>${titulo}</title><meta name="description" content="desc"></head><body><h1>${h1}</h1><h2>a</h2><p>${corpo}</p></body></html>`;

const ok = (h = html("T", "H")) =>
  classificarRetrato({ url: "https://a.test/", status: 200, html: h });

describe("retrato de concorrente", () => {
  it("403 é lacuna, sem hash", () => {
    const r = classificarRetrato({ url: "https://a.test/", status: 403, html: "" });
    expect(r.estado).toBe("lacuna");
    expect(r).not.toHaveProperty("hashCorpo");
    expect(r.estado === "lacuna" && r.motivoLacuna).toBe("HTTP 403");
  });

  it("200 com corpo vazio, erro de rede e robots negado são lacuna", () => {
    expect(classificarRetrato({ url: "u", status: 200, html: "  " }).estado).toBe("lacuna");
    expect(classificarRetrato({ url: "u", status: null }).estado).toBe("lacuna");
    const r = classificarRetrato({ url: "u", status: null, lacuna: "robots.txt não permite" });
    expect(r.estado === "lacuna" && r.motivoLacuna).toBe("robots.txt não permite");
  });

  it("lacuna x ok não gera 'mudou' (nos dois sentidos)", () => {
    const lac = classificarRetrato({ url: "u", status: 403 });
    expect(compararRetratos(ok(), lac)).toEqual([]);
    expect(compararRetratos(lac, ok())).toEqual([]);
    expect(compararRetratos(null, ok())).toEqual([]);
  });

  it("ok x ok com h1 diferente muda exatamente o h1", () => {
    const m = compararRetratos(ok(html("T", "A")), ok(html("T", "B")));
    expect(m.map((x) => x.campo)).toEqual(["h1"]);
  });

  it("script com fechamento fora do padrão (</script foo>) não entra no corpo", () => {
    const comScript = (codigo: string) =>
      html("T", "H").replace("</body>", `<script>${codigo}</script\n foo></body>`);
    expect(compararRetratos(ok(comScript("var a = 1")), ok(comScript("var b = 2")))).toEqual([]);
  });

  it("ok x ok idênticos: nada muda", () => {
    expect(compararRetratos(ok(), ok())).toEqual([]);
  });

  it("o retrato serializado não contém o texto do título nem do corpo", () => {
    const r = ok(html("Título Secreto do Concorrente", "Chamada Única", "Corpo exclusivo"));
    const s = JSON.stringify(r);
    expect(s).not.toContain("Secreto");
    expect(s).not.toContain("Chamada");
    expect(s).not.toContain("exclusivo");
  });

  it("cobertura: 3 ok e 1 lacuna = 3/4", () => {
    const l = classificarRetrato({ url: "u", status: 403 });
    const c = cobertura({ a: ok(), b: ok(), c: ok(), d: l });
    expect(c).toEqual({ lidos: 3, total: 4, texto: "3/4" });
  });

  it("lacuna em N rodadas seguidas vira pendência manual", () => {
    const l = classificarRetrato({ url: "u", status: 403 });
    const hist: Record<string, Retrato>[] = [
      { s: l, o: ok() },
      { s: l, o: l },
      { s: l, o: ok() },
    ];
    expect(lacunasPersistentes(hist, 3)).toEqual(["s"]);
    expect(lacunasPersistentes(hist.slice(1), 3)).toEqual([]);
  });
});

describe("normalização e hash", () => {
  it("datas e contadores não mudam o hash do corpo", () => {
    expect(normalizarCorpo("Hoje 03/12/2026, 15 vagas")).toBe(
      normalizarCorpo("Hoje 04/12/2026, 9 vagas"),
    );
    const a = ok(html("T", "H", "Hoje 03/12/2026, 15 vagas"));
    const b = ok(html("T", "H", "Hoje 04/12/2026, 9 vagas"));
    expect(compararRetratos(a, b)).toEqual([]);
  });

  it("hashCampo é estável e tem 16 hex", () => {
    expect(hashCampo("  Olá   mundo ")).toBe(hashCampo("Olá mundo"));
    expect(hashCampo("x")).toMatch(/^[0-9a-f]{16}$/u);
    expect(hashCampo("x")).not.toBe(hashCampo("y"));
  });
});

const PAGINA_V2 = `<!doctype html><html><head>
<title>Clínica Exemplo - Freguesia do Ó</title>
<meta name="description" content="Implantes e ortodontia na Freguesia do Ó">
<meta name="robots" content="index,follow">
<link rel="canonical" href="https://exemplo.test/unidade/freguesia">
<script type="application/ld+json">{"@type":"Dentist","address":{"@type":"PostalAddress","streetAddress":"Av. Exemplo, 100","addressLocality":"São Paulo","postalCode":"02734-000"}}</script>
</head><body>
<h1>Dentista na Freguesia do Ó</h1>
<h2>Odontopediatria</h2><h3>Atendimento de urgência</h3>
<a href="/implantes">Implantes dentários</a>
<a href="https://exemplo.test/ortodontia">Aparelho</a>
<a href="https://rede.test/outra">Outra</a>
<a href="tel:+551133334444">Ligar</a>
<p>Ligue (11) 3333-4444. CEP 02734-000.</p></body></html>`;

describe("retrato esquema 2 (observável)", () => {
  const r = classificarRetrato({
    url: "https://exemplo.test/unidade/freguesia",
    status: 200,
    html: PAGINA_V2,
    urlsNoSitemap: 2,
    sitemapLocs: ["https://exemplo.test/estetica/clareamento", "https://exemplo.test/sobre"],
    sitemapLastmodMax: "2026-11-01",
  });

  it("extrai canonical, meta robots, links, schema e sitemap", () => {
    if (r.estado !== "ok") throw new Error("esperava ok");
    expect(r.origem).toBe("observado");
    expect(r.canonical).toBe("https://exemplo.test/unidade/freguesia");
    expect(r.metaRobots).toBe("index,follow");
    expect(r.linksInternos).toBe(2);
    expect(r.linksExternos).toBe(1);
    expect(r.tiposJsonLd).toEqual(["Dentist", "PostalAddress"]);
    expect(r.sitemapLastmodMax).toBe("2026-11-01");
    expect(r.servicosNoSitemap).toEqual(["estetica"]);
  });

  it("serviços por vocabulário controlado, sinais locais e endereço público", () => {
    if (r.estado !== "ok") throw new Error("esperava ok");
    expect(r.servicos).toEqual(["odontopediatria", "implantes", "ortodontia", "urgencia"]);
    expect(r.sinaisLocais).toEqual({ telefone: true, endereco: true, cep: true, bairro: true });
    expect(r.enderecoPublico).toEqual({
      texto: "Av. Exemplo, 100, São Paulo, 02734-000",
      fonte: "json-ld",
    });
  });

  it("CEP do JSON-LD: normaliza espaço e descarta o que não for CEP", () => {
    const com = (cep: string) =>
      extrairSinaisLocais(
        `<script type="application/ld+json">{"address":{"streetAddress":"Rua A, 1","addressLocality":"SP","postalCode":"${cep}"}}</script>`,
        "",
      ).endereco?.texto;
    expect(com("02 831-000")).toBe("Rua A, 1, SP, 02831-000");
    expect(com("02831000")).toBe("Rua A, 1, SP, 02831000");
    expect(com("sem cep aqui")).toBe("Rua A, 1, SP");
  });

  it("o JSON gravado não contém texto de terceiros (títulos, headings, corpo)", () => {
    const s = JSON.stringify(r);
    expect(s).not.toContain("Dentista na Freguesia");
    expect(s).not.toContain("Atendimento de urgência");
    expect(s).not.toContain("Implantes e ortodontia");
  });

  it("'sorriso' e 'protocolo' sozinhos não viram intenção", () => {
    expect(detectarIntencoes("seu sorriso, nosso protocolo")).toEqual([]);
    expect(detectarIntencoes("clareamento e lentes de contato")).toEqual(["estetica"]);
  });

  it("v1 x v2: campos novos ausentes de um lado não viram 'mudou'", () => {
    const v1 = ok(PAGINA_V2);
    if (v1.estado !== "ok") throw new Error("esperava ok");
    const { origem: _o, canonical: _c, servicos: _s, ...legado } = v1;
    const comoV1 = { ...legado } as typeof v1;
    expect(compararRetratos(comoV1, v1).map((m) => m.campo)).toEqual([]);
  });

  it("v2 x v2: serviço novo e troca de canonical aparecem como mudança", () => {
    const outra = PAGINA_V2.replace("</body>", "<h2>Harmonização</h2></body>").replace(
      "unidade/freguesia",
      "unidade/novo",
    );
    const campos = compararRetratos(ok(PAGINA_V2), ok(outra)).map((m) => m.campo);
    expect(campos).toContain("canonical");
    expect(campos).toContain("servicos");
  });
});
