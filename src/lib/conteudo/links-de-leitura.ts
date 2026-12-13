import type { ConteudoPublicado } from "../biblioteca-descoberta";
import { TRATAMENTOS } from "../jp";
import { DESTINOS_COMPLEMENTARES_PUBLICADOS } from "./destinos-complementares";
import { CAMINHO_DO_TRATAMENTO_COM_ALINHADORES } from "./indice-de-alinhadores";
import { TRATAMENTOS_COM_GUIAS } from "./indice-de-guias-de-tratamentos";
import { GUIAS_CLINICOS_PUBLICADOS } from "./indice-de-guias-clinicos";
import { GRUPOS_DE_GUIAS } from "./temas-de-guias";

export type LinkDeLeitura = { caminho: string; titulo: string };
export type ConteudoComLinksDeLeitura = ConteudoPublicado & {
  linksDeLeitura?: LinkDeLeitura[];
  guiasDoTratamento?: { titulo: string; destinos: LinkDeLeitura[] };
  temasDosGuias?: LinkDeLeitura[];
};

const outrosTratamentos: Record<string, readonly string[]> = {
  periodontia: ["limpeza-profilaxia", "clinica-geral", "implantes-dentarios"],
  endodontia: ["restauracoes", "clinica-geral", "proteses-dentarias"],
  "clinica-geral": ["limpeza-profilaxia", "restauracoes", "periodontia"],
  facetas: ["clareamento-dental", "restauracoes", "clinica-geral"],
  "alinhadores-transparentes": ["limpeza-profilaxia", "clinica-geral", "ortodontia"],
  "odontologia-do-esporte": ["clinica-geral", "restauracoes", "ortodontia"],
  dtm: ["clinica-geral", "ortodontia", "proteses-dentarias"],
  "atendimento-a-idosos": ["proteses-dentarias", "periodontia", "clinica-geral"],
};

const tratamentosPublicados = new Map<string, string>([
  ...TRATAMENTOS.map((t) => [t.slug, t.titulo] as const),
  ...DESTINOS_COMPLEMENTARES_PUBLICADOS.filter((d) => d.caminho.startsWith("/tratamentos/")).map(
    (d) => [d.caminho.slice("/tratamentos/".length), d.titulo] as const,
  ),
]);

export function linksDeLeitura(caminho: string): LinkDeLeitura[] {
  if (caminho.startsWith("/tratamentos/")) {
    const slug = caminho.slice("/tratamentos/".length);
    const slugs = outrosTratamentos[slug] ?? [
      "clinica-geral",
      "limpeza-profilaxia",
      "restauracoes",
    ];
    return slugs
      .filter((vizinho) => vizinho !== slug)
      .flatMap((vizinho) => {
        const titulo = tratamentosPublicados.get(vizinho);
        return titulo ? [{ caminho: `/tratamentos/${vizinho}`, titulo }] : [];
      });
  }
  if (!caminho.startsWith("/conteudo/")) return [];
  const guiaClinico = GUIAS_CLINICOS_PUBLICADOS.find((guia) => guia.caminho === caminho);
  const grupo = GRUPOS_DE_GUIAS.find((g) => g.destinos.some((d) => d.caminho === caminho));
  const destinos = guiaClinico
    ? GUIAS_CLINICOS_PUBLICADOS.filter((guia) => guia.tema.caminho === guiaClinico.tema.caminho)
    : grupo?.destinos;
  if (!destinos) return [];
  const posicao = destinos.findIndex((d) => d.caminho === caminho);
  // Os guias vizinhos pertencem à mesma seção do índice. Nas pontas, usamos
  // os dois próximos (ou os dois anteriores) para manter a navegação temática.
  const inicio = Math.max(0, Math.min(posicao - 1, destinos.length - 3));
  const vizinhos = destinos
    .slice(inicio, inicio + 3)
    .filter((d) => d.caminho !== caminho)
    .map((d) => ({ caminho: d.caminho, titulo: d.titulo }));
  if (guiaClinico) return [guiaClinico.tema, ...vizinhos];
  const tratamento = TRATAMENTOS_COM_GUIAS.find(({ slug }) => slug === grupo?.id);
  if (tratamento)
    return [
      { caminho: `/tratamentos/${tratamento.slug}`, titulo: `${tratamento.titulo} na JP` },
      ...vizinhos,
    ];
  if (grupo?.id === "alinhadores")
    return [
      {
        caminho: CAMINHO_DO_TRATAMENTO_COM_ALINHADORES,
        titulo: "Avaliação para alinhadores na JP",
      },
      ...vizinhos,
    ];
  return vizinhos;
}
