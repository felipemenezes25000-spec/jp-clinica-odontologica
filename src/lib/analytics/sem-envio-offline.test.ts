/**
 * TESTE-GUARDA (GR-03): o site NÃO envia conversão offline nem CAPI.
 *
 * Decisão registrada em docs/auditoria/ANALYTICS-CONVERSOES.md: enviar
 * conversões offline ao Google Ads, ou eventos à Conversions API da Meta, a
 * partir de lead de clínica odontológica é "NÃO APLICÁVEL — POLÍTICA/PRIVACIDADE".
 * Em vez de depender de memória, este teste reprova o build se o código-fonte
 * passar a conter qualquer um destes caminhos:
 *
 *   - upload de conversões do Google Ads (API, enhanced conversions, ajustes);
 *   - POST para `/events` da Graph API da Meta (CAPI);
 *   - hash (SHA-256) de e-mail, telefone ou CPF para enviar a plataforma.
 *
 * Se um dia a decisão mudar (parecer jurídico + política da plataforma), a
 * mudança é DELIBERADA: ajuste este teste junto, no mesmo commit, citando o
 * parecer. Hash de IP para o limite de taxa e HMAC de assinatura de webhook
 * não são envio de dado de paciente e não casam com os padrões abaixo.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const RAIZ_SRC = fileURLToPath(new URL("../../", import.meta.url));

function arquivos(dir: string, acc: string[] = []): string[] {
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) {
      arquivos(caminho, acc);
    } else if (/\.(ts|tsx|mjs|js)$/u.test(nome) && !/\.test\.(ts|tsx)$/u.test(nome)) {
      acc.push(caminho);
    }
  }
  return acc;
}

const FONTES = arquivos(RAIZ_SRC).map((f) => ({
  caminho: relative(RAIZ_SRC, f).split(sep).join("/"),
  texto: readFileSync(f, "utf-8"),
}));

/** Cada regra: um nome e o padrão que reprova. */
const PROIBIDOS: { regra: string; padrao: RegExp }[] = [
  {
    regra: "upload de conversões do Google Ads",
    padrao:
      /googleads\.googleapis\.com|uploadClickConversions|uploadCallConversions|uploadConversionAdjustments|ConversionUploadService|ConversionAdjustment|enhanced_conversions|conversion_action/iu,
  },
  {
    regra: "CAPI da Meta (POST em /events da Graph API)",
    padrao: /graph\.(?:facebook|instagram)\.com[^\s"'`]*\/events\b/iu,
  },
  {
    regra: "CAPI da Meta (carga user_data / action_source)",
    padrao: /\buser_data\b|\baction_source\b|\bevent_source_url\b/iu,
  },
  {
    regra: "hash de e-mail, telefone ou CPF para plataforma",
    padrao:
      /\.update\(\s*[^)\n]{0,60}(?:e-?mail|telefone|phone|cpf)|(?:createHash|digest|sha-?256|sha256)\s*\([^)\n]{0,120}(?:e-?mail|telefone|phone|cpf)|(?:e-?mail|telefone|phone|cpf)[^\n]{0,80}(?:createHash|digest|sha-?256|sha256)\s*\(|\b(?:hash|sha256|em|ph)(?:Do|De)?(?:Email|Telefone|Phone)\b|\b(?:em|ph)_hash\b/iu,
  },
];

describe("sem envio de conversão offline nem CAPI (GR-03)", () => {
  it("varre os arquivos do src (a varredura não é vazia)", () => {
    expect(FONTES.length).toBeGreaterThan(200);
  });

  it.each(PROIBIDOS)("nenhum arquivo do src contém: $regra", ({ padrao }) => {
    const achados = FONTES.filter((f) => padrao.test(f.texto)).map((f) => f.caminho);
    expect(achados).toEqual([]);
  });

  it("a própria regra pega o que deve pegar (o teste não é vazio)", () => {
    const amostras: [string, string][] = [
      ["upload de conversões do Google Ads", "client.uploadClickConversions({})"],
      ["upload de conversões do Google Ads", "https://googleads.googleapis.com/v17/customers/1"],
      [
        "CAPI da Meta (POST em /events da Graph API)",
        "https://graph.facebook.com/v26.0/123/events",
      ],
      ["CAPI da Meta (carga user_data / action_source)", "{ user_data: { em: [h] } }"],
      ["hash de e-mail, telefone ou CPF para plataforma", 'createHash("sha256").update(email)'],
      ["hash de e-mail, telefone ou CPF para plataforma", "const em_hash = x"],
    ];
    for (const [regra, texto] of amostras) {
      const p = PROIBIDOS.find((x) => x.regra === regra);
      expect(p?.padrao.test(texto), `${regra}: ${texto}`).toBe(true);
    }
  });
});
