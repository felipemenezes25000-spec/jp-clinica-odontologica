import {
  CLINICA,
  COMO_CHEGAR,
  CONVENIOS_SITE,
  CUIDADOS_COMPLEMENTARES,
  EQUIPE,
  FAQ_SITE,
  GESTOR,
  HISTORIA,
  PAGAMENTO,
  RESPONSAVEL_TECNICA,
  SITE_URL,
  TRATAMENTOS,
} from "@/lib/jp";
import { ARTIGOS } from "@/lib/conteudo/artigos";

/**
 * /llms.txt — um resumo em Markdown dos FATOS que o site já publica.
 *
 * Gerado de `jp.ts` a cada pedido, e não escrito à mão em public/: um arquivo
 * estático seria a terceira cópia do telefone e do horário, e a primeira a
 * ficar desatualizada. Nada aqui é novo — tudo também está nas páginas HTML.
 *
 * Não é fator de ranqueamento garantido; é uma porta de entrada barata para
 * agentes que o leem. Sem preço, sem promessa clínica, sem nota de avaliação
 * (o número muda toda semana e a fonte é a ficha do Google).
 */
export function gerarLlmsTxt(): string {
  const l: string[] = [];
  l.push(`# ${CLINICA.nome}`);
  l.push("");
  l.push(
    `> Clínica odontológica na ${CLINICA.local.bairro}, região da ${HISTORIA.regiaoAtual}, ${CLINICA.local.cidade}-${CLINICA.local.uf}. ` +
      `Atende crianças, adultos e idosos desde ${String(HISTORIA.fundacao)} (${String(HISTORIA.anos)} anos). ` +
      `Até ${String(HISTORIA.mudanca)} ficava em ${HISTORIA.regiaoAnterior}; até ${String(HISTORIA.renomeacao)} se chamava "${HISTORIA.nomeAnterior}".`,
  );
  l.push("");
  l.push(
    `Para não confundir com marcas de nome parecido: esta é a clínica de endereço único na ${CLINICA.local.logradouro}, CNPJ ${CLINICA.cnpj}, domínio ${SITE_URL}.`,
  );
  l.push("");
  l.push("## Dados da clínica");
  l.push(`- Endereço: ${CLINICA.endereco}`);
  l.push(`- Telefone: ${CLINICA.telefone}`);
  l.push(`- WhatsApp: ${CLINICA.whatsapp} (${CLINICA.whatsappHref})`);
  l.push(`- Horário: ${CLINICA.horario}`);
  l.push(`- Como chegar: ${COMO_CHEGAR.map((c) => `${c.prefixo} ${c.referencia}`).join("; ")}`);
  l.push(`- Mapa: ${CLINICA.mapsHref}`);
  l.push(`- Regiões atendidas: ${CLINICA.regioes.join(", ")}`);
  l.push(`- Razão social: ${CLINICA.razaoSocial} — CNPJ ${CLINICA.cnpj} — ${CLINICA.inscricaoCro}`);
  l.push(`- Responsável técnica: ${RESPONSAVEL_TECNICA.nome}, ${RESPONSAVEL_TECNICA.registro}`);
  l.push(`- Instagram: ${CLINICA.instagram}`);
  l.push(`- Facebook: ${CLINICA.facebook}`);
  l.push("");
  l.push("## Como agendar");
  l.push(
    "- Pelo WhatsApp ou telefone acima. A primeira etapa é uma avaliação com o dentista; valores e plano de tratamento dependem dela, por isso o site não publica preços.",
  );
  l.push(`- Formas de pagamento: ${PAGAMENTO.formas.join(", ")}.`);
  l.push(`- Convênios aceitos: ${CONVENIOS_SITE.map((c) => c.nome).join(", ")}.`);
  l.push("");
  l.push("## Tratamentos com página própria");
  for (const t of TRATAMENTOS)
    l.push(`- [${t.titulo}](${SITE_URL}/tratamentos/${t.slug}): ${t.desc}`);
  l.push("");
  l.push("## Outras áreas atendidas (sem página própria)");
  for (const c of CUIDADOS_COMPLEMENTARES) l.push(`- ${c}`);
  l.push("");
  l.push("## Equipe");
  l.push(
    `- ${RESPONSAVEL_TECNICA.nome} — ${RESPONSAVEL_TECNICA.papel ?? ""} — ${RESPONSAVEL_TECNICA.registro}`,
  );
  l.push(`- ${GESTOR.nome} — ${GESTOR.papel}`);
  for (const p of EQUIPE) {
    l.push(`- ${p.nome}${p.papel ? ` — ${p.papel}` : ""}${p.registro ? ` — ${p.registro}` : ""}`);
  }
  l.push("");
  if (ARTIGOS.length > 0) {
    l.push(
      `## Dúvidas de saúde bucal (revisadas por ${RESPONSAVEL_TECNICA.nome}, ${RESPONSAVEL_TECNICA.registro})`,
    );
    for (const a of ARTIGOS)
      l.push(`- [${a.pergunta}](${SITE_URL}/conteudo/${a.slug}): ${a.respostaDireta}`);
    l.push("");
  }
  l.push("## Perguntas frequentes");
  for (const f of FAQ_SITE) {
    l.push(`### ${f.q}`);
    l.push(f.a);
    l.push("");
  }
  l.push("## Páginas");
  l.push(`- Início: ${SITE_URL}/`);
  l.push(`- Política de privacidade: ${SITE_URL}/politica-de-privacidade`);
  l.push(`- Vagas: ${SITE_URL}/carreiras`);
  l.push(`- Sitemap: ${SITE_URL}/sitemap.xml`);
  l.push("");
  l.push(
    "_Informação institucional. Não substitui avaliação clínica individual. Fonte: o próprio site da clínica._",
  );
  return `${l.join("\n")}\n`;
}
