/**
 * OS SCRIPTS DE MEDIÇÃO QUE VÃO AO `<head>` — montados, nunca digitados.
 *
 * ============================================================================
 *  A ORDEM AQUI É O PRODUTO. Se ela inverter, o consentimento não vale nada.
 *
 *    1. `dataLayer` existe
 *    2. `consent default` = tudo negado
 *    3. a escolha já guardada, se houver, sobe como `consent update`
 *    4. só então o GTM carrega
 *
 *  O Consent Mode só respeita o padrão que já estava no `dataLayer` quando o
 *  container subiu. Carregar o GTM antes do passo 2 significa medir primeiro e
 *  perguntar depois — que é exatamente o que a LGPD não permite e o que um
 *  banner bonito costuma esconder.
 * ============================================================================
 *
 * POR QUE O PASSO 3 LÊ `localStorage` DENTRO DE UM SCRIPT INLINE, e isso não
 * quebra a hidratação: o React compara o *texto* do script, que é idêntico no
 * servidor e no navegador. O que ele faz em tempo de execução é problema do
 * navegador, não da árvore do React. Sem esse passo, quem já aceitou receberia
 * "negado" por alguns segundos a cada carregamento, e o Google trataria a visita
 * como sem consentimento.
 */

import { CLINICA } from "@/lib/jp";
import { ehPaginaSensivel, PREFIXOS_SENSIVEIS, REGEX_ROTA_INTERNA, ROTAS_PAGAS } from "./rotas";

/**
 * OS IDs SÃO VALIDADOS ANTES DE ENTRAR NO SCRIPT, e não por preciosismo.
 *
 * O valor vem de variável de ambiente e é INTERPOLADO DENTRO DE UM `<script>`.
 * Um valor com aspas e parêntese fecharia a chamada e executaria o resto — a
 * definição de XSS, com a agravante de o vetor ser o painel da Vercel. Com o
 * formato fixado, o pior que uma variável errada causa é não carregar nada.
 */
const FORMATO_GTM = /^GTM-[A-Z0-9]{4,12}$/u;
const FORMATO_PIXEL = /^[0-9]{10,20}$/u;

/**
 * O nome tem de aparecer por extenso — `import.meta.env.VITE_GTM_ID` —, e não
 * atrás de uma variável: o Vite faz substituição TEXTUAL em tempo de build.
 * `import.meta.env[chave]` não é substituído por nada, e em produção o valor
 * chegaria vazio sem erro nenhum. É o tipo de defeito que só aparece no ar.
 */
function limpo(bruto: string | undefined): string {
  return typeof bruto === "string" ? bruto.trim() : "";
}

export function idDoGTM(): string | null {
  const id = limpo(import.meta.env.VITE_GTM_ID);
  return FORMATO_GTM.test(id) ? id : null;
}

export function idDoPixel(): string | null {
  const id = limpo(import.meta.env.VITE_META_PIXEL_ID);
  return FORMATO_PIXEL.test(id) ? id : null;
}

/**
 * Passos 1 a 3. Vai ao `<head>` SEMPRE, mesmo sem GTM configurado.
 *
 * Sem container, ele só cria um array e guarda a escolha — três linhas inertes.
 * Mas é o que faz o site já estar correto no dia em que alguém colar o ID: não
 * existe uma segunda tarefa de "ligar o consentimento depois".
 */
export const SCRIPT_CONSENTIMENTO = [
  "window.dataLayer=window.dataLayer||[];",
  "function gtag(){dataLayer.push(arguments);}",
  // `wait_for_update` dá 500ms para o passo 3 (ou para o banner) chegar antes
  // de o GTM decidir o que fazer. Sem isso, uma tag rápida dispara negada e a
  // atualização chega tarde demais para ela.
  "gtag('consent','default',{ad_storage:'denied',analytics_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',wait_for_update:500});",
  "try{var c=localStorage.getItem('jp:consentimento');",
  // ad_personalization fica negado mesmo com o aceite (site de saúde: nada de
  // remarketing por interesse em tratamento). Ver `sinais()` em consentimento.ts.
  "if(c==='aceito'){gtag('consent','update',{ad_storage:'granted',analytics_storage:'granted',ad_user_data:'denied',ad_personalization:'denied'});}",
  "}catch(e){}",
].join("");

/**
 * Os cliques feitos ANTES de o React hidratar.
 *
 * O ouvinte de conversão (`RastreioDeContato`) só existe depois da hidratação,
 * e num celular lento isso leva segundos. Quem tocava no WhatsApp do topo
 * nesse intervalo abria a conversa sem gerar `generate_lead`: o lead mais
 * rápido, justamente o mais quente, sumia da medição. Este script, no
 * `<head>`, só ANOTA o link clicado (não decide nada, não envia nada); ao
 * montar, o rastreio desliga esta escuta e processa a fila com a mesma regra
 * dos cliques normais. Sem React, a fila fica parada e não pesa nada.
 */
export const NOME_FILA_DE_CLIQUES = "__jpPararCliquesAntes";

/**
 * O TRECHO QUE DECIDE, EM TEMPO DE EXECUÇÃO, SE A URL É FERRAMENTA INTERNA
 * (`/rh`, `/crc`). Vem de `REGEX_ROTA_INTERNA`, a mesma regra do resto do
 * código. Tolera `window.location` ausente (ambientes de teste): sem URL, não é
 * interna.
 */
const E_ROTA_INTERNA = `var q=(window.location&&window.location.pathname)||'';var I=/${REGEX_ROTA_INTERNA.source}/.test(q);`;

/**
 * O toque no botão "Menu" antes da hidratação (PERF-01.f). O botão sai no HTML
 * sem `onClick`; sem isto o primeiro toque se perdia. A escuta só guarda a
 * PARIDADE dos toques (dois toques = abriu e fechou) e NÃO entra na fila de
 * links: o rastreio de contato continua vendo só `<a>`. O `Header` consome o
 * valor uma única vez ao montar (e tolera a função ausente nas rotas internas,
 * onde o snippet inteiro sai cedo).
 */
export const NOME_TOQUE_NO_MENU_ANTES = "__jpToqueNoMenuAntes";

export const SCRIPT_CLIQUES_ANTES = [
  `(function(){${E_ROTA_INTERNA}if(I)return;var f=[],m=false;`,
  "function o(e){var t=e.target;if(!t||!t.closest)return;",
  "if(t.closest('button[aria-controls=\"menu-mobile\"]')){m=!m;return;}",
  "var a=t.closest('a[href]');if(a)f.push(a);}",
  "document.addEventListener('click',o,true);",
  `window.${NOME_FILA_DE_CLIQUES}=function(){document.removeEventListener('click',o,true);var r=f.slice();f.length=0;return r;};`,
  `window.${NOME_TOQUE_NO_MENU_ANTES}=function(){var r=m;m=false;return r;};`,
  "})();",
].join("");

/** Passo 4. Devolve `null` quando não há ID — e aí nada é pedido à rede. */
export function scriptDoGTM(): string | null {
  const id = idDoGTM();
  if (id === null) return null;

  /*
   * O snippet oficial, com UMA diferença: o gtm.js só é pedido na primeira
   * interação ou 8 s depois do `load` (em ociosidade, com teto de 2 s).
   *
   * Medido em produção em 03/12/2026 (Lighthouse mobile): o GTM ocupava
   * 580–760 ms da thread principal justamente enquanto a foto do topo, já
   * baixada, esperava para ser pintada — LCP da home entre 3,5 e 8,8 s.
   * `async` evita bloquear o parser, mas não evita disputar a thread.
   *
   * Em 04/12/2026, com o teto de 1,5 s depois do `load`, o GTM e as duas
   * Google tags (GA4 e Ads) ainda somavam ~1,1 s de thread entre 3,3 e 4,8 s
   * e empurravam o TTI para 9,8 s (TBT da home 1.670 ms). Os 8 s tiram esse
   * custo da janela de carregamento: o último trabalho próprio da página
   * termina por volta de 6,5 s depois do início no Lighthouse mobile, e o
   * load chega aos ~4,4 s.
   *
   * Clique/toque/tecla em um LINK (WhatsApp, telefone, mapa) carrega na hora,
   * na fase de captura, antes de a navegação acontecer. Outra interação
   * (rolar, tocar fora de link) agenda a carga para a próxima ociosidade,
   * uma vez só.
   *
   * Clique em link ANTES de o GTM rodar: as conversões do Google Ads do
   * contêiner (telefone e WhatsApp) usam o gatilho nativo "Clique – Somente
   * links", cujo ouvinte só existe depois que o gtm.js executa — o toque
   * pede o gtm.js, mas o `click` chega antes dele. Por isso, enquanto
   * `google_tag_manager[id]` não existe, o snippet empurra no `dataLayer` o
   * mesmo `gtm.linkClick` que o GTM empurraria (elemento, URL, id, classes,
   * alvo), e o GTM o processa ao chegar. Sem `gtm.triggers`, que o gatilho
   * aceita vazio. Depois que o GTM roda, o snippet não empurra nada: o
   * ouvinte nativo cuida, sem contagem dupla.
   *
   * O que NÃO se perde: o `gtm.start` é gravado na hora (o tempo de carga
   * continua certo) e tudo o que for empurrado no `dataLayer` antes de o
   * GTM chegar fica na fila e é processado quando ele chega — o
   * `generate_lead` do site e o `gtm.linkClick` acima. O consentimento
   * (default e update) já está no `<head>`, antes daqui. O que pode se
   * perder: o page_view de quem fecha a aba nos primeiros ~8 s depois do
   * load sem rolar nem tocar em nada.
   */
  return [
    // Rota interna (/rh, /crc): o GTM nem carrega nem empurra nada, nem o
    // `gtm.start`. A decisão é pela URL real, em tempo de execução.
    `(function(w,d,s,l,i){function I(){return /${REGEX_ROTA_INTERNA.source}/.test((w.location&&w.location.pathname)||'');}if(I())return;`,
    "w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});",
    "function c(){if(w.__jpGtm||I()||(typeof permitido==='function'&&!permitido()))return;w.__jpGtm=1;var j=d.createElement(s);j.async=true;",
    "j.src='https://www.googletagmanager.com/gtm.js?id='+i;d.head.appendChild(j);}",
    "function a(t){(w.requestIdleCallback||function(f){setTimeout(f,1)})(c,{timeout:t});}",
    "var p=0;function g(e){if(w.__jpGtm)return;var x=e&&e.target,k=x&&x.closest&&x.closest('a[href]');",
    "if(k){c();return;}if(!p){p=1;a(2000);}}",
    "function f(){setTimeout(function(){a(2000);},8000);}",
    "if(d.readyState==='complete')f();else w.addEventListener('load',f);",
    "['pointerdown','keydown','touchstart','scroll'].forEach(function(e){w.addEventListener(e,g,{passive:true,capture:true});});",
    "function n(e){if(I()||(typeof permitido==='function'&&!permitido()))return;var m=w.google_tag_manager;if(m&&m[i])return;var x=e&&e.target,k=x&&x.closest&&x.closest('a[href]');if(!k)return;",
    "var url=(k.href||'').split('?')[0].split('#')[0];",
    `if(!${JSON.stringify([CLINICA.whatsappHref, CLINICA.telefoneHref, CLINICA.telefoneFixoHref])}.includes(url))return;`,
    "w[l].push({event:'gtm.linkClick','gtm.elementUrl':url});c();}",
    "w.addEventListener('click',n,true);",
    `})(window,document,'script','dataLayer','${id}');`,
  ].join("");
}

/**
 * Decide se o Pixel da Meta pode carregar NESTA URL. Pura, para o teste provar
 * a regra sem navegador; o script inline abaixo repete exatamente a mesma
 * decisão com os mesmos dados (`ROTAS_PAGAS`, `PREFIXOS_SENSIVEIS`), e
 * `scripts-pixel.test.ts` roda os dois sobre as mesmas URLs.
 *
 * Fica de fora:
 *   - páginas que revelam saúde só pelo caminho (`ehPaginaSensivel`);
 *   - qualquer URL com `utm_term`: em busca paga ele é a palavra digitada
 *     ("implante dentário", "gengiva sangrando"), e o Pixel manda a URL inteira
 *     (`dl`) junto do `PageView`. Aqui a página poderia até ser a home.
 */
export function decidirCargaDoPixel(
  pathname: string,
  search = "",
): { carregar: true } | { carregar: false; motivo: "pagina_sensivel" | "utm_term" } {
  if (ehPaginaSensivel(pathname)) return { carregar: false, motivo: "pagina_sensivel" };
  if (/[?&]utm_term=/u.test(search)) return { carregar: false, motivo: "utm_term" };
  return { carregar: true };
}

/**
 * O Pixel da Meta.
 *
 * TRÊS PROTEÇÕES, nesta ordem, todas antes de qualquer pedido à Meta:
 *
 *   1. A GUARDA. Em página que revela saúde (ver `decidirCargaDoPixel`) o
 *      script retorna sem nem baixar o `fbevents.js`: não há o que vazar
 *      porque não há Pixel. Como o `<head>` é idêntico no servidor e no
 *      navegador, a decisão é tomada em tempo de execução, pela URL real.
 *   2. `fbq('consent','revoke')` quando a escolha não é "aceito": o Pixel
 *      guarda os eventos e só envia se o consentimento vier depois. Sem essa
 *      linha o `PageView` do próprio `init` viajaria antes de qualquer pergunta.
 *   3. `autoConfig` DESLIGADO antes do `init`. A configuração automática lê o
 *      DOM sozinha (rótulos de botões, campos de formulário, metadados) e
 *      manda à Meta o que nunca revisamos. Só vai o que nós empurramos.
 *
 * Mesmo carregado numa página neutra, a navegação interna (SPA) para uma página
 * sensível não envia nada: `rastrear` não chama `fbq` ali (ver `eventos.ts`).
 */
export function scriptDoPixel(): string | null {
  const id = idDoPixel();
  if (id === null) return null;

  return [
    "(function(){var p=location.pathname.replace(/\\/+$/,'')||'/';",
    `var R=${JSON.stringify(Object.keys(ROTAS_PAGAS))},X=${JSON.stringify(PREFIXOS_SENSIVEIS)};`,
    "if(R.indexOf(p)>-1)return;",
    "for(var i=0;i<X.length;i++){if(p==='/'+X[i]||p.indexOf('/'+X[i]+'/')===0)return;}",
    "if(/[?&]utm_term=/.test(location.search))return;",
    "!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?",
    "n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;",
    "n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;",
    "t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}",
    "(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');",
    "try{if(localStorage.getItem('jp:consentimento')!=='aceito'){fbq('consent','revoke');}}catch(e){fbq('consent','revoke');}",
    `fbq('set','autoConfig',false,'${id}');`,
    `fbq('init','${id}');fbq('track','PageView');`,
    "})();",
  ].join("");
}

// A mesma lista decide o que entra no HTML e o que pode executar no navegador.
const ROTAS_COM_MEDICAO = ["/", "/sobre", "/como-chegar"];

export function scriptsDeMedicao(pathname: string | undefined): { children: string }[] {
  if (!pathname || !ROTAS_COM_MEDICAO.includes(pathname)) return [];
  return [...protegerMedicao(scriptDoGTM(), "Gtm"), ...protegerMedicao(scriptDoPixel(), "Pixel")];
}

/**
 * Tags externas só iniciam em uma página institucional limpa e após aceite.
 * O evento cobre o primeiro aceite na própria página. A escolha já gravada
 * cobre visitas seguintes e o carregamento falha fechado sem armazenamento.
 */
export function protegerMedicao(
  script: string | null,
  tag: "Gtm" | "Pixel",
): { children: string }[] {
  if (script === null) return [];
  const children = [
    // O head pode ser reinserido ao voltar de uma página clínica via SPA.
    `(function(){if(window.__jpGuarda${tag})return;window.__jpGuarda${tag}=1;var iniciado=false;`,
    "function permitido(){var u=window.location;",
    `if(!${JSON.stringify(ROTAS_COM_MEDICAO)}.includes(u.pathname)||u.search||u.hash)return false;`,
    "try{if(localStorage.getItem('jp:consentimento')!=='aceito')return false;",
    "if(document.referrer){var r=new URL(document.referrer);if(r.pathname!=='/'||r.search)return false;}return true;}catch(e){return false;}}",
    "function iniciar(){if(iniciado||!permitido())return;iniciado=true;",
    script,
    "}",
    "window.addEventListener('jp:preferencias',iniciar);iniciar();})();",
  ].join("");
  return [{ children }];
}
