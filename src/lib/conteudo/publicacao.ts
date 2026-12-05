/**
 * A REGRA QUE PUBLICA — o cruzamento entre texto e aprovação, sem os textos.
 *
 * Módulo leve: não importa rascunhos.ts. Quem tem UM texto em mãos (a página
 * de um artigo, que baixa só o dela por carregar-artigo.ts) aplica a mesma
 * regra que `ARTIGOS` (artigos.ts) aplica à lista inteira: só vai ao ar o
 * texto cuja versão atual tem aprovação registrada em aprovacoes.ts.
 *
 * Sem imports com "@/" para os scripts lerem direto pelo Node.
 */
import type { Artigo } from "./artigos";
import { APROVACOES, type Aprovacao } from "./aprovacoes";
import type { Rascunho } from "./rascunhos";
import { versaoDoTexto } from "./versao";

/**
 * Aprovação cuja versão confere com o texto ATUAL do rascunho, ou nada.
 * Linhas antigas do registro (versões anteriores) não publicam o texto novo.
 */
export function aprovacaoVigente(
  r: Rascunho,
  aprovacoes: readonly Aprovacao[] = APROVACOES,
): Aprovacao | undefined {
  const versao = versaoDoTexto(r);
  return aprovacoes
    .filter((a) => a.slug === r.slug && a.versao === versao)
    .sort((a, b) => b.aprovadoEm.localeCompare(a.aprovadoEm))[0];
}

/**
 * O artigo publicado a partir de um texto, ou nada se a versão atual não tem
 * aprovação. O texto foi redigido pela clínica; por isso não há `autor`
 * pessoa — a autoria é da organização e a dentista que aprovou consta como
 * revisora.
 */
export function publicarTexto(
  r: Rascunho,
  aprovacoes: readonly Aprovacao[] = APROVACOES,
): Artigo | undefined {
  const ap = aprovacaoVigente(r, aprovacoes);
  if (ap === undefined) return undefined;
  return {
    ...r,
    revisor: ap.revisor,
    ...(ap.externa ? { revisorExterno: { nome: ap.revisor, registro: ap.registro } } : {}),
    publicadoEm: ap.publicadoEm,
    revisadoEm: ap.aprovadoEm,
  };
}

/** A mesma regra para uma lista: só o que tem aprovação da versão atual. */
export function artigosPublicaveis(
  rascunhos: readonly Rascunho[],
  aprovacoes: readonly Aprovacao[] = APROVACOES,
): Artigo[] {
  return rascunhos.flatMap((r) => {
    const a = publicarTexto(r, aprovacoes);
    return a === undefined ? [] : [a];
  });
}
