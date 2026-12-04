import consultorioVerticalImg from "@/assets/consultorio-implantes-2.webp";
import consultorioWideImg from "@/assets/consultorio-wide.webp";
import esterilizacaoImg from "@/assets/esterilizacao.webp";
import equipamentoImg from "@/assets/equipamento.webp";
import escritorioImg from "@/assets/escritorio.webp";
import escritorioFullImg from "@/assets/escritorio-completa.webp";
import recepcaoImg from "@/assets/recepcao.webp";
import recepcaoFullImg from "@/assets/recepcao-completa.webp";
import cantinhoCafeImg from "@/assets/cantinho-cafe.webp";
import cantinhoCafeFullImg from "@/assets/cantinho-cafe-completa.webp";
import consultorioJanelaImg from "@/assets/consultorio-janela.webp";
import consultorioJanelaFullImg from "@/assets/consultorio-janela-completa.webp";
import entradaClinicaImg from "@/assets/entrada-clinica.webp";
import entradaClinicaFullImg from "@/assets/entrada-clinica-completa.webp";
import consultorioBancadaImg from "@/assets/consultorio-bancada.webp";
import consultorioBancadaFullImg from "@/assets/consultorio-bancada-completa.webp";
import consultorioCadeiraLilasImg from "@/assets/consultorio-cadeira-lilas.webp";
import consultorioCadeiraLilasFullImg from "@/assets/consultorio-cadeira-lilas-completa.webp";
// Variantes menores das fotos da grade (PERF-07, 12/2026), geradas a partir
// dos mesmos arquivos, sem recorte nem retoque: só redimensionadas.
import consultorioWide480 from "@/assets/galeria/consultorio-wide-480.webp";
import consultorioWide800 from "@/assets/galeria/consultorio-wide-800.webp";
import consultorioVertical480 from "@/assets/galeria/consultorio-implantes-2-480.webp";
import consultorioVertical800 from "@/assets/galeria/consultorio-implantes-2-800.webp";
import esterilizacao480 from "@/assets/galeria/esterilizacao-480.webp";
import esterilizacao800 from "@/assets/galeria/esterilizacao-800.webp";
import equipamento480 from "@/assets/galeria/equipamento-480.webp";
import equipamento800 from "@/assets/galeria/equipamento-800.webp";
import recepcao480 from "@/assets/galeria/recepcao-480.webp";
import escritorio480 from "@/assets/galeria/escritorio-480.webp";
import cantinhoCafe480 from "@/assets/galeria/cantinho-cafe-480.webp";
import cantinhoCafe800 from "@/assets/galeria/cantinho-cafe-800.webp";
import consultorioJanela480 from "@/assets/galeria/consultorio-janela-480.webp";
import entradaClinica480 from "@/assets/galeria/entrada-clinica-480.webp";
import consultorioBancada480 from "@/assets/galeria/consultorio-bancada-480.webp";
import consultorioCadeiraLilas480 from "@/assets/galeria/consultorio-cadeira-lilas-480.webp";

/**
 * `src` é a versão que aparece na grade: as fotos vindas do Instagram entram
 * ali já recortadas para fora da moldura decorativa, senão o logo e o rótulo
 * impressos nelas brigam com os do site.
 *
 * `full` é o post original, inteiro, que abre ao clicar. Só as fotos que têm
 * uma versão diferente da exibida declaram o campo; nas demais o clique abre
 * a mesma imagem.
 */
export type EspacoFoto = {
  src: string;
  full?: string;
  title: string;
  /** Dimensões reais de `src`: o atributo width/height não pode mentir para o navegador. */
  largura: number;
  altura: number;
  /**
   * O lugar da foto na grade (bento): `grande` ocupa 2x2 e `alto` 1x2. Sem o
   * campo, é um ladrilho. Quem manda nas posições é o CSS (estrutura.css).
   */
  forma?: "grande" | "alto";
  /** Versão própria para o ladrilho `alto` (vertical), quando `src` é paisagem. */
  capa?: { src: string; largura: number; altura: number };
  /**
   * Versões menores de `src` (ou da capa), em ordem crescente de largura. Os
   * ladrilhos têm ~190 px no celular e as fotos 665–1500 px: sem isto cada
   * uma baixava 35–85 KB para uma célula pequena (PERF-07, 12/2026).
   */
  menores?: readonly (readonly [src: string, largura: number])[];
};

/** O `srcset` do ladrilho: as versões menores e o próprio arquivo, com a largura real. */
export function conjuntoDeFontes(
  src: string,
  largura: number,
  menores: EspacoFoto["menores"] = [],
): string {
  return [...menores, [src, largura] as const].map(([u, w]) => `${u} ${String(w)}w`).join(", ");
}

/**
 * Largura do ladrilho na tela, para o navegador escolher a versão. O `grande`
 * pede mais que a coluna porque a foto cobre (object-fit) um ladrilho mais
 * baixo que ela — a largura exibida passa da largura da caixa.
 */
export function tamanhosDoLadrilho(forma: EspacoFoto["forma"]): string {
  if (forma === "grande") return "(min-width: 1024px) 50vw, 100vw";
  if (forma === "alto") return "(min-width: 1024px) 25vw, 60vw";
  return "(min-width: 1024px) 25vw, 50vw";
}

/*
 * FORA DA GALERIA, de propósito: a foto "sala de espera — ortodontia" é um
 * banner de divulgação (rostos de crianças e lista de aparelhos, com
 * Invisalign e Esmeralda). Numa galeria de estrutura ela lê como publicidade
 * de procedimento com imagem de menores, que a Res. CFO 196 e a autorização
 * das famílias tornam um risco desnecessário. O arquivo continua em
 * src/assets; voltar com ela exige confirmar isso com a clínica.
 */

export const GALLERY: EspacoFoto[] = [
  {
    src: consultorioWideImg,
    largura: 1500,
    altura: 800,
    menores: [
      [consultorioWide480, 480],
      [consultorioWide800, 800],
    ],
    title: "Consultório principal",
    forma: "grande",
  },
  {
    // Vertical, inteira no ladrilho alto. A fachada saiu daqui em 06/11/2026:
    // ela já aparece na história e no atendimento, e esta seção é a clínica
    // por dentro.
    src: consultorioVerticalImg,
    largura: 1200,
    altura: 1500,
    title: "Sala de atendimento",
    forma: "alto",
    capa: { src: consultorioVerticalImg, largura: 1200, altura: 1500 },
    menores: [
      [consultorioVertical480, 480],
      [consultorioVertical800, 800],
    ],
  },
  {
    src: esterilizacaoImg,
    largura: 1200,
    altura: 967,
    title: "Esterilização",
    menores: [
      [esterilizacao480, 480],
      [esterilizacao800, 800],
    ],
  },
  {
    src: equipamentoImg,
    largura: 1200,
    altura: 967,
    title: "Equipamentos",
    menores: [
      [equipamento480, 480],
      [equipamento800, 800],
    ],
  },
  {
    src: recepcaoImg,
    full: recepcaoFullImg,
    largura: 665,
    altura: 480,
    title: "Recepção",
    menores: [[recepcao480, 480]],
  },
  {
    src: escritorioImg,
    full: escritorioFullImg,
    largura: 665,
    altura: 480,
    title: "Escritório",
    menores: [[escritorio480, 480]],
  },
  {
    // Foto atual do cantinho (06/11/2026). Na grade vai o recorte do letreiro e
    // da mesa; o clique abre a foto inteira, com Missão, Visão e Valores.
    src: cantinhoCafeImg,
    full: cantinhoCafeFullImg,
    largura: 1200,
    altura: 900,
    title: "Cantinho do café",
    forma: "grande",
    menores: [
      [cantinhoCafe480, 480],
      [cantinhoCafe800, 800],
    ],
  },
  {
    src: consultorioJanelaImg,
    full: consultorioJanelaFullImg,
    largura: 665,
    altura: 480,
    title: "Consultório com luz natural",
    menores: [[consultorioJanela480, 480]],
  },
  {
    src: entradaClinicaImg,
    full: entradaClinicaFullImg,
    largura: 665,
    altura: 480,
    title: "Entrada da clínica",
    menores: [[entradaClinica480, 480]],
  },
  {
    src: consultorioBancadaImg,
    full: consultorioBancadaFullImg,
    largura: 665,
    altura: 480,
    title: "Consultório — bancada de trabalho",
    menores: [[consultorioBancada480, 480]],
  },
  {
    src: consultorioCadeiraLilasImg,
    full: consultorioCadeiraLilasFullImg,
    largura: 665,
    altura: 480,
    title: "Consultório — outra sala",
    menores: [[consultorioCadeiraLilas480, 480]],
  },
];
