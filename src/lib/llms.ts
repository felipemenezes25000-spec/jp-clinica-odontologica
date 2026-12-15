import {
  CLINICA,
  COMO_CHEGAR,
  CONVENIOS_SITE_POR_EXTENSO,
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
import { paginasCanonicas } from "@/lib/descoberta-publica";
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

const APRESENTACAO =
  `Clínica odontológica na ${CLINICA.local.bairro}, região da ${HISTORIA.regiaoAtual}, ${CLINICA.local.cidade}-${CLINICA.local.uf}. ` +
  `Atende crianças, adultos e idosos de toda a cidade de ${CLINICA.local.cidade}.`;
const CONVENIOS = `A JP atende pelo particular e pelos convênios ${CONVENIOS_SITE_POR_EXTENSO}. Confirme com a recepção a rede do seu plano e a cobertura de cada procedimento.`;
const SITEMAPS = [
  `- Sitemap: ${SITE_URL}/sitemap.xml`,
  `- Lista de URLs em texto: ${SITE_URL}/sitemap.txt`,
];
const tratamentoPorCaminho = new Map<string, (typeof TRATAMENTOS)[number]>(
  TRATAMENTOS.map((t) => [`/tratamentos/${t.slug}`, t]),
);

function paginasIndexaveis(artigos: readonly Artigo[]) {
  const porCaminho = new Map<string, Artigo>(artigos.map((a) => [`/conteudo/${a.slug}`, a]));
  return paginasCanonicas(artigos)
    .filter(({ caminho }) => paginaIndexavel(caminho))
    .map((p) => ({ ...p, artigo: porCaminho.get(p.caminho) }));
}

export function gerarLlmsTxt(publicados: readonly Artigo[] = ARTIGOS): string {
  const artigos = publicados.filter(artigoIndexavel);
  const paginas = paginasIndexaveis(artigos);
  const l: string[] = [];
  l.push(`# ${CLINICA.nome}`);
  l.push("");
  l.push(`> ${APRESENTACAO}`);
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
  l.push(`- Entre as regiões atendidas estão ${CLINICA.regioes.join(", ")}.`);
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
  l.push(`- ${CONVENIOS}`);
  l.push("");
  l.push("## Tratamentos com página própria");
  for (const { caminho, titulo } of paginas) {
    if (!caminho.startsWith("/tratamentos/")) continue;
    const t = tratamentoPorCaminho.get(caminho);
    const resumo = t
      ? `${t.desc} ${t.manifesto}`
      : bibliotecaPublicada[caminho]?.textos[0]?.introducao;
    const nome =
      caminho === "/tratamentos/alinhadores-transparentes" ? `${titulo} (Invisalign®)` : titulo;
    l.push(`- [${nome}](${SITE_URL}${caminho})${resumo ? ` — ${resumo}` : ""}`);
  }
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
  l.push("## Páginas");
  for (const { caminho, titulo, artigo } of paginas) {
    if (caminho.startsWith("/tratamentos/") || artigo) continue;
    l.push(`- [${titulo}](${SITE_URL}${caminho})`);
  }
  l.push(...SITEMAPS);
  l.push(`- Textos, perguntas e fontes das páginas públicas: ${SITE_URL}/llms-full.txt`);
  l.push("");
  l.push(
    "_Informação institucional. Não substitui avaliação clínica individual. Fonte: o próprio site da clínica._",
  );
  return `${l.join("\n")}\n`;
}

/** Uma seção por URL do sitemap. A rota do documento consolidado envia noindex. */
export function gerarLlmsFullTxt(publicados: readonly Artigo[] = ARTIGOS): string {
  const artigos = publicados.filter(artigoIndexavel);
  const l = [
    `# ${CLINICA.nome} — informações, tratamentos e guias`,
    "",
    `> Coletânea da biblioteca da JP, organizada por página. Resumo e contatos em ${SITE_URL}/llms.txt.`,
    "",
    ...SITEMAPS,
    "",
  ];
  for (const { caminho, titulo, artigo: a } of paginasIndexaveis(artigos)) {
    l.push(`## ${titulo}`, `URL: ${SITE_URL}${caminho}`, "");
    if (a) {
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
      // O artigo aprovado não exibe as perguntas avulsas da biblioteca.
      continue;
    }
    if (caminho === "/") {
      l.push(
        APRESENTACAO,
        "",
        ...HISTORIA_EM_FRASES,
        "",
        CLINICA.endereco,
        `Telefone e WhatsApp: ${CLINICA.telefone} (${CLINICA.whatsappHref}).`,
        `Recepção: ${CLINICA.horario}. Urgência odontológica: ${URGENCIA.horario}.`,
        "",
      );
      continue;
    }
    if (caminho === "/convenios") {
      l.push(CONVENIOS, "", `Contato da recepção: ${CLINICA.whatsappHref}`, "");
      continue;
    }
    const tratamento = tratamentoPorCaminho.get(caminho);
    if (tratamento) {
      l.push(tratamento.desc, "", tratamento.manifesto, "");
      for (const f of tratamento.faq) l.push(`### ${f.q}`, f.a, "");
    }

    // O Olympus reúne as respostas institucionais em /duvidas. Mantém a
    // mesma seleção do gerador, sem as instruções antigas do formulário e de cookies.
    const duvidas = caminho === "/duvidas";
    if (duvidas) {
      for (const f of FAQ_SITE) {
        if (!/formulário/iu.test(f.a)) l.push(`### ${f.q}`, f.a, "");
      }
    }
    const pagina = bibliotecaPublicada[duvidas ? "/" : caminho];
    if (!pagina) continue;
    l.push(`Revisão do material complementar: ${pagina.revisadoEm}.`, "");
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
      if (duvidas && /cookie/iu.test(faq.pergunta)) continue;
      l.push(`### ${faq.pergunta}`, faq.resposta, "");
      if (faq.fontes.length) l.push("Fontes:", ...faq.fontes.map((url) => `- ${url}`), "");
    }
  }
  l.push(
    "_Informação institucional. Não substitui avaliação clínica individual. Fonte: o próprio site da clínica._",
  );
  return `${l.join("\n")}\n`;
}
