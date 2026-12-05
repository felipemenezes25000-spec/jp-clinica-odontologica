/**
 * Classificação de consultas do Search Console: marca, homônimo ou não marca,
 * e filtro de privacidade. Sem imports com "@/".
 *
 * "JP Odonto" é OUTRA pessoa jurídica (a desambiguação está em jp.ts): a
 * consulta fica num grupo à parte e não infla a marca nem a não marca.
 */
export type GrupoConsulta = "marca" | "homonimo" | "nao_marca";

export const semAcento = (s: string): string =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/gu, " ").trim();

// Homônimo primeiro: "jp odonto" não pode virar marca por causa do "jp".
const HOMONIMO = /\bjp[\s.-]*odonto(?!logic)/u;
// "jp clinica …", "jpclinica…", erros de digitação ("jp clinca", "jp clinic",
// "jp clinia") e a ordem invertida "clinica jp".
const MARCA = /\bjp[\s.-]*cl[a-z]{2,}|\bclinica jp\b|jpclinica/u;

export function classificarConsulta(consulta: string): GrupoConsulta {
  const q = semAcento(consulta);
  if (HOMONIMO.test(q)) return "homonimo";
  return MARCA.test(q) ? "marca" : "nao_marca";
}

/**
 * Consulta que pode identificar uma pessoa: e-mail ou uma sequência com 8 ou
 * mais dígitos (telefone, CPF, CNPJ, CEP). Fica nos totais, mas NUNCA nas
 * listas gravadas no repositório.
 */
const EMAIL = /\S+@\S+/u;
const MUITOS_DIGITOS = /\d(?:\D*\d){7,}/u;

export const consultaSensivel = (consulta: string): boolean =>
  EMAIL.test(consulta) || MUITOS_DIGITOS.test(consulta);
