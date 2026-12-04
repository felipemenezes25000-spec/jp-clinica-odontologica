import { useState, type CSSProperties, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";

import "./ui.css";

/**
 * Faixa que corre sozinha, em laço — para a fileira de convênios.
 *
 * O conteúdo aparece duas vezes lado a lado e a trilha anda metade da largura:
 * quando a cópia chega onde o original começou, a animação recomeça sem
 * emenda. A cópia é `inert` e `aria-hidden`: o leitor de tela e o Tab passam
 * por cada item uma vez só. Para no hover e com o foco dentro; com "reduzir
 * movimento" vira uma fileira parada que quebra linha.
 *
 * BOTÃO DE PAUSA (WCAG 2.2.2): movimento que dura mais de 5 s precisa de um
 * controle. Hover e foco não servem no celular (não há hover), então há um
 * botão que congela a trilha de vez. Com "reduzir movimento" a faixa já é
 * estática e o botão some (CSS), o que mantém o HTML do servidor igual.
 */
export function FaixaRolante({
  children,
  duracao = 40,
  className = "",
  rotulo,
  controle = true,
}: {
  children: ReactNode;
  /** Segundos para uma volta inteira. */
  duracao?: number;
  className?: string;
  rotulo?: string;
  /** Mostra o botão Pausar/Reproduzir. Ligado por padrão. */
  controle?: boolean;
}) {
  const [pausada, setPausada] = useState(false);

  return (
    <div className="faixa-rolante-caixa" data-pausada={pausada ? "" : undefined}>
      <div
        className={`faixa-rolante ${className}`}
        style={{ "--duracao": `${String(duracao)}s` } as CSSProperties}
        role={rotulo ? "region" : undefined}
        aria-label={rotulo}
      >
        <div className="faixa-rolante-trilho">
          <div className="faixa-rolante-grupo">{children}</div>
          <div className="faixa-rolante-grupo" aria-hidden="true" inert>
            {children}
          </div>
        </div>
      </div>
      {controle && (
        <button
          type="button"
          className="faixa-rolante-pausa"
          aria-label={pausada ? "Retomar rolagem automática" : "Pausar rolagem automática"}
          onClick={() => setPausada((p) => !p)}
        >
          {pausada ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
