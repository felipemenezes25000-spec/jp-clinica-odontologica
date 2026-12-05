/**
 * TEXTOS CLÍNICOS JÁ APROVADOS ao menos uma vez (publicados ou fora do ar
 * por terem mudado depois da aprovação).
 *
 * Cada texto mora no próprio arquivo, em textos/<slug>.ts. Assim a página de
 * um artigo baixa só o texto dele (carregar-artigo.ts, por import()), e não o
 * de todos. Esta lista junta os arquivos para o servidor, o sitemap, o
 * llms.txt, os scripts e os testes; o JavaScript das páginas não a importa.
 * Texto NOVO, ainda sem aprovação, fica em em-revisao.ts e só ganha arquivo
 * em textos/ junto com a linha de aprovação.
 *
 * ESTAR AQUI NÃO PUBLICA NADA. Só vai ao ar o texto cuja VERSÃO (versao.ts)
 * tem uma aprovação registrada em aprovacoes.ts — é `ARTIGOS` (artigos.ts)
 * que cruza os dois. A ordem desta lista é a ordem do índice /conteudo.
 *
 * Mudar qualquer frase de um texto já publicado muda a versão: o artigo sai do
 * ar até nova aprovação, e o teste de artigos avisa antes do deploy.
 * Sem preço, sem promessa de resultado (Res. CFO 196/2019).
 *
 * Sem imports com "@/" e com a extensão .ts para o script de exportação ler
 * direto pelo Node.
 */
import type { Artigo } from "./artigos";
import tratamentoDeCanal from "./textos/tratamento-de-canal.ts";
import gengivaSangrando from "./textos/gengiva-sangrando.ts";
import sisoPrecisaExtrair from "./textos/siso-precisa-extrair.ts";
import dentaduraOuProtocolo from "./textos/dentadura-ou-protocolo.ts";
import dorNaMandibulaDtm from "./textos/dor-na-mandibula-dtm.ts";
import dorDeDenteANoite from "./textos/dor-de-dente-a-noite.ts";
import mauHalitoGengiva from "./textos/mau-halito-gengiva.ts";
import rangerOsDentesBruxismo from "./textos/ranger-os-dentes-bruxismo.ts";
import bocaSecaCarie from "./textos/boca-seca-carie.ts";
import gestanteNoDentista from "./textos/gestante-no-dentista.ts";
import carieNoDenteDeLeite from "./textos/carie-no-dente-de-leite.ts";
import quantoCustaImplanteDentario from "./textos/quanto-custa-implante-dentario.ts";
import comoSaberSeUmDentistaEBom from "./textos/como-saber-se-um-dentista-e-bom.ts";
import clareamentoCaseiroOuNoConsultorio from "./textos/clareamento-caseiro-ou-no-consultorio.ts";
import implanteDentarioComoFuncionaEDor from "./textos/implante-dentario-como-funciona-e-dor.ts";
import cuidadosDepoisDoImplanteDentario from "./textos/cuidados-depois-do-implante-dentario.ts";
import denteSensivelAoGelado from "./textos/dente-sensivel-ao-gelado.ts";
import denteAmareladoEClareamento from "./textos/dente-amarelado-e-clareamento.ts";
import retracaoGengivalTemTratamento from "./textos/retracao-gengival-tem-tratamento.ts";

export type Rascunho = Omit<
  Artigo,
  "autor" | "revisor" | "revisorExterno" | "publicadoEm" | "revisadoEm"
>;

export const RASCUNHOS: readonly Rascunho[] = [
  tratamentoDeCanal,
  gengivaSangrando,
  sisoPrecisaExtrair,
  dentaduraOuProtocolo,
  dorNaMandibulaDtm,
  dorDeDenteANoite,
  mauHalitoGengiva,
  rangerOsDentesBruxismo,
  bocaSecaCarie,
  gestanteNoDentista,
  carieNoDenteDeLeite,
  quantoCustaImplanteDentario,
  comoSaberSeUmDentistaEBom,
  clareamentoCaseiroOuNoConsultorio,
  implanteDentarioComoFuncionaEDor,
  cuidadosDepoisDoImplanteDentario,
  denteSensivelAoGelado,
  denteAmareladoEClareamento,
  retracaoGengivalTemTratamento,
  // Texto novo NÃO entra aqui: vai para em-revisao.ts até ser aprovado.
];
