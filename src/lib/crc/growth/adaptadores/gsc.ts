/** Google Search Console: cliques, impressões e posição do site. Sem credencial hoje. */
import { criarAdaptadorExterno, type DefinicaoExterna } from "./externo";

export const DEFINICAO_GSC: DefinicaoExterna = {
  fonte: "gsc",
  versaoMetrica: "gsc-v1",
  responsavel: "Felipe (acesso à conta Google do Search Console)",
  proximoPasso:
    "Criar uma conta de serviço com acesso de leitura à propriedade e configurar GSC_CLIENT_EMAIL, GSC_PRIVATE_KEY e GSC_SITE_URL no servidor.",
  variaveis: ["GSC_CLIENT_EMAIL", "GSC_PRIVATE_KEY", "GSC_SITE_URL"],
};

export const adaptadorGsc = (leitor?: DefinicaoExterna["leitor"]) =>
  criarAdaptadorExterno(leitor === undefined ? DEFINICAO_GSC : { ...DEFINICAO_GSC, leitor });
