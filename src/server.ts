import "./lib/error-capture";
import { paginaOlympus } from "./lib/olympus";
import { redirecionamentoPermanente } from "./lib/redirecionamentos";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { comJsDepoisDaPintura } from "./lib/js-depois-da-pintura";

/**
 * Teto de corpo aceito por este servidor, em bytes.
 *
 * O maior corpo legítimo do site é o formulário de candidatura: um currículo de
 * até 8 MB mais os campos de texto e o inchaço de
 * ~33% que o multipart/form-data cobra em base64 no pior caso. A folga de 4 MB
 * cobre isso com sobra.
 *
 * A checagem precisa morar AQUI, e não em `api.ts`: quando o handler do server
 * function roda, o framework já materializou o `FormData` inteiro na memória —
 * conferir o tamanho lá é teatro. Sem este corte, um POST de 1 GB em
 * `curriculo` derruba a instância que também serve o site público.
 */
/**
 * O NÚMERO É LITERAL, E NÃO IMPORTADO DE `lib/rh/tipos`, DE PROPÓSITO.
 *
 * Este arquivo é a ENTRADA de servidor. Tudo que ele importa entra no pedaço de
 * entrada do bundle — e importar o domínio do RH daqui arrastou o portal inteiro
 * para dentro dele. Com o grafo inchado, o fatiador passou a colocar helpers do
 * próprio framework (`createCsrfMiddleware`, `__exportAll`) nesse pedaço, que o
 * pedaço do framework então importava de volta: ciclo de ESM, símbolo indefinido
 * na hora do uso, e HTTP 500 em TODAS as rotas — inclusive a home, que não tem
 * nada a ver com o portal.
 *
 * O pior de tudo é que `npm run build` passava. A quebra só aparecia ao executar
 * o que o build produziu. Se mudar 8 MB em `TAMANHO_MAX_CURRICULO`, mude aqui
 * também — e depois RODE o build, não só compile.
 */
const TAMANHO_MAX_CURRICULO_BYTES = 8 * 1024 * 1024;

const TAMANHO_MAX_CORPO = TAMANHO_MAX_CURRICULO_BYTES + 4 * 1024 * 1024;

const METODOS_COM_CORPO = new Set(["POST", "PUT", "PATCH"]);

function corpoGrandeDemais(request: Request): boolean {
  if (!METODOS_COM_CORPO.has(request.method.toUpperCase())) return false;
  const declarado = request.headers.get("content-length");
  if (declarado === null) return false;
  const bytes = Number(declarado);
  return Number.isFinite(bytes) && bytes > TAMANHO_MAX_CORPO;
}

function respostaCorpoGrandeDemais(): Response {
  return new Response("Corpo do pedido grande demais.", {
    status: 413,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

/**
 * Cabeçalhos de segurança de base, nas respostas do servidor (HTML e APIs).
 *
 * Medido em 02/12/2026: produção só enviava HSTS. Sem CSP por enquanto — GTM e
 * Pixel injetam scripts de terceiros e uma política errada derrubaria a
 * medição (ver docs/auditoria/08-SEGURANCA.md). SAMEORIGIN, e não DENY, porque
 * /crc-institucional enquadra /crc-tour/ da própria origem.
 *
 * Aplicado aqui, e não em routeRules do Nitro, porque o preset da Vercel gera
 * uma rota de cabeçalho sem `continue` — validar esse roteamento exige deploy.
 */
export const CABECALHOS_DE_SEGURANCA: Readonly<Record<string, string>> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  /*
   * CSP EM MODO RELATÓRIO — não bloqueia nada. O navegador só avisa (console e
   * /api/csp-relatorio) o que a política BLOQUEARIA. Depois de algumas semanas
   * sem relatório legítimo, troca-se o nome do cabeçalho para aplicar.
   * 'unsafe-inline' em script porque GTM, Pixel, consentimento e a hidratação
   * do TanStack usam script inline; nonce é o passo seguinte.
   *
   * 03/12/2026: navegação real em produção (com e sem consentimento) só
   * acusou `pagead2.googlesyndication.com` (pings do Consent Mode do Ads) e
   * `analytics.google.com` (coleta do GA4) em connect-src. Os dois entraram.
   */
  "Content-Security-Policy-Report-Only": [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://pagead2.googlesyndication.com https://www.google-analytics.com https://googleads.g.doubleclick.net https://www.googleadservices.com https://connect.facebook.net",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' blob:",
    "connect-src 'self' https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://pagead2.googlesyndication.com https://www.googletagmanager.com https://*.doubleclick.net https://www.google.com https://www.facebook.com https://connect.facebook.net",
    "frame-src 'self' https://www.google.com https://www.googletagmanager.com https://td.doubleclick.net https://www.facebook.com",
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    "report-uri /api/csp-relatorio",
  ].join("; "),
};

export function comCabecalhosDeSeguranca(response: Response): Response {
  const faltando = Object.entries(CABECALHOS_DE_SEGURANCA).filter(
    ([nome]) => !response.headers.has(nome),
  );
  if (faltando.length === 0) return response;
  try {
    for (const [nome, valor] of faltando) response.headers.set(nome, valor);
    return response;
  } catch {
    // Headers imutáveis (resposta de fetch): copia para uma resposta nova.
    const headers = new Headers(response.headers);
    for (const [nome, valor] of faltando) headers.set(nome, valor);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }
}

/**
 * Cache de CDN para as páginas públicas que são iguais para todo visitante.
 *
 * Medido em 03/12/2026: a home saía da função a cada pedido (`x-vercel-cache:
 * MISS`, `max-age=0`), com TTFB de 290–370 ms medido daqui e 700–860 ms no
 * Lighthouse mobile. O HTML dessas rotas não depende de cookie nem de sessão
 * (o "aberto agora" é calculado no navegador), e cada deploy da Vercel limpa
 * o cache — então guardar 10 min na borda e servir velho por até um dia
 * enquanto revalida não publica nada errado por mais de um deploy.
 *
 * LISTA DE PERMITIDOS, e não de proibidos: /crc, /rh, /api, /carreiras (vagas
 * mudam) e /trabalhe-conosco nunca entram por acidente.
 */
const ROTAS_CACHEAVEIS = [
  /^\/$/u,
  // O índice /tratamentos (04/12/2026) e cada página de tratamento.
  /^\/tratamentos(\/[a-z0-9-]+)?$/u,
  // Biblioteca editorial (PR #18): só artigo aprovado vira rota; slug
  // desconhecido é 404, e 404 nunca vai para a borda (status !== 200).
  /^\/conteudo(\/[a-z0-9-]+)?$/u,
  /^\/(implante-dentario|clareamento-dental|limpeza-dental|ortodontia|odontopediatria|protese-dentaria|restauracao-dentaria|harmonizacao-facial|politica-de-privacidade|como-chegar|sobre|urgencia-odontologica|primeira-consulta|atendimento-acessivel|duvidas|convenios)$/u,
];
export const CACHE_DE_PAGINA_PUBLICA =
  "public, max-age=0, s-maxage=600, stale-while-revalidate=86400";

/**
 * A lista de permitidos protege contra ROTA nova, não contra mudança de
 * comportamento de uma rota já listada: se amanhã a home ganhar um banner
 * personalizado e declarar `private`/`no-store`, a borda não pode reescrever
 * isso como público com s-maxage (serviria a página de um visitante a outro).
 * Quem já decidiu o cache, ou varia por cookie/credencial, fica como está.
 */
function jaEPrivada(request: Request, response: Response): boolean {
  if (request.headers.has("authorization")) return true;
  if (/\b(private|no-store|no-cache)\b/iu.test(response.headers.get("cache-control") ?? ""))
    return true;
  return /\b(cookie|authorization)\b/iu.test(response.headers.get("vary") ?? "");
}

export function comCacheDePaginaPublica(request: Request, response: Response): Response {
  if (request.method !== "GET" || response.status !== 200) return response;
  if (!(response.headers.get("content-type") ?? "").includes("text/html")) return response;
  if (response.headers.has("set-cookie")) return response;
  if (jaEPrivada(request, response)) return response;
  const { pathname } = new URL(request.url);
  if (!ROTAS_CACHEAVEIS.some((r) => r.test(pathname))) return response;
  try {
    response.headers.set("Cache-Control", CACHE_DE_PAGINA_PUBLICA);
    return response;
  } catch {
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", CACHE_DE_PAGINA_PUBLICA);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }
}

/**
 * Previews e o domínio *.vercel.app de produção não podem competir com o
 * canônico (www.jpclinicaodontologica.com.br): o mesmo conteúdo em outro host é
 * conteúdo duplicado e, pior, pode ser indexado no lugar do site oficial.
 * Servidas a esse host, as respostas QUE PASSAM POR ESTE SERVIDOR (páginas SSR,
 * /llms*.txt, APIs) levam `X-Robots-Tag: noindex, nofollow`. Arquivos de
 * `public/` (sitemap.xml, robots.txt, imagens) saem direto da CDN e não
 * recebem o cabeçalho; o que importa — o HTML duplicado — está coberto. O
 * host canônico não é tocado.
 *
 * SÓ `Host` E A URL DECIDEM. `x-forwarded-host` vem do cliente em qualquer
 * proxy que não o sobrescreva: aceitá-lo deixaria um pedido ao host canônico
 * com `x-forwarded-host: x.vercel.app` receber noindex — e, numa rota com
 * s-maxage, gravar essa resposta na borda do domínio oficial.
 */
const NOINDEX_VERCEL_APP = "noindex, nofollow";

export function ehHostDeVercelApp(request: Request): boolean {
  const candidatos = [request.headers.get("host")];
  try {
    candidatos.push(new URL(request.url).host);
  } catch {
    /* URL inválida: fica só com os cabeçalhos. */
  }
  return candidatos.some((h) => {
    if (!h) return false;
    // Porta não conta.
    const host = h.trim().toLowerCase().replace(/:\d+$/u, "");
    return host === "vercel.app" || host.endsWith(".vercel.app");
  });
}

export function comNoindexEmVercelApp(request: Request, response: Response): Response {
  if (!ehHostDeVercelApp(request)) return response;
  try {
    response.headers.set("X-Robots-Tag", NOINDEX_VERCEL_APP);
    return response;
  } catch {
    const headers = new Headers(response.headers);
    headers.set("X-Robots-Tag", NOINDEX_VERCEL_APP);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }
}

/**
 * MARCADOR DE VERSÃO: `X-JP-Build: <sha curto>` em toda resposta deste servidor.
 *
 * O deploy é pela CLI e a API de deployments do GitHub está parada, então nada
 * observável dizia qual commit estava no ar. O SHA entra no build (`define` de
 * vite.config.ts, vindo de JP_BUILD_SHA, da Vercel ou de `git rev-parse`) e
 * volta aqui. Sem SHA conhecido, o cabeçalho NÃO é enviado: o monitor trata a
 * ausência como "build não identificado" e não reprova.
 *
 * O cabeçalho acompanha o HTML guardado na borda, e isso é o correto: ele
 * identifica o deploy que GEROU aquela resposta. Só 7 a 40 hex minúsculos
 * passam; qualquer outra coisa é descartada (nada de texto livre num header).
 */
export const CABECALHO_DE_BUILD = "X-JP-Build";

export function shaCurtoDoBuild(valor: unknown): string | null {
  const v = typeof valor === "string" ? valor.trim().toLowerCase() : "";
  return /^[0-9a-f]{7,40}$/u.test(v) ? v.slice(0, 12) : null;
}

/** Lido na carga do módulo: `import.meta.env.VITE_JP_BUILD_SHA` vira literal no build. */
const SHA_DO_BUILD = shaCurtoDoBuild(import.meta.env["VITE_JP_BUILD_SHA"] as unknown);

export function comMarcadorDeBuild(
  response: Response,
  sha: string | null = SHA_DO_BUILD,
): Response {
  if (sha === null) return response;
  try {
    response.headers.set(CABECALHO_DE_BUILD, sha);
    return response;
  } catch {
    const headers = new Headers(response.headers);
    headers.set(CABECALHO_DE_BUILD, sha);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      // Antes de qualquer coisa: recusar o corpo grande demais sem lê-lo.
      if (corpoGrandeDemais(request)) {
        return comMarcadorDeBuild(
          comNoindexEmVercelApp(request, comCabecalhosDeSeguranca(respostaCorpoGrandeDemais())),
        );
      }

      // URL que saiu do ar e tem página equivalente: 308 antes de qualquer render.
      const pagina = redirecionamentoPermanente(request) ?? paginaOlympus(request);
      if (pagina) {
        return comMarcadorDeBuild(
          comNoindexEmVercelApp(
            request,
            comCabecalhosDeSeguranca(comCacheDePaginaPublica(request, pagina)),
          ),
        );
      }

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return comMarcadorDeBuild(
        comNoindexEmVercelApp(
          request,
          comCabecalhosDeSeguranca(
            comCacheDePaginaPublica(
              request,
              comJsDepoisDaPintura(request, await normalizeCatastrophicSsrResponse(response)),
            ),
          ),
        ),
      );
    } catch (error) {
      console.error(error);
      return comMarcadorDeBuild(
        comNoindexEmVercelApp(
          request,
          comCabecalhosDeSeguranca(
            new Response(renderErrorPage(), {
              status: 500,
              headers: { "content-type": "text/html; charset=utf-8" },
            }),
          ),
        ),
      );
    }
  },
};
