import { headDoGuia } from "@/lib/conteudo/cabecalho-guia";
import { createFileRoute } from "@tanstack/react-router";

import { PaginaDeGuia } from "@/components/site/conteudo/Guia";
import { carregarGuia } from "@/lib/conteudo/obter-conteudo";

export const Route = createFileRoute("/primeira-consulta")({
  loader: () => carregarGuia("/primeira-consulta"),
  head: ({ loaderData }) => (loaderData ? headDoGuia(loaderData.caminho, loaderData.conteudo) : {}),
  component: Guia,
});

function Guia() {
  const { caminho, conteudo } = Route.useLoaderData();
  return <PaginaDeGuia caminho={caminho} conteudo={conteudo} />;
}
