import type { LinkContextual } from "@/lib/conteudo/links-contextuais";

export function LinkNoTrecho({
  titulo,
  link,
}: {
  titulo: string;
  link?: LinkContextual | undefined;
}) {
  if (!link || titulo !== link.trecho) return null;
  return (
    <p className="mt-3 text-corpo">
      <a className="link inline-block first-letter:uppercase" href={link.destino}>
        {link.ancora}
      </a>
    </p>
  );
}
