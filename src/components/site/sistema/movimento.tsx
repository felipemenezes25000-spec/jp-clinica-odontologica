import { useEffect } from "react";

export function Movimento() {
  useEffect(() => {
    let ativo = true;
    let parar: (() => void) | undefined;
    // Os efeitos entram depois da hidratação. Links, menu e conteúdo não dependem deles.
    void import("./motor-de-movimento")
      .then(({ iniciarMovimento }) => {
        if (ativo) parar = iniciarMovimento();
      })
      .catch(() => {});
    return () => {
      ativo = false;
      parar?.();
    };
  }, []);

  return null;
}
