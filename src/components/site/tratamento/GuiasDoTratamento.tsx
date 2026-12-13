import type { LinkDeLeitura } from "@/lib/conteudo/links-de-leitura";

export function GuiasDoTratamento({
  titulo,
  guias,
}: {
  titulo: string;
  guias: readonly LinkDeLeitura[];
}) {
  return (
    <section className="secao-curta" aria-labelledby="guias-do-tratamento">
      <div className="quadro">
        <h2 id="guias-do-tratamento" className="text-titulo max-w-[40rem]">
          Guias de {titulo.toLowerCase()}
        </h2>
        <ul className="mt-[var(--ritmo-2)] grid gap-4 md:grid-cols-2">
          {guias.map(({ caminho, titulo }) => (
            <li key={caminho} className="cartao p-5">
              <a href={caminho} className="link text-frase">
                {titulo}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
