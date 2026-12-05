#!/usr/bin/env node
/**
 * O que foi realmente parar no navegador — varredura do bundle construído.
 *
 * ============================================================================
 *  POR QUE UM SCRIPT, E NÃO UM TESTE.
 *
 *  Esta verificação precisa do BUILD. Um teste de unidade que rodasse `vite
 *  build` levaria minutos em cada `npm test`, e um teste que PULASSE quando o
 *  build não existe seria a pior linha verde do repositório — um "tudo certo"
 *  permanente que ninguém confere.
 *
 *  Então isto é um passo de CI, depois do build, e falha alto.
 * ============================================================================
 *
 *  O QUE ELE PROCURA, e por que cada coisa:
 *
 *  SEGREDO NO CLIENTE. O regime deste projeto é: nenhum segredo com prefixo
 *  `VITE_`, nenhum segredo no código. Isso é disciplina até virar verificação.
 *  O Vite substitui `import.meta.env.X` por um LITERAL em tempo de build — se
 *  alguém renomear uma variável para `VITE_...`, o valor viaja para dentro do
 *  JavaScript que o navegador baixa, e nada na tela muda.
 *
 *  MÓDULO DE SERVIDOR NO CLIENTE. `servidor/banco.ts` lê a chave de serviço.
 *  Ele nunca deve entrar no grafo do bundle do navegador — nem "vazio", nem
 *  "tree-shaken": a presença dele é o sinal de que o import estático existe.
 *
 *  Uso:
 *    npm run build && node scripts/conferir-bundle.mjs
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";

/**
 * A pasta que o navegador baixa.
 *
 * `.vercel/output/static` é o que o preset da Vercel publica. `dist/client` é
 * o caminho do `vite build` puro — os dois existem dependendo de como foi
 * construído, e olhar só um faria a varredura passar sem varrer nada.
 */
const CANDIDATOS = [".vercel/output/static", "dist/client", "dist"];

function arquivos(raiz) {
  const saida = [];
  for (const nome of readdirSync(raiz)) {
    const caminho = join(raiz, nome);
    if (statSync(caminho).isDirectory()) saida.push(...arquivos(caminho));
    else saida.push(caminho);
  }
  return saida;
}

/**
 * Os padrões de segredo.
 *
 * Cada um é o FORMATO de uma credencial real deste sistema, e não o valor de
 * nenhuma — o arquivo é versionado, e uma varredura que carregasse o segredo
 * para procurá-lo seria o próprio vazamento.
 */
const PADROES = [
  {
    nome: "JWT do Supabase (service_role ou anon)",
    regex: /eyJ[A-Za-z0-9_-]{20,}\.eyJ[A-Za-z0-9_-]{20,}\./u,
  },
  { nome: "chave da OpenAI", regex: /\bsk-[A-Za-z0-9_-]{20,}/u },
  { nome: "chave da Anthropic", regex: /\bsk-ant-[A-Za-z0-9_-]{20,}/u },
  { nome: "token do WhatsApp Cloud API", regex: /\bEAA[A-Za-z0-9]{40,}/u },
  { nome: "chave de serviço do Google", regex: /-----BEGIN (?:RSA )?PRIVATE KEY-----/u },
  { nome: "URL de Postgres com senha", regex: /postgres(?:ql)?:\/\/[^\s:@"']+:[^\s:@"']+@/u },
  {
    nome: "variável de ambiente de segredo exposta com valor",
    // `SUPABASE_SERVICE_ROLE:"..."` — o nome seguido de um literal não vazio.
    regex:
      /(?:SERVICE_ROLE|CRON_SECRET|WHATSAPP_TOKEN|OPENAI_API_KEY|ANTHROPIC_API_KEY)["']?\s*[:=]\s*["'][^"']{16,}/u,
  },
];

/** Marcas de que um módulo de servidor foi para o grafo do cliente. */
const MARCAS_DE_SERVIDOR = [
  "SUPABASE_SERVICE_ROLE",
  "Supabase não configurado: defina SUPABASE_URL",
];

const raiz = CANDIDATOS.find((c) => existsSync(c));

if (raiz === undefined) {
  console.error("Nenhuma pasta de build encontrada. Rode `npm run build` antes.");
  console.error(`Procurei em: ${CANDIDATOS.join(", ")}`);
  process.exit(1);
}

const todos = arquivos(raiz);
const doNavegador = todos.filter((c) => /\.(?:js|mjs|css|html|json|map)$/u.test(c));

if (doNavegador.length === 0) {
  console.error(`\`${raiz}\` não tem nenhum arquivo servível. O build saiu vazio?`);
  process.exit(1);
}

console.log(`Varrendo ${String(doNavegador.length)} arquivos em ${raiz}\n`);

const problemas = [];

for (const caminho of doNavegador) {
  const texto = readFileSync(caminho, "utf8");

  for (const p of PADROES) {
    const achado = p.regex.exec(texto);
    if (achado === null) continue;
    /*
     * O TRECHO ENCONTRADO NÃO É IMPRESSO. Imprimir o segredo no log do CI o
     * publicaria num lugar novo — e logs de CI são lidos por mais gente e
     * guardados por mais tempo do que qualquer um imagina.
     */
    problemas.push(
      `${caminho}: ${p.nome} (posição ${String(achado.index)}, ${String(achado[0].length)} caracteres)`,
    );
  }

  for (const marca of MARCAS_DE_SERVIDOR) {
    if (texto.includes(marca)) {
      problemas.push(`${caminho}: módulo de servidor no grafo do cliente — achei "${marca}"`);
    }
  }
}

/* -------------------------------------------------------------------------- */
/* O corpo dos artigos fica fora do JavaScript de entrada (PERF-01)            */
/* -------------------------------------------------------------------------- */

/**
 * O texto dos artigos pesa ~1,5 KB gzip por artigo. Ele só pode estar nos pacotes
 * de cada texto, carregados por import() (carregar-artigo.ts) na rota /conteudo/<slug>. Um import estático
 * esquecido (Organico, urgência, /conteudo, rotas) devolve esse peso a "/", a
 * "/tratamentos/*" e a "/conteudo" sem nenhum teste vermelho. Os nomes de
 * propriedade abaixo são do corpo e a minificação os preserva.
 *
 * Duas travas: nenhum JS de ENTRADA (index-*.js, o que toda página baixa) pode
 * ter a marca, e ao menos um pacote precisa tê-la (senão a marca foi renomeada
 * e a guarda passaria em silêncio).
 */
const MARCAS_DO_CORPO = ["quandoProcurarAvaliacao", "perguntasRelacionadas"];
{
  const js = doNavegador.filter((c) => /\.js$/u.test(c));
  const comMarca = js.filter((c) => {
    const texto = readFileSync(c, "utf8");
    return MARCAS_DO_CORPO.some((m) => texto.includes(m));
  });
  const nome = (c) => c.split(/[/\\]/u).pop() ?? c;
  const naEntrada = comMarca.filter((c) => /^index-/u.test(nome(c)));
  for (const c of naEntrada) {
    problemas.push(
      `${c}: o corpo dos artigos está no JavaScript de entrada (toda página o baixa). ` +
        `Algum módulo importa artigos.ts/rascunhos.ts de forma estática; use o índice leve (indice.ts) ou import().`,
    );
  }
  if (comMarca.length === 0) {
    problemas.push(
      `Nenhum pacote tem as marcas do corpo dos artigos (${MARCAS_DO_CORPO.join(", ")}): ` +
        "elas foram renomeadas ou o corpo saiu do build; atualize MARCAS_DO_CORPO.",
    );
  } else if (naEntrada.length === 0) {
    console.log(
      `✓ O corpo dos artigos está só em ${comMarca.map(nome).join(", ")}, fora do JavaScript de entrada.`,
    );
  }

  /*
   * Um texto por pacote (05/12/2026): a página de um artigo baixa só o texto
   * dela (src/lib/conteudo/carregar-artigo.ts). A chave do objeto do texto,
   * seguida de aspas, só existe no literal de um texto; o código que só LÊ a
   * propriedade (versao.ts) usa ".quandoProcurarAvaliacao" e não conta. Dois
   * literais no mesmo pacote = algum import estático juntou os textos de novo.
   */
  const LITERAL = /quandoProcurarAvaliacao\s*:\s*["'`]/gu;
  let pacotesComTexto = 0;
  for (const c of js) {
    const n = (readFileSync(c, "utf8").match(LITERAL) ?? []).length;
    if (n > 0) pacotesComTexto += 1;
    if (n > 1)
      problemas.push(
        `${c}: ${String(n)} textos de artigo no mesmo pacote; cada texto de src/lib/conteudo/textos/ ` +
          "deve chegar ao navegador sozinho (só por carregar-artigo.ts, com import.meta.glob).",
      );
  }
  // Cada arquivo de textos/ precisa virar o próprio pacote: menos pacotes que
  // arquivos = textos fora do build (glob que não casa) ou juntos sem marca.
  const pastaDosTextos = join(process.cwd(), "src", "lib", "conteudo", "textos");
  const esperados = existsSync(pastaDosTextos)
    ? readdirSync(pastaDosTextos).filter((n) => n.endsWith(".ts")).length
    : 0;
  if (pacotesComTexto === 0)
    problemas.push(
      'Nenhum pacote tem o literal de um texto de artigo (quandoProcurarAvaliacao: "…"): ' +
        "a minificação mudou a forma ou os textos saíram do build; atualize esta verificação.",
    );
  else if (pacotesComTexto !== esperados)
    problemas.push(
      `${String(pacotesComTexto)} pacotes com texto de artigo, mas src/lib/conteudo/textos/ tem ` +
        `${String(esperados)} arquivos: cada texto deve sair num pacote próprio.`,
    );
  else console.log(`✓ ${String(pacotesComTexto)} textos de artigo, cada um no próprio pacote.`);
}

/* -------------------------------------------------------------------------- */
/* O CSS global do CRC chega ANTES de alguém abrir uma aba                     */
/* -------------------------------------------------------------------------- */

/**
 * ============================================================================
 *  ESTA VERIFICAÇÃO NASCEU DE UMA REGRESSÃO QUE FOI AO AR — 14/09/2026.
 *
 *  Quatro folhas GLOBAIS do CRC eram importadas por `Agenda.tsx`:
 *  `crc-screens.css` (57 kB, que declara o layout da tela de LOGIN),
 *  `crc-polish.css`, `crc-qa.css` e `crc-shell-harmony.css`.
 *
 *  Enquanto a Agenda era importada estaticamente pela rota, elas chegavam
 *  junto e tudo funcionava POR ACIDENTE. Ao torná-la preguiçosa, 83 kB de
 *  estilo global passaram a só carregar quando alguém abrisse a aba Agenda —
 *  e a tela de login foi ao ar com o texto empilhado em cima de si mesmo.
 *
 *  O QUE NÃO PEGOU: quatro casos de E2E em navegador de verdade, com login de
 *  verdade. Eles afirmam sobre TEXTO e COMPORTAMENTO. Uma página sem CSS passa
 *  em todos eles.
 *
 *  O QUE PEGA: comparar os seletores que as folhas globais DECLARAM com o que
 *  a folha carregada ANTES de qualquer navegação de fato contém. É estático,
 *  é barato, e não depende de ninguém lembrar de olhar a tela.
 * ============================================================================
 */
const FOLHAS_GLOBAIS = [
  "crc.css",
  "crc-premium.css",
  "crc-screens.css",
  "crc-polish.css",
  "crc-qa.css",
  "crc-shell-harmony.css",
];

const fonteDasFolhas = "src/components/crc";

/**
 * Lê uma folha e SEGUE os `@import` dela, recursivamente.
 *
 * ============================================================================
 *  POR QUE SEGUIR O @import — descoberto em 14/09/2026, num `git pull`.
 *
 *  A lista acima tinha seis nomes fixos. No dia em que `crc-shell-harmony.css`
 *  ganhou três linhas no topo —
 *
 *      @import "./crc-responsive.css";
 *      @import "./crc-responsive-layouts.css";
 *      @import "./crc-responsive-mobile-nav.css";
 *
 *  — mais de mil linhas de CSS global passaram a existir FORA do alcance desta
 *  verificação. O bundle continuava certo (o `@import` entra no mesmo pedaço
 *  eager), e a checagem continuava verde — só que verde sobre um sexto a menos
 *  do que ela afirmava cobrir.
 *
 *  É o mesmo modo de falha que ela foi criada para pegar, um nível acima: não
 *  o estilo no pedaço errado, mas o verificador com um ponto cego que ninguém
 *  vê, porque ponto cego não emite aviso.
 * ============================================================================
 */
function selectoresDaFolha(caminho, vistos = new Set()) {
  if (vistos.has(caminho) || !existsSync(caminho)) return new Set();
  vistos.add(caminho);

  const texto = readFileSync(caminho, "utf8");
  const achados = new Set();
  for (const m of texto.matchAll(/\.(crc-[a-z0-9-]+)/gu)) achados.add(m[1]);

  // `@import "./x.css";` e `@import url("./x.css");` — relativos à própria folha.
  for (const m of texto.matchAll(/@import\s+(?:url\()?["']([^"']+)["']/gu)) {
    const alvo = m[1];
    if (alvo === undefined || /^(?:https?:)?\/\//u.test(alvo)) continue;
    for (const s of selectoresDaFolha(join(dirname(caminho), alvo), vistos)) achados.add(s);
  }

  return achados;
}

if (FOLHAS_GLOBAIS.every((f) => existsSync(join(fonteDasFolhas, f)))) {
  const esperados = new Set();
  const lidas = new Set();
  for (const folha of FOLHAS_GLOBAIS) {
    for (const s of selectoresDaFolha(join(fonteDasFolhas, folha), lidas)) esperados.add(s);
  }
  console.log(`  (${String(lidas.size)} folhas lidas, seguindo os @import)`);

  /*
   * A FOLHA `index-*.css` É A QUE O NAVEGADOR BAIXA SEM PEDIR NADA. Se um
   * seletor global não está nela, ele está pendurado num pedaço preguiçoso —
   * que é exatamente o defeito.
   */
  /*
   * Desde `estilos-crc.ts` (commit 1b4f6c1) o CSS global do CRC viaja na folha
   * da PRÓPRIA rota, `crc-<hash>.css`, que o SSR de /crc linka no <head> — e
   * não mais em `index-*.css`, que é baixada por todas as páginas do site. As
   * duas contam como "carregada de imediato" para quem abre /crc; as folhas de
   * aba (`crc-omnichannel-<hash>.css`, `Agenda-<hash>.css`...) não.
   */
  const eager = doNavegador.filter((c) =>
    /[/\\](?:index-[^/\\]*|crc-[A-Za-z0-9_-]{8})\.css$/u.test(c),
  );

  if (eager.length === 0) {
    problemas.push(
      "Não achei a folha `index-*.css`. O CSS global do CRC pode estar em pedaço preguiçoso.",
    );
  } else {
    const conteudo = eager.map((c) => readFileSync(c, "utf8")).join("\n");
    const faltando = [...esperados].filter((s) => !conteudo.includes(s));

    if (faltando.length > 0) {
      problemas.push(
        `${String(faltando.length)} de ${String(esperados.size)} seletores globais do CRC NÃO estão ` +
          `na folha carregada de imediato — eles chegam só quando alguém abre alguma aba.\n` +
          `    Exemplos: ${faltando.slice(0, 10).join(", ")}\n` +
          `    Quase sempre a causa é uma folha global importada por uma tela preguiçosa.\n` +
          `    O lugar dela é src/routes/crc.tsx.`,
      );
    } else {
      console.log(
        `✓ Os ${String(esperados.size)} seletores globais do CRC estão na folha que carrega de imediato.`,
      );
    }
  }
}

if (problemas.length === 0) {
  console.log("✓ Nenhum segredo e nenhum módulo de servidor no bundle do navegador.");
  process.exit(0);
}

console.error("✗ O bundle do navegador contém o que não podia:\n");
for (const p of problemas) console.error(`  ${p}`);
console.error(
  [
    "",
    "SE FOR SEGREDO: ele já pode ter sido publicado. Rode a chave nova antes de",
    "qualquer outra coisa — corrigir o código não invalida o que foi ao ar.",
    "",
    "SE FOR MÓDULO DE SERVIDOR: alguém importou `servidor/` estaticamente numa",
    "tela. Troque por `await import()` dentro do handler.",
    "",
    "SE FOR O CORPO DOS ARTIGOS NO JS DE ENTRADA: alguém importou artigos.ts,",
    "rascunhos.ts, aprovacoes.ts ou versao.ts de forma estática fora da rota do",
    "artigo. Use o índice leve (src/lib/conteudo/indice.ts) ou `await import()`.",
  ].join("\n"),
);
process.exit(1);
