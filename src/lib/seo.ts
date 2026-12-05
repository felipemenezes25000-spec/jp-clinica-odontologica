import { CLINICA, HISTORIA } from "@/lib/jp";

/**
 * Título e descrição dentro do que o Google mostra.
 *
 * Medido nas 12 rotas do site antes desta mudança: TODO title tinha entre 65 e
 * 75 caracteres e TODA description entre 164 e 228. O Google corta o título por
 * volta de 60 e a descrição por volta de 155 — então a clínica estava escrevendo
 * um final de frase que ninguém lia, e pior: o corte caía no meio do nome dela.
 *
 * Aqui não se inventa texto. O que existe é uma regra de montagem: a intenção de
 * busca vem na frente, a marca no fim, e a marca encolhe se não couber.
 */

/** O que o Google exibe antes de cortar. */
const LIMITE_TITULO = 60;
const LIMITE_DESCRICAO = 155;

/**
 * A marca em três tamanhos, do mais completo ao mais curto.
 *
 * A montagem tenta na ordem e fica com a primeira que couber — em vez de
 * escolher a curta sempre, ou de deixar a longa estourar. "Limpeza" sobra espaço
 * e leva o nome inteiro; "Harmonização orofacial" não sobra, e leva o curto.
 */
const MARCAS = [CLINICA.nome, "JP Clínica Odontológica", "JP Clínica"];

/**
 * `<título da página> na <região> | <marca>`.
 *
 * A ordem é a decisão. Quem procura dentista digita "implante dentário na
 * Freguesia do Ó", não o nome de uma clínica que ainda não conhece — então é o
 * procedimento e o bairro que ocupam o começo, que é a parte que sempre aparece.
 * O nome da clínica fecha, para quem já conhece reconhecer.
 */
export function tituloLocal(assunto: string, comRegiao = true): string {
  const base = comRegiao ? `${assunto} na ${HISTORIA.regiaoAtual}` : assunto;
  for (const marca of MARCAS) {
    const t = `${base} | ${marca}`;
    if (t.length <= LIMITE_TITULO) return t;
  }
  // Assunto longo demais para caber com marca nenhuma: entrega ele sozinho, em
  // vez de devolver um título cortado no meio de uma palavra.
  return base.length <= LIMITE_TITULO ? base : assunto;
}

/**
 * Junta as frases que couberem inteiras dentro do limite.
 *
 * Corta por frase e nunca no meio de uma: descrição que termina em "atendimento
 * odontoló…" lê pior do que uma frase a menos. Por isso recebe uma lista, e não
 * um texto único já concatenado.
 *
 * Se nem a primeira frase cabe, ela é cortada numa palavra, com reticências:
 * antes a função devolvia "" e a página ia ao ar sem description (aconteceu
 * com o índice /tratamentos em 04/12/2026, pego pelo E2E antes do deploy).
 */
export function descricaoLocal(...frases: string[]): string {
  let saida = "";
  for (const f of frases) {
    const bruta = f.trim();
    if (!bruta) continue;
    const proxima = saida ? `${saida} ${bruta}` : bruta;
    if (proxima.length > LIMITE_DESCRICAO) break;
    saida = proxima;
  }
  if (saida) return saida;
  const primeira = frases.map((f) => f.trim()).find(Boolean);
  return primeira ? cortarNaPalavra(primeira, LIMITE_DESCRICAO) : "";
}

/**
 * O fecho de localização, curto porque é ele que costuma estourar o limite.
 * "Vila Bruna, região da Freguesia do Ó, São Paulo." em vez de repetir o nome
 * completo da clínica, que já está no título ao lado.
 */
export const FECHO_LOCAL = `${CLINICA.local.bairro}, região da ${HISTORIA.regiaoAtual}, ${CLINICA.local.cidade}.`;

/**
 * Fecho da home (04/12/2026, item 9): quem busca "dentista zona norte" não lê
 * "Freguesia do Ó" como Zona Norte, e a home era a única página sem a região.
 * Fica só na home; nas outras páginas o fecho curto cabe melhor no limite.
 */
export const FECHO_ZONA_NORTE = `${CLINICA.local.bairro}, ${HISTORIA.regiaoAtual}, Zona Norte de ${CLINICA.local.cidade}.`;

/**
 * Corta no último espaço que cabe e fecha com reticências. Nunca no meio de uma
 * palavra: um resultado de busca que termina em "odontoló…" parece erro de
 * digitação, e é o que o corte seco do Google faz com texto que passa do limite.
 */
export function cortarNaPalavra(texto: string, limite: number): string {
  const limpo = texto.trim();
  if (limpo.length <= limite) return limpo;
  const corte = limpo.lastIndexOf(" ", limite - 1);
  const base = corte > 0 ? limpo.slice(0, corte) : limpo.slice(0, limite - 1);
  return `${base.replace(/[\s,;:.-]+$/u, "")}…`;
}

/**
 * Título de um artigo: a pergunta inteira na frente e a marca no fim, só
 * enquanto couber.
 *
 * Antes era sempre `pergunta | JP Clínica`, e "Qual a diferença entre dentadura
 * e prótese protocolo?" chegava a 66 caracteres: o Google cortava justo a
 * marca. A região entra quando sobra espaço (é o que quem busca digita), e a
 * marca encolhe antes de a pergunta ser mexida. A pergunta nunca é reescrita —
 * só se ela sozinha passar do limite é que se corta, e então numa palavra (sem
 * deixar artigo ou preposição solta antes das reticências: "enfraquece o…").
 */
export function tituloDeArtigo(pergunta: string): string {
  const base = pergunta.trim();
  for (const fecho of [`JP Clínica, ${HISTORIA.regiaoAtual}`, "JP Clínica", "JP"]) {
    const t = `${base} | ${fecho}`;
    if (t.length <= LIMITE_TITULO) return t;
  }
  const cortado = cortarNaPalavra(base, LIMITE_TITULO);
  // Coube sem marca nenhuma: a pergunta vai inteira, sem reticências.
  if (!cortado.endsWith("…")) return cortado;
  let corpo = cortado.slice(0, -1);
  // Tira artigo/preposição/conjunção solta no fim ("para a", "dente, o") e a
  // pontuação que ficar exposta; palavra curta de conteúdo ("pH") fica.
  for (;;) {
    const sem = corpo.replace(PALAVRA_SOLTA_NO_FIM, "").replace(/[\s,;:.-]+$/u, "");
    if (sem === corpo || sem.length === 0) break;
    corpo = sem;
  }
  return `${corpo}…`;
}

/** Palavras que não fecham um título cortado: artigos, preposições e conjunções curtas. */
const PALAVRA_SOLTA_NO_FIM =
  /\s+(?:o|a|os|as|um|uma|e|é|ou|de|do|da|dos|das|em|no|na|nos|nas|ao|aos|à|às|por|para|pra|com|sem|que|se)$/iu;

/** Faixa que o Google costuma exibir inteira: abaixo disso desperdiça espaço, acima corta. */
export const DESCRICAO_MIN = 120;
export const DESCRICAO_MAX = 160;

/**
 * Descrição de até 160 caracteres, montada por frases inteiras.
 *
 * Soma as frases na ordem enquanto couberem em `max`. Se nem a primeira cabe,
 * corta NELA, numa palavra, com reticências — melhor que devolver vazio e deixar
 * a página sem descrição. A função não inventa preenchimento para chegar a 120:
 * quem monta a lista decide a frase de apoio, e o teste da rota confere a faixa.
 */
export function descricaoEntre(frases: readonly string[], max = DESCRICAO_MAX): string {
  let saida = "";
  for (const f of frases) {
    const bruta = f.trim();
    if (!bruta) continue;
    const proxima = saida ? `${saida} ${bruta}` : bruta;
    if (proxima.length > max) break;
    saida = proxima;
  }
  if (saida) return saida;
  const primeira = frases.find((f) => f.trim().length > 0);
  return primeira ? cortarNaPalavra(primeira, max) : "";
}

/** O fecho de localização em versão curta, para quando o completo estoura os 160. */
const FECHO_CURTO = `${CLINICA.local.bairro}, ${HISTORIA.regiaoAtual}.`;

/**
 * Descrição de uma página de tratamento: o texto aprovado do tratamento e o
 * fecho de localização. Com o fecho completo três tratamentos passavam de 160
 * (e o corte do Google caía no meio do endereço); sem fecho, outros ficavam
 * abaixo de 120. Tenta o fecho completo, depois o curto, e só então fica sem.
 */
export function descricaoDoTratamento(desc: string): string {
  for (const fecho of [FECHO_LOCAL, FECHO_CURTO]) {
    const junto = `${desc.trim()} ${fecho}`;
    if (junto.length <= DESCRICAO_MAX) return junto;
  }
  return descricaoEntre([desc]);
}

type MetaSocial = { property: string; content: string } | { name: string; content: string };

/**
 * A imagem de compartilhamento COMPLETA: arquivo, dimensões e texto alternativo
 * andam juntos.
 *
 * A raiz declara `og:image:width/height/alt` da marca (1200x630). Quem trocava só
 * `og:image` mantinha dimensões e alt de OUTRA imagem — o WhatsApp e o LinkedIn
 * recortam pelo tamanho declarado, e o alt errado descrevia a marca numa foto da
 * fachada. Uma função única impede o par de se separar de novo.
 */
/**
 * Dimensões REAIS de src/assets/fachada-2026-previa.jpg (medidas no arquivo:
 * 1086 x 570), a imagem social das páginas de tratamento e das landings.
 * Declarar largura e altura deixa WhatsApp e Facebook montarem o cartão na
 * primeira vez, sem baixar a imagem antes. Trocou a foto? Meça e atualize.
 */
export const DIMENSOES_FACHADA_OG = { largura: 1086, altura: 570 } as const;

export function metaImagemSocial(imagem: {
  url: string;
  largura: number;
  altura: number;
  alt: string;
}): MetaSocial[] {
  return [
    { property: "og:image", content: imagem.url },
    { property: "og:image:width", content: String(imagem.largura) },
    { property: "og:image:height", content: String(imagem.altura) },
    { property: "og:image:alt", content: imagem.alt },
    { name: "twitter:image", content: imagem.url },
    { name: "twitter:image:alt", content: imagem.alt },
  ];
}
