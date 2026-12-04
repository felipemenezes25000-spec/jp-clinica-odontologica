import { CLINICA, HISTORIA } from "@/lib/jp";

/**
 * Textos de /como-chegar que dependem só de jp.ts. Ficam fora do componente
 * para o teste conferi-los sem renderizar e para a mesma frase de regiões
 * poder ser reutilizada onde fizer sentido.
 */

/** "A, B e C" — lista em português, sem vírgula antes do "e". */
export function listaNatural(itens: readonly string[]): string {
  if (itens.length <= 1) return itens.join("");
  return `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1] ?? ""}`;
}

/**
 * As regiões atendidas, em frase. Sai de `CLINICA.regioes`, a mesma fonte do
 * `areaServed` do JSON-LD: o que o buscador lê no dado estruturado é o que o
 * visitante lê na página. Fica explícito que o endereço é UM (Vila Bruna), para
 * a menção a Pirituba não ser lida como mudança de endereço.
 */
export function textoDasRegioes(): string {
  return `Atendemos moradores da ${listaNatural(CLINICA.regioes)}. Estamos na ${CLINICA.local.bairro}, região da ${HISTORIA.regiaoAtual}.`;
}

/** Rota até o endereço no Google Maps, aberta no app de mapas do celular. */
export const LINK_DA_ROTA = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(CLINICA.endereco)}`;
