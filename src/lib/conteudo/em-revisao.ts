/**
 * TEXTOS CLÍNICOS EM REVISÃO — redigidos, ainda sem aprovação registrada.
 *
 * Ficam fora de rascunhos.ts de propósito: nada do site importa este arquivo,
 * então o texto não entra no JavaScript público enquanto não for aprovado
 * (rascunhos.ts vai para o cliente junto com artigos.ts).
 *
 * Para publicar um deles: a revisora aprova a versão (`node
 * scripts/exportar-rascunhos.mjs` mostra a versão de cada texto), o texto é
 * MOVIDO daqui para RASCUNHOS e a linha de aprovação entra em aprovacoes.ts.
 * Mover não muda a versão. O teste de artigos falha se um texto daqui tiver
 * aprovação vigente sem ter sido movido.
 *
 * Sem preço, sem promessa de resultado (Res. CFO 196/2019).
 * Sem imports com "@/" para o script de exportação ler direto pelo Node.
 */
import type { Rascunho } from "./rascunhos";

// Vazio desde 04/12/2026: os oito textos aprovados pela RT foram movidos para
// rascunhos.ts e, no mesmo dia, o do clareamento também, depois que o Felipe
// informou no chat que as respostas da clínica foram aprovadas. Texto novo
// entra aqui até a revisora aprovar a versão.
export const EM_REVISAO: readonly Rascunho[] = [];
