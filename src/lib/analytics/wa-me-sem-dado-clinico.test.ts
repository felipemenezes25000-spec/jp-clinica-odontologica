/**
 * O `?text=` dos links wa.me do site público.
 *
 * Esse texto aparece na URL do link, e a URL do link é o que o GTM (ouvinte
 * nativo) pode ler como `Click URL`. Por isso o texto é mínimo e neutro: o nome
 * da clínica, a intenção (agendar, dúvida...), no máximo o NOME da página de
 * tratamento de onde a pessoa veio e uma referência de campanha opaca. Nunca
 * sintoma, diagnóstico, nome, telefone, e-mail ou CPF — esses só existem no
 * formulário, que abre o WhatsApp por `window.open` (não é link no DOM).
 *
 * O nome do tratamento fica porque é a informação que a recepção precisa; o
 * snippet sintético do GTM já remove a query (gtm-adiado.test.ts) e o que o
 * ouvinte nativo recebe depende da configuração do contêiner (pendência humana
 * em docs/auditoria/SEGURANCA-LGPD.md).
 */
import { describe, expect, it } from "vitest";

import { contatoWhatsApp, type Intencao } from "@/lib/contato";
import { TRATAMENTOS, whatsappLink } from "@/lib/jp";

const INTENCOES: Intencao[] = ["agendar", "duvida", "orientacao", "informacoes", "urgencia"];
const ASSUNTOS = [
  undefined,
  "atendimento adaptado",
  "convênios",
  ...TRATAMENTOS.map((t) => t.titulo),
];
const REFERENCIAS = [null, "IMP-G-A01"];

const TELEFONE = /(?:\+?55\s?)?\(?\d{2}\)?[\s-]?9?\d{4}[\s-]?\d{4}/u;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/u;
const CPF = /\d{3}\.?\d{3}\.?\d{3}-?\d{2}/u;
// Sintoma, diagnóstico, queixa. Nome de tratamento (implante, ortodontia) é
// permitido; "tenho dor", "gengiva sangrando" não.
const CLINICO =
  /\b(dor|sangr\w*|infec\w*|inchad\w*|abscess\w*|fratur\w*|quebrou|sensibilidade|c[aá]rie|gengivite|periodontite|diagn[oó]stic\w*|sintoma\w*|tenho|sinto)\b/iu;

function texto(href: string): string {
  return new URL(href).searchParams.get("text") ?? "";
}

describe("links wa.me gerados pelo site público", () => {
  const todos: { href: string; chave: string }[] = [];
  for (const i of INTENCOES) {
    for (const a of ASSUNTOS) {
      for (const r of REFERENCIAS) {
        todos.push({ href: contatoWhatsApp(i, a, r), chave: `${i}|${a ?? "-"}|${r ?? "-"}` });
      }
    }
  }
  todos.push({
    href: whatsappLink("Olá! Vim pelo site da JP Clínica Integrada Odontológica."),
    chave: "noscript",
  });
  todos.push({
    href: whatsappLink("Olá! Vi as vagas no site da JP e gostaria de falar com o RH."),
    chave: "carreiras",
  });

  it("gera combinações suficientes para valer como varredura", () => {
    expect(todos.length).toBeGreaterThan(50);
  });

  it("todos apontam para o número da clínica, com ?text= e nada mais na query", () => {
    for (const { href, chave } of todos) {
      const url = new URL(href);
      expect(url.origin + url.pathname, chave).toBe("https://wa.me/5511976165117");
      expect([...url.searchParams.keys()], chave).toEqual(["text"]);
    }
  });

  it("o texto não tem telefone, e-mail, CPF nem queixa clínica", () => {
    for (const { href, chave } of todos) {
      const t = texto(href);
      expect(t.length, chave).toBeGreaterThan(0);
      // O telefone da clínica é o caminho do link, não o texto.
      expect(t, chave).not.toMatch(TELEFONE);
      expect(t, chave).not.toMatch(EMAIL);
      expect(t, chave).not.toMatch(CPF);
      expect(t, chave).not.toMatch(CLINICO);
    }
  });

  it("o texto é curto (frase de abertura, não relato)", () => {
    for (const { href, chave } of todos) expect(texto(href).length, chave).toBeLessThan(220);
  });
});
