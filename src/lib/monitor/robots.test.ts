import { describe, expect, it } from "vitest";

import { parsearRobots, podeColetar, politicaPorStatus } from "./robots";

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
});
