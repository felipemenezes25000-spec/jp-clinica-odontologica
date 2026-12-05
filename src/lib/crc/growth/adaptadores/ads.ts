/**
 * Google Ads: gasto e conversões da conta. Sem credencial hoje — e a conta
 * está SUSPENSA por verificação do anunciante (PENDENCIAS-EXTERNAS). Enquanto
 * isso, o gasto vem do lançamento manual mensal do CRC (`crc_ad_spend`).
 */
import { criarAdaptadorExterno, type DefinicaoExterna } from "./externo";

export const DEFINICAO_ADS: DefinicaoExterna = {
  fonte: "ads",
  versaoMetrica: "ads-v1",
  responsavel: "Felipe (conta de anúncios suspensa: concluir a verificação do anunciante)",
  proximoPasso:
    "Concluir a verificação do anunciante pelo fluxo oficial; depois configurar GOOGLE_ADS_DEVELOPER_TOKEN, GOOGLE_ADS_CUSTOMER_ID e GOOGLE_ADS_REFRESH_TOKEN no servidor. Até lá, lançar o gasto do mês em Gestão > Investimento.",
  variaveis: ["GOOGLE_ADS_DEVELOPER_TOKEN", "GOOGLE_ADS_CUSTOMER_ID", "GOOGLE_ADS_REFRESH_TOKEN"],
};

export const adaptadorAds = (leitor?: DefinicaoExterna["leitor"]) =>
  criarAdaptadorExterno(leitor === undefined ? DEFINICAO_ADS : { ...DEFINICAO_ADS, leitor });
