/** Google Analytics 4 (Data API): sessões e eventos generate_lead. Sem credencial hoje. */
import { criarAdaptadorExterno, type DefinicaoExterna } from "./externo";

export const DEFINICAO_GA4: DefinicaoExterna = {
  fonte: "ga4",
  versaoMetrica: "ga4-v1",
  responsavel: "Felipe (acesso à propriedade GA4 do site)",
  proximoPasso:
    "Dar acesso de leitura da propriedade a uma conta de serviço e configurar GA4_PROPERTY_ID, GA4_CLIENT_EMAIL e GA4_PRIVATE_KEY no servidor.",
  variaveis: ["GA4_PROPERTY_ID", "GA4_CLIENT_EMAIL", "GA4_PRIVATE_KEY"],
};

export const adaptadorGa4 = (leitor?: DefinicaoExterna["leitor"]) =>
  criarAdaptadorExterno(leitor === undefined ? DEFINICAO_GA4 : { ...DEFINICAO_GA4, leitor });
