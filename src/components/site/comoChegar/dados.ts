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

/**
 * Bairros próximos e a distância de carro até a clínica (04/12/2026). Medida no
 * OpenStreetMap com o roteador OSRM, de um ponto central de cada bairro até a
 * R. Rio Verde, 1029. É distância de rota, sem trânsito: o tempo de viagem muda
 * com o trânsito e por isso não é publicado.
 */
export const MEDICAO_DISTANCIAS = {
  medidoEm: "2026-12-04",
  medidoEmTexto: "04/12/2026",
  metodo: "OSRM sobre o OpenStreetMap, de carro, sem trânsito",
  destino: CLINICA.local.logradouro,
  /**
   * As coordenadas de partida usadas na medição de 04/12/2026 NÃO foram
   * guardadas; por isso não há script que reproduza o número. Registrar os
   * pontos (e criar scripts/medir-distancias.mjs) é o próximo passo.
   */
  coordenadasDePartida: "não registradas",
} as const;

export const BAIRROS_PROXIMOS = [
  { nome: "Vila Penteado", km: "1,9" },
  { nome: "Freguesia do Ó (Largo da Matriz)", km: "3,0" },
  { nome: "Pirituba (estação da CPTM)", km: "3,8" },
  { nome: "Brasilândia", km: "4,0" },
  { nome: "Limão", km: "6,2" },
  { nome: "Cachoeirinha", km: "7,8" },
] as const;

/**
 * Transporte público: a clínica não confirmou linhas, então a página não
 * afirma nenhuma. Leva ao trajeto do Google Maps no modo transporte público e
 * ao site da SPTrans, que é quem mantém as linhas e horários.
 */
export const ROTA_DE_TRANSPORTE_PUBLICO = `${LINK_DA_ROTA}&travelmode=transit`;
export const SITE_DA_SPTRANS = "https://www.sptrans.com.br/";
