import { describe, expect, it } from "vitest";

import { RESUMOS } from "@/components/site/tratamento/resumos";

import { URGENCIA_TEXTO } from "./conteudo/urgencia";
import { CUIDADOS_COMPLEMENTARES, FAQ_SITE, TRATAMENTOS } from "./jp";

/**
 * Palavras de risco para o CFO (Resolução 196/2019; prompt de 04/12/2026, item
 * 2.7) no texto institucional que o site publica a partir de jp.ts: tratamentos,
 * resumos, FAQ e áreas complementares. Superlativo, promessa e "gratuito" viram
 * descrição do processo. Depoimentos ficam de fora (são texto do paciente,
 * reproduzido sem edição, e têm a flag PUBLICAR_DEPOIMENTOS); os textos
 * clínicos aprovados têm trava própria em validarArtigo.
 */
const RISCO =
  /\b(o|a) melhor\b|\bmelhores\b|\bo mais\b|garantid|\bgarantia\b|sem dor|indolor|perfeit|gratuit|grátis|especializad|\bespecialista/iu;

// Nesta oração, “especializado” descreve o encaminhamento no SUS a um CEO.
const encaminhamentoAoCEO =
  "Se o seu caso precisar de cuidado especializado, ela pode encaminhar você a um Centro de Especialidades Odontológicas.";

const textos = [
  ...TRATAMENTOS.flatMap((t) => [
    t.titulo,
    t.short,
    t.desc,
    ...Object.values(t).filter((v): v is string => typeof v === "string"),
    ...t.faq.flatMap((f) => [f.q, f.a]),
  ]),
  ...Object.values(RESUMOS),
  ...FAQ_SITE.flatMap((f) => [
    f.q,
    f.q === "Onde consigo atendimento odontológico pelo SUS em São Paulo?"
      ? f.a.replace(encaminhamentoAoCEO, "")
      : f.a,
  ]),
  ...CUIDADOS_COMPLEMENTARES,
  URGENCIA_TEXTO.titulo,
  URGENCIA_TEXTO.respostaDireta,
  URGENCIA_TEXTO.sinaisDeAlarme,
  ...URGENCIA_TEXTO.secoes.flatMap((s) => [s.titulo, s.texto]),
];

describe("palavras de risco do CFO no texto institucional", () => {
  it("nenhum superlativo, promessa, 'gratuito' ou 'especialista' sem registro", () => {
    const achados = textos.filter((t) => RISCO.test(t));
    expect(achados).toEqual([]);
  });
});
