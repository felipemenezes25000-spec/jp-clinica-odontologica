import {
  CLINICA,
  COMO_CHEGAR,
  CONVENIOS_SITE,
  CUIDADOS_COMPLEMENTARES,
  DESAMBIGUACAO,
  EQUIPE,
  FAQ_SITE,
  GESTOR,
  HISTORIA,
  HISTORIA_EM_FRASES,
  PAGAMENTO,
  PERFIL_GOOGLE,
  RESPONSAVEL_TECNICA,
  SITE_URL,
  TRATAMENTOS,
  URGENCIA,
} from "@/lib/jp";
import { ARTIGOS, type Artigo } from "@/lib/conteudo/artigos";
import { paginaIndexavel } from "@/lib/conteudo/indexacao";
import { paginasCanonicas, paginasDeNavegacao } from "@/lib/descoberta-publica";
import { bibliotecaPublicada } from "@/lib/biblioteca-descoberta";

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
/**
 * As áreas atendidas que já têm uma resposta
 * publicada. Só vale se o artigo estiver em `ARTIGOS` (aprovado): rascunho não
 * vira link. O mapa mora aqui, e não em jp.ts, para não mexer no tipo de
 * CUIDADOS_COMPLEMENTARES, que o CRC e o JSON-LD também leem.
 */
const ARTIGO_DA_AREA: readonly { prefixo: string; slug: string }[] = [
  { prefixo: "Endodontia", slug: "tratamento-de-canal" },
  { prefixo: "Periodontia", slug: "gengiva-sangrando" },
  { prefixo: "DTM", slug: "dor-na-mandibula-dtm" },
];

/** O texto de uma área, com o link da resposta quando existe artigo publicado. */
export function linhaDaArea(area: string, artigos: readonly Artigo[] = ARTIGOS): string {
  const mapa = ARTIGO_DA_AREA.find((m) => area.startsWith(m.prefixo));
  const artigo = mapa ? artigos.find((a) => a.slug === mapa.slug) : undefined;
  return artigo ? `${area} — resposta: ${SITE_URL}/conteudo/${artigo.slug}` : area;
}

// Ambos os arquivos seguem o mesmo recorte editorial do sitemap.
function artigoIndexavel({ slug }: Artigo): boolean {
  return paginaIndexavel(`/conteudo/${slug}`);
}

function navegacaoPublica(artigos: readonly Artigo[]): string[] {
  return [
    "## Páginas",
    ...paginasDeNavegacao(artigos)
      .filter(({ caminho }) => paginaIndexavel(caminho))
      .map(({ caminho, titulo }) => `- ${titulo}: ${SITE_URL}${caminho}`),
    `- Sitemap: ${SITE_URL}/sitemap.xml`,
    `- Lista de URLs em texto: ${SITE_URL}/sitemap.txt`,
  ];
}

export function gerarLlmsTxt(publicados: readonly Artigo[] = ARTIGOS): string {
  const artigos = publicados.filter(artigoIndexavel);
  const l: string[] = [];
  l.push(`# ${CLINICA.nome}`);
  l.push("");
  l.push(
    `> Clínica odontológica na ${CLINICA.local.bairro}, região da ${HISTORIA.regiaoAtual}, ${CLINICA.local.cidade}-${CLINICA.local.uf}. ` +
      `Atende crianças, adultos e idosos.`,
  );
  l.push("");
  l.push("## História");
  for (const frase of HISTORIA_EM_FRASES) l.push(`- ${frase}`);
  l.push("");
  l.push(
    `${DESAMBIGUACAO} Endereço único na ${CLINICA.endereco}; CNPJ ${CLINICA.cnpj}; ${CLINICA.inscricaoCro}; domínio ${SITE_URL}.`,
  );
  l.push("");
  l.push("## Dados da clínica");
  l.push(`- Endereço: ${CLINICA.endereco}`);
  l.push(`- Telefone e WhatsApp (principal): ${CLINICA.telefone} (${CLINICA.whatsappHref})`);
  l.push(`- Telefone fixo: ${CLINICA.telefoneFixo}`);
  l.push(`- Horário: ${CLINICA.horario}`);
  l.push(`- Urgência: ${URGENCIA.horario} (${SITE_URL}/urgencia-odontologica)`);
  l.push(`- Como chegar: ${COMO_CHEGAR.map((c) => `${c.prefixo} ${c.referencia}`).join("; ")}`);
  l.push(`- Página de localização: ${SITE_URL}/como-chegar`);
  l.push(`- Ficha no Google (avaliações, fotos e rota): ${PERFIL_GOOGLE.ficha}`);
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
  l.push(`- Pagamento: ${PAGAMENTO.textoDoSite}`);
  l.push(`- Convênios aceitos: ${CONVENIOS_SITE.map((c) => c.nome).join(", ")}.`);
  l.push("");
  l.push("## Tratamentos com página própria");
  for (const t of TRATAMENTOS)
    l.push(`- [${t.titulo}](${SITE_URL}/tratamentos/${t.slug}): ${t.desc} ${t.manifesto}`);
  l.push("");
  l.push("## Outras áreas e públicos atendidos");
  for (const c of CUIDADOS_COMPLEMENTARES) l.push(`- ${linhaDaArea(c, artigos)}`);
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
  if (artigos.length > 0) {
    l.push(
      `## Dúvidas de saúde bucal (revisadas por ${RESPONSAVEL_TECNICA.nome}, ${RESPONSAVEL_TECNICA.registro})`,
    );
    for (const a of artigos)
      l.push(`- [${a.pergunta}](${SITE_URL}/conteudo/${a.slug}): ${a.respostaDireta}`);
    l.push("");
  }
  l.push("## Perguntas frequentes");
  for (const f of FAQ_SITE) {
    l.push(`### ${f.q}`);
    l.push(f.a);
    l.push("");
  }
  l.push(...navegacaoPublica(artigos));
  l.push(`- Textos, perguntas e fontes das páginas públicas: ${SITE_URL}/llms-full.txt`);
  l.push("");
  l.push(
    "_Informação institucional. Não substitui avaliação clínica individual. Fonte: o próprio site da clínica._",
  );
  return `${l.join("\n")}\n`;
}

/**
 * /llms-full.txt — o texto integral das páginas indexáveis: as respostas
 * APROVADAS (nunca rascunho) e o resumo e as perguntas de cada tratamento.
 *
 * É a mesma informação das páginas HTML, em Markdown contínuo, para agentes que
 * preferem um arquivo só. A rota o serve com `X-Robots-Tag: noindex` para o
 * Google não indexar uma cópia do conteúdo ao lado do original. Sem instrução
 * dirigida a IA, sem texto que o visitante não veja, sem preço.
 */
export function gerarLlmsFullTxt(publicados: readonly Artigo[] = ARTIGOS): string {
  const artigos = publicados.filter(artigoIndexavel);
  const l: string[] = [];
  l.push(`# ${CLINICA.nome} — texto integral`);
  l.push("");
  l.push(
    `Mesmo conteúdo das páginas de ${SITE_URL}, reunido em um arquivo. Resumo e contatos em ${SITE_URL}/llms.txt. Endereço: ${CLINICA.endereco}. Telefone: ${CLINICA.telefone}. Horário: ${CLINICA.horario}.`,
  );
  l.push("");
  l.push(...navegacaoPublica(artigos), "");
  l.push("## Tratamentos");
  for (const t of TRATAMENTOS) {
    l.push(`### ${t.titulo}`);
    l.push(`URL: ${SITE_URL}/tratamentos/${t.slug}`);
    l.push("");
    l.push(t.desc, "", t.manifesto);
    l.push("");
    for (const f of t.faq) {
      l.push(`**${f.q}**`);
      l.push(f.a);
      l.push("");
    }
  }
  if (artigos.length > 0) {
    l.push(
      `## Dúvidas de saúde bucal (revisadas por ${RESPONSAVEL_TECNICA.nome}, ${RESPONSAVEL_TECNICA.registro})`,
    );
    l.push("");
    for (const a of artigos) {
      l.push(`### ${a.pergunta}`);
      l.push(`URL: ${SITE_URL}/conteudo/${a.slug}`);
      l.push(`Revisado em ${a.revisadoEm} por ${a.revisor}.`);
      l.push("");
      l.push(a.respostaDireta);
      l.push("");
      for (const sec of a.secoes) {
        l.push(`#### ${sec.titulo}`);
        l.push(sec.texto);
        l.push("");
      }
      l.push("#### Quando procurar avaliação");
      l.push(a.quandoProcurarAvaliacao);
      l.push("");
      l.push("#### Limitações");
      l.push(a.limitacoes);
      l.push("");
      if (a.referencias.length > 0) {
        l.push("#### Referências");
        for (const r of a.referencias) l.push(`- ${r.titulo} (${r.fonte}): ${r.url}`);
        l.push("");
      }
    }
  }
  for (const { caminho, titulo } of paginasCanonicas(artigos)) {
    if (!paginaIndexavel(caminho)) continue;
    const pagina = bibliotecaPublicada[caminho];
    if (!pagina || (!pagina.textos.length && !pagina.perguntas.length)) continue;
    l.push(
      `## ${titulo}`,
      `URL: ${SITE_URL}${caminho}`,
      `Revisão do conteúdo: ${pagina.revisadoEm}.`,
      "",
    );
    if (pagina.video) {
      l.push(
        `### Vídeo educativo — ${pagina.video.titulo}`,
        pagina.video.descricao,
        `Vídeo: ${SITE_URL}${pagina.video.arquivo}`,
        "",
        ...pagina.video.transcricao,
        "",
      );
    }
    for (const texto of pagina.textos) {
      l.push(`### ${texto.titulo}`, texto.introducao, "");
      for (const secao of texto.secoes) l.push(`#### ${secao.titulo}`, secao.texto, "");
      if (texto.fontes.length) l.push("Fontes:", ...texto.fontes.map((url) => `- ${url}`), "");
    }
    for (const faq of pagina.perguntas) {
      l.push(`### ${faq.pergunta}`, faq.resposta, "");
      if (faq.fontes.length) l.push("Fontes:", ...faq.fontes.map((url) => `- ${url}`), "");
    }
  }
  l.push(
    "_Informação institucional. Não substitui avaliação clínica individual. Fonte: o próprio site da clínica._",
  );
  return `${l.join("\n")}\n`;
}
