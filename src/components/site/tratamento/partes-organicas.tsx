import { Footer } from "@/components/site/Footer";
import { BlocosOrganicos, TrilhaDoTratamento } from "./Organico";

/**
 * As peças do modo orgânico das landings premium, prontas para as props
 * `organico` de `PaginaImplanteAds` e `PaginaClareamentoAds`: a trilha no topo, os
 * blocos antes do fim da `main` e o rodapé completo do site no lugar do enxuto.
 */
export function partesOrganicas(slug: string) {
  return {
    trilha: <TrilhaDoTratamento slug={slug} className="mb-3" />,
    extras: <BlocosOrganicos slug={slug} />,
    rodape: <Footer />,
  };
}
