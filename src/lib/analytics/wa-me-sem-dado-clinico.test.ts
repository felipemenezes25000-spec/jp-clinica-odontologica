import { describe, expect, it } from "vitest";

import { contatoWhatsApp, type Intencao } from "@/lib/contato";
import { whatsappLink } from "@/lib/jp";

const INTENCOES: Intencao[] = ["agendar", "duvida", "orientacao", "informacoes", "urgencia"];
const TELEFONE = /(?:\+?55\s?)?\(?\d{2}\)?[\s-]?9?\d{4}[\s-]?\d{4}/u;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/u;
const CPF = /\d{3}\.?\d{3}\.?\d{3}-?\d{2}/u;
const CLINICO =
  /\b(dor|sangr\w*|infec\w*|inchad\w*|abscess\w*|fratur\w*|quebrou|sensibilidade|c[aá]rie|gengivite|periodontite|diagn[oó]stic\w*|sintoma\w*|tenho|sinto)\b/iu;

function texto(href: string): string {
  return new URL(href).searchParams.get("text") ?? "";
}

describe("links wa.me gerados pelo site público", () => {
  const todos = INTENCOES.map((i) => ({ href: contatoWhatsApp(i), chave: String(i) }));
  todos.push({
    href: whatsappLink("Olá! Vim pelo site da JP Clínica Integrada Odontológica."),
    chave: "noscript",
  });
  todos.push({
    href: whatsappLink("Olá! Vi as vagas no site da JP e gostaria de falar com o RH."),
    chave: "carreiras",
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
      expect(t, chave).not.toMatch(/implante|clareamento|convênio|urgência|ref\.:/iu);
    }
  });

  it("o texto é curto (frase de abertura, não relato)", () => {
    for (const { href, chave } of todos) expect(texto(href).length, chave).toBeLessThan(220);
  });
});
