/**
 * Atalho para pular a navegação.
 *
 * Existia só na home. Nas páginas de tratamento, quem navega por teclado
 * atravessava 13 elementos focáveis antes de chegar ao conteúdo — em toda
 * página que abrisse.
 *
 * Fica invisível até receber foco, então não ocupa espaço no layout.
 *
 * Veste o sistema: pílula em acento com letra em tinta (4,96:1), a mesma do
 * botão principal. Aparece só no estado focado — o único que alguém vê.
 */
const PILULA_NO_FOCO =
  "sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-acento focus:px-6 focus:py-3 focus:font-semibold focus:text-tinta";

export function SkipLink({ href = "#conteudo" }: { href?: string }) {
  return (
    <>
      <a href={href} className={PILULA_NO_FOCO}>
        Pular para o conteúdo
      </a>
      {/* A faixa de cookies é o último filho do body: por Tab, a pergunta só
          chegaria no fim da página. Este segundo atalho só existe enquanto
          ela está aberta — o CSS o esconde (display: none, fora da ordem do
          Tab) quando a raiz não tem `data-aviso`, que o AvisoDeCookies põe e
          tira. Por CSS, e não por estado, para o HTML do servidor e o da
          hidratação serem iguais. */}
      <a href="#aviso-cookies" className={`atalho-aviso-cookies ${PILULA_NO_FOCO}`}>
        Ir para o aviso de cookies
      </a>
    </>
  );
}
