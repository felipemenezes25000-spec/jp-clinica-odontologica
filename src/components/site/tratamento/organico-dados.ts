import type { ItemDaTrilha } from "@/components/site/conteudo/Trilha";
import { NOME_DO_HUB } from "@/lib/dadosEstruturados";
import { TRATAMENTOS, type Tratamento } from "@/lib/jp";
import { RELACIONADOS } from "./midia";

/**
 * Os itens da trilha de um tratamento. Os NOMES são os do BreadcrumbList que
 * `dadosEstruturadosDoTratamento` emite ("Início", "Tratamentos" e o título do
 * tratamento): marcação e tela dizem a mesma coisa.
 */
export function itensDaTrilhaDoTratamento(tratamento: Tratamento): ItemDaTrilha[] {
  return [
    { nome: "Início", href: "/" },
    { nome: NOME_DO_HUB, href: "/tratamentos" },
    { nome: tratamento.titulo },
  ];
}

/** Até três outros tratamentos, na ordem curada de `RELACIONADOS`. */
export function outrosDoTratamento(slug: string): Tratamento[] {
  return (RELACIONADOS[slug] ?? [])
    .map((relacionado) => TRATAMENTOS.find((item) => item.slug === relacionado))
    .filter((item): item is Tratamento => Boolean(item))
    .slice(0, 3);
}
