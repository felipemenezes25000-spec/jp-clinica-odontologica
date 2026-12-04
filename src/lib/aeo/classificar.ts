/**
 * Tipo de consulta: "marca" (a pergunta já traz o nome da clínica ou da
 * Dra. Juliana) ou "descoberta" (a pessoa ainda não conhece a JP).
 *
 * A métrica principal do monitor é a de DESCOBERTA: perguntar "qual o
 * telefone da JP Clínica" e a IA citar a JP não prova nada sobre ser
 * encontrada. Sem imports com "@/".
 */
export type TipoConsulta = "marca" | "descoberta";

const L = "\\p{L}\\p{N}";
const MARCA = new RegExp(
  `(?<![${L}])(?:JP|Pelisser|Juliana|Sempre\\s+Sorrindo|jpclinicaodontologica)(?![${L}])`,
  "iu",
);

export const tipoDaPergunta = (pergunta: string): TipoConsulta =>
  MARCA.test(pergunta) ? "marca" : "descoberta";

/** Perguntas cujo texto nomeia um lugar: só nelas declaramos localização. */
const LUGAR = new RegExp(
  `(?<![${L}])(?:Freguesia do Ó|Vila Bruna|Pirituba|Cachoeirinha|Edgar Facó|Brasilândia|Onde fica|perto|chegar)(?![${L}])`,
  "iu",
);

export const perguntaLocalizada = (pergunta: string): boolean => LUGAR.test(pergunta);
