/** Perfil da Empresa no Google (Business Profile Performance): ligações, rotas, cliques. Sem credencial hoje. */
import { criarAdaptadorExterno, type DefinicaoExterna } from "./externo";

export const DEFINICAO_GBP: DefinicaoExterna = {
  fonte: "gbp",
  versaoMetrica: "gbp-v1",
  responsavel: "Felipe (a API de Performance exige aprovação do Google)",
  proximoPasso:
    "Pedir acesso à API Business Profile Performance e configurar GBP_LOCATION_ID, GBP_CLIENT_ID, GBP_CLIENT_SECRET e GBP_REFRESH_TOKEN no servidor.",
  variaveis: ["GBP_LOCATION_ID", "GBP_CLIENT_ID", "GBP_CLIENT_SECRET", "GBP_REFRESH_TOKEN"],
};

export const adaptadorGbp = (leitor?: DefinicaoExterna["leitor"]) =>
  criarAdaptadorExterno(leitor === undefined ? DEFINICAO_GBP : { ...DEFINICAO_GBP, leitor });
