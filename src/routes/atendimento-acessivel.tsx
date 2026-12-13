import { headDoGuia } from "@/lib/conteudo/cabecalho-guia";
import { createFileRoute } from "@tanstack/react-router";

import { PaginaDeGuia } from "@/components/site/conteudo/Guia";
import { carregarGuia } from "@/lib/conteudo/obter-conteudo";

export const Route = createFileRoute("/atendimento-acessivel")({
  loader: () => carregarGuia("/atendimento-acessivel"),
  head: ({ loaderData }) => (loaderData ? headDoGuia(loaderData.caminho, loaderData.conteudo) : {}),
  component: Guia,
});

function Guia() {
  const { caminho, conteudo } = Route.useLoaderData();
  return <PaginaDeGuia caminho={caminho} conteudo={conteudo} />;
}
