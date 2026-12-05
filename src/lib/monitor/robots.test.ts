import { describe, expect, it } from "vitest";

import {
  atrasoDoGrupo,
  motivoRobotsIndisponivel,
  parsearRobots,
  podeColetar,
  politicaPorStatus,
} from "./robots";

const pode = (txt: string, caminho: string, token?: string) =>
  podeColetar(parsearRobots(txt), caminho, token).permitido;

describe("robots.txt (RFC 9309)", () => {
  it("User-agent consecutivos formam um grupo só", () => {
    const txt = "User-agent: *\nUser-agent: Bot\nDisallow: /x";
    expect(pode(txt, "/x/1", "Bot")).toBe(false);
    expect(pode(txt, "/x/1", "JPClinicaMonitor")).toBe(false);
    expect(pode(txt, "/y")).toBe(true);
  });

  it("a regra mais longa vence: Allow mais específico libera", () => {
    const txt = "User-agent: *\nDisallow: /a\nAllow: /a/b";
    expect(pode(txt, "/a/b/c")).toBe(true);
    expect(pode(txt, "/a/z")).toBe(false);
  });

  it("empate de tamanho: Allow vence", () => {
    expect(pode("User-agent: *\nDisallow: /a\nAllow: /a", "/a/x")).toBe(true);
  });

  it("curinga e fim de linha: /*.pdf$", () => {
    const txt = "User-agent: *\nDisallow: /*.pdf$";
    expect(pode(txt, "/x.pdf")).toBe(false);
    expect(pode(txt, "/x.pdf?y")).toBe(true);
  });

  it("o grupo do nosso agente tem precedência sobre '*'", () => {
    const txt = "User-agent: *\nDisallow: /\n\nUser-agent: JPClinicaMonitor\nAllow: /";
    expect(pode(txt, "/qualquer")).toBe(true);
    expect(pode(txt, "/qualquer", "OutroBot")).toBe(false);
  });

  it("Disallow vazio não proíbe nada; comentários e BOM são ignorados", () => {
    expect(pode("﻿User-agent: * # todos\nDisallow:", "/x")).toBe(true);
  });

  it("lê sitemaps", () => {
    expect(parsearRobots("Sitemap: https://a.test/s.xml").sitemaps).toEqual([
      "https://a.test/s.xml",
    ]);
  });

  it("política por status: 5xx e rede bloqueiam, 404 libera", () => {
    expect(politicaPorStatus(200)).toBe("aplicar");
    expect(politicaPorStatus(404)).toBe("permitido");
    expect(politicaPorStatus(503)).toBe("bloqueado");
    expect(politicaPorStatus(null)).toBe("bloqueado");
  });

  it("401, 403 e 429 bloqueiam; 404 e 410 liberam", () => {
    for (const st of [401, 403, 429]) expect(politicaPorStatus(st)).toBe("bloqueado");
    for (const st of [404, 410]) expect(politicaPorStatus(st)).toBe("permitido");
    expect(motivoRobotsIndisponivel(403)).toContain("HTTP 403");
  });

  it("Crawl-delay entre User-agent fecha a lista: não funde agentes", () => {
    const txt = "User-agent: A\nCrawl-delay: 5\nUser-agent: JPClinicaMonitor\nDisallow: /x";
    // O grupo do nosso agente é o segundo; a regra de A não vale para nós.
    expect(parsearRobots(txt).grupos).toHaveLength(2);
    expect(pode(txt, "/x/1")).toBe(false);
    expect(pode("User-agent: A\nCrawl-delay: 5\nUser-agent: B\nDisallow: /", "/y", "A")).toBe(true);
  });

  it("Crawl-delay do grupo do agente é lido (o do '*' só vale sem grupo próprio)", () => {
    const txt = "User-agent: *\nCrawl-delay: 10\n\nUser-agent: JPClinicaMonitor\nCrawl-delay: 3";
    expect(atrasoDoGrupo(parsearRobots(txt))).toBe(3);
    expect(atrasoDoGrupo(parsearRobots("User-agent: *\nCrawl-delay: 10"))).toBe(10);
    expect(atrasoDoGrupo(parsearRobots("User-agent: *\nDisallow:"))).toBe(0);
  });

  it("Sitemap entre User-agent não quebra o grupo", () => {
    const txt =
      "User-agent: A\nSitemap: https://a.test/s.xml\nUser-agent: JPClinicaMonitor\nDisallow: /";
    expect(pode(txt, "/y", "A")).toBe(false);
  });

  it("percent-encoding é normalizado: %7E = ~ e %2f = %2F", () => {
    expect(pode("User-agent: *\nDisallow: /~user", "/%7Euser/a")).toBe(false);
    expect(pode("User-agent: *\nDisallow: /%7Euser", "/~user/a")).toBe(false);
    expect(pode("User-agent: *\nDisallow: /a%2fb", "/a%2Fb")).toBe(false);
  });

  it("curingas repetidos e padrão hostil não travam (sem backtracking exponencial)", () => {
    const txt = "User-agent: *\nDisallow: /*a*a*a*a*a*a*a*a*a*a*a*a*a*a*a*a*b";
    const inicio = Date.now();
    expect(pode(txt, `/${"a".repeat(5000)}`)).toBe(true);
    expect(pode(txt, `/${"a".repeat(50)}b`)).toBe(false);
    expect(pode("User-agent: *\nDisallow: /**x", "/zzx")).toBe(false);
    expect(Date.now() - inicio).toBeLessThan(1000);
  });

  it("'$' ancora e '*' casa vazio", () => {
    expect(pode("User-agent: *\nDisallow: /a$", "/a")).toBe(false);
    expect(pode("User-agent: *\nDisallow: /a$", "/ab")).toBe(true);
    expect(pode("User-agent: *\nDisallow: /a*", "/a")).toBe(false);
  });

  it("robots gigante: parsear linhas demais não explode", () => {
    const grande = `User-agent: *\n${"Disallow: /p\n".repeat(40_000)}`;
    expect(pode(grande, "/p/1")).toBe(false);
  });
});
