/**
 * TEXTOS CLÍNICOS EM REVISÃO — redigidos, ainda sem aprovação registrada.
 *
 * Ficam fora de textos/ de propósito: nada do site importa este arquivo,
 * então o texto não entra no JavaScript público enquanto não for aprovado
 * (cada arquivo de textos/ vira um pacote que o navegador pode baixar).
 *
 * Para publicar um deles: a revisora aprova a versão (`node
 * scripts/exportar-rascunhos.mjs` mostra a versão de cada texto), o texto é
 * MOVIDO daqui para textos/<slug>.ts, entra na lista de rascunhos.ts e a
 * linha de aprovação entra em aprovacoes.ts. Mover não muda a versão. O teste
 * de artigos falha se um texto daqui tiver aprovação vigente sem ter sido
 * movido.
 *
 * Sem preço, sem promessa de resultado (Res. CFO 196/2019).
 * Sem imports com "@/" para o script de exportação ler direto pelo Node.
 *
 * Vazio desde 05/12/2026: os cinco temas do lote de 04/12 (trilha K, AEO-03)
 * foram aprovados pela responsável técnica e estão em textos/. Fontes:
 * docs/conteudo/FONTES-DOS-RASCUNHOS.md.
 */
import type { Rascunho } from "./rascunhos";

export const EM_REVISAO: readonly Rascunho[] = [];
