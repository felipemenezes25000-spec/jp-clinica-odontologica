/**
 * JS da hidratação só depois da primeira pintura — na home.
 *
 * O HTML do SSR já é a página inteira: texto, fotos, links de WhatsApp e
 * telefone funcionam sem JS. O que o JS traz é a hidratação (menu, efeitos,
 * formulário) e ele não precisa disputar a rede e a CPU com a primeira tela.
 *
 * Medido em 04/12/2026 (Lighthouse 12 mobile, modo simulado do PageSpeed, build
 * de produção local): a home ficava em 76–80 porque o JS (40 `modulepreload` e
 * o `index`) terminava antes da primeira pintura observada, e o modelo do
 * Lighthouse soma tudo o que termina antes dela ao FCP e ao LCP simulados.
 * Mesmo efeito no PageSpeed de produção: LCP de 4,1–5,1 s com 1,8 s de "atraso
 * de renderização", com a foto já baixada.
 *
 * O que muda no HTML, e só nas rotas de `ROTAS_COM_JS_DEPOIS_DA_PINTURA`:
 * - os `<link rel="modulepreload">` de `/assets/` saem do `<head>`;
 * - o `<script type="module" async src="/assets/index-….js">` vira um
 *   carregador inline que, na primeira pintura com conteúdo (ou no primeiro
 *   toque/tecla, ou em 3 s, o que vier antes), recoloca os mesmos preloads e
 *   o mesmo script. A ordem de execução e os módulos são os mesmos.
 *
 * Cliques em link antes da hidratação continuam medidos: o `<head>` já anota
 * esses cliques (`SCRIPT_CLIQUES_ANTES`) e o GTM adiado empurra o
 * `gtm.linkClick` sozinho. Sem JS nenhum, nada quebra: o carregador só não
 * carrega.
 *
 * SEM IMPORTS DE PROPÓSITO: este arquivo entra no pedaço de entrada do
 * servidor (ver o aviso em `src/server.ts`).
 */

/** Só a home: é a única página pública abaixo de 90 no PageSpeed (04/12/2026). */
export const ROTAS_COM_JS_DEPOIS_DA_PINTURA: readonly RegExp[] = [/^\/$/u];

/** Espera máxima pela primeira pintura antes de carregar o JS assim mesmo. */
export const TETO_DA_ESPERA_MS = 3000;

const PRELOAD_DE_MODULO = /<link rel="modulepreload" href="(\/assets\/[\w.-]+\.js)"\/>/gu;
const SCRIPT_DE_ENTRADA =
  /<script type="module" async="" src="(\/assets\/[\w.-]+\.js)"><\/script>/u;

/** Maior trecho que uma das duas tags ocupa; o resto pode sair na hora. */
const RETENCAO = 400;

/** O carregador inline que entra no lugar do `<script type="module">`. */
export function carregadorDepoisDaPintura(entrada: string, preloads: readonly string[]): string {
  const js = [
    "(function(){var f=0,m=",
    JSON.stringify(preloads),
    ";function c(){if(f)return;f=1;",
    "for(var i=0;i<m.length;i++){var l=document.createElement('link');l.rel='modulepreload';l.href=m[i];document.head.appendChild(l)}",
    "var s=document.createElement('script');s.type='module';s.src=",
    JSON.stringify(entrada),
    ";document.head.appendChild(s)}",
    "try{new PerformanceObserver(function(l){if(l.getEntriesByName('first-contentful-paint').length)c()}).observe({type:'paint',buffered:true})}catch(e){}",
    "['pointerdown','keydown','touchstart'].forEach(function(t){addEventListener(t,c,{capture:true,passive:true,once:true})});",
    `setTimeout(c,${TETO_DA_ESPERA_MS})})()`,
  ].join("");
  return `<script>${js}</script>`;
}

/**
 * Reescreve o HTML em pedaços, do jeito que o SSR manda. Guarda os últimos
 * `RETENCAO` caracteres de cada pedaço: uma tag cortada entre dois pedaços
 * sempre começa nesse trecho, e só sai depois de completa.
 */
export function criarReescrita(): { pedaco: (texto: string) => string; fim: () => string } {
  const preloads: string[] = [];
  let resto = "";
  let trocouEntrada = false;
  const processar = (texto: string): string => {
    let saida = texto.replace(PRELOAD_DE_MODULO, (_tag, href: string) => {
      preloads.push(href);
      return "";
    });
    if (!trocouEntrada) {
      saida = saida.replace(SCRIPT_DE_ENTRADA, (_tag, src: string) => {
        trocouEntrada = true;
        return carregadorDepoisDaPintura(src, preloads);
      });
    }
    return saida;
  };
  return {
    pedaco(texto) {
      const tudo = processar(resto + texto);
      if (tudo.length <= RETENCAO) {
        resto = tudo;
        return "";
      }
      let corte = tudo.length - RETENCAO;
      // Não separa as duas metades de um par UTF-16 (emoji, por exemplo): cada
      // metade sozinha viraria U+FFFD no TextEncoder.
      const unidade = tudo.charCodeAt(corte);
      if (unidade >= 0xdc00 && unidade <= 0xdfff) corte -= 1;
      resto = tudo.slice(corte);
      return tudo.slice(0, corte);
    },
    fim() {
      const final = processar(resto);
      resto = "";
      return final;
    },
  };
}

/** Versão de uma vez só, para quem já tem o HTML inteiro (e para os testes). */
export function reescreverHtml(html: string): string {
  const r = criarReescrita();
  return r.pedaco(html) + r.fim();
}

export function comJsDepoisDaPintura(request: Request, response: Response): Response {
  if (request.method !== "GET" || response.status !== 200 || response.body === null)
    return response;
  if (!(response.headers.get("content-type") ?? "").includes("text/html")) return response;
  if (response.headers.has("content-encoding")) return response;
  const { pathname } = new URL(request.url);
  if (!ROTAS_COM_JS_DEPOIS_DA_PINTURA.some((r) => r.test(pathname))) return response;

  const reescrita = criarReescrita();
  const decodificador = new TextDecoder();
  const codificador = new TextEncoder();
  const corpo = response.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(bytes, controle) {
        const saida = reescrita.pedaco(decodificador.decode(bytes, { stream: true }));
        if (saida) controle.enqueue(codificador.encode(saida));
      },
      flush(controle) {
        const saida = reescrita.pedaco(decodificador.decode()) + reescrita.fim();
        if (saida) controle.enqueue(codificador.encode(saida));
      },
    }),
  );
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(corpo, { status: response.status, statusText: response.statusText, headers });
}
