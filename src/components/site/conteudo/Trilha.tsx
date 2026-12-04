/**
 * A trilha visível (breadcrumb) — o MESMO componente no artigo, na página de
 * tratamento e nas landings em modo orgânico.
 *
 * Regras que o leitor de tela e o buscador cobram:
 *  - o separador é decoração: `aria-hidden`, para ninguém ouvir "maior que";
 *  - `aria-current="page"` fica no ÚLTIMO item, e num elemento DENTRO do `<li>`
 *    (em `<li>` parte dos leitores ignora o atributo);
 *  - os nomes são exatamente os do BreadcrumbList do JSON-LD de cada página:
 *    quem monta a lista de itens a tira da mesma fonte do JSON-LD;
 *  - o último item pode ser uma pergunta inteira: `break-words` evita que ela
 *    estoure a linha em 320px.
 */
export type ItemDaTrilha = { nome: string; href?: string };

export function Trilha({
  itens,
  className = "",
}: {
  itens: readonly ItemDaTrilha[];
  className?: string;
}) {
  return (
    <nav aria-label="Trilha" className={`text-pequeno text-tinta-suave ${className}`.trim()}>
      <ol className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        {itens.map((item, i) => {
          const ultimo = i === itens.length - 1;
          return (
            <li key={item.nome} className="min-w-0 break-words">
              {ultimo || item.href === undefined ? (
                <span aria-current={ultimo ? "page" : undefined}>{item.nome}</span>
              ) : (
                <a href={item.href} className="link">
                  {item.nome}
                </a>
              )}
              {!ultimo && (
                <span aria-hidden="true" className="ml-2">
                  ›
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
