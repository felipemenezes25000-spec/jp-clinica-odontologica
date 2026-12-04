import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

/** Telas de trabalho (portal de RH e CRC): trocar de aba não é trocar de página. */
const TELA_DE_TRABALHO = /^\/(rh|crc)(\/|$)/;

/**
 * Sem react-query desde 12/2026: nenhuma rota (site, CRC ou RH) usava
 * useQuery/useMutation, e o QueryClient + Provider iam no pedaço de entrada de
 * todas as páginas. Se o CRC precisar, ele entra no layout do CRC, não aqui.
 */
export const getRouter = () => {
  let primeiraRenderizacao = true;
  const router = createRouter({
    routeTree,
    // Restauração de rolagem em toda troca de rota, MENOS na primeira
    // renderização (a hidratação): sem posição salva, o TanStack rola para o
    // topo, e quem já tinha rolado a página do SSR antes do JS chegar era
    // puxado de volta. Recarga e "voltar" seguem restaurados pelo script
    // inline do próprio TanStack, que roda antes da hidratação. No servidor a
    // mesma função decide se esse script sai no HTML: lá é sempre sim.
    scrollRestoration: () => {
      if (typeof window === "undefined") return true;
      if (primeiraRenderizacao) {
        primeiraRenderizacao = false;
        return false;
      }
      return true;
    },
    // Troca de rota com View Transition: a página velha sai, a nova sobe, e o
    // cabeçalho (view-transition-name: cabecalho) fica parado entre as duas.
    // O CSS da transição e a versão sem movimento estão no fim de styles.css.
    // Só quando o caminho muda: filtro, aba e busca mexem só na query e não
    // podem esmaecer a página inteira, e as telas de trabalho trocam seco.
    defaultViewTransition: {
      types: ({ fromLocation, toLocation, pathChanged }) => {
        if (!pathChanged) return false;
        if (TELA_DE_TRABALHO.test(toLocation.pathname)) return false;
        if (fromLocation && TELA_DE_TRABALHO.test(fromLocation.pathname)) return false;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
        return ["pagina"];
      },
    },
    defaultPreloadStaleTime: 0,
  });

  return router;
};
