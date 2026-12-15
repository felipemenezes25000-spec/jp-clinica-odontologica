import { expect, test, type Page } from "@playwright/test";

/**
 * O CAMINHO INTEIRO DO TRÁFEGO PAGO — anúncio, landing, WhatsApp.
 *
 * ============================================================================
 *  O QUE ESTES TESTES PROVAM QUE NENHUM TESTE DE UNIDADE PROVA.
 *
 *  `atribuicao.test.ts` prova que a função lê `gclid` de uma string. Isso não
 *  responde às perguntas que custam dinheiro:
 *
 *    o SSR entrega a página, ou o robô do Google Ads vê uma casca vazia?
 *    o `gclid` sobrevive ao React hidratar por cima?
 *    o CTA que aparece DEPOIS de rolar a página fala de implante?
 *    um clique produz UM lead, ou três?
 *    com o consentimento recusado, o WhatsApp ainda abre?
 *
 *  Cada uma dessas é um caminho inteiro — navegador, rota, hidratação, ouvinte
 *  de clique, `dataLayer` — e nenhuma delas cabe num teste de função pura.
 * ============================================================================
 *
 * O SERVIDOR NÃO TEM CRC, NEM GTM, NEM PIXEL — ver `scripts/servidor-site-e2e.mjs`.
 * É o ambiente que a campanha vai encontrar na primeira fase, e o `dataLayer`
 * continua sendo um array comum, que é o que permite contar eventos sem depender
 * do Google.
 */

const URL_ANUNCIO =
  "/implante-dentario?utm_source=google&utm_medium=cpc&utm_campaign=implante_search&utm_content=a01&gclid=TEST123";

// A rota curta usa a landing de anúncio e a canônica usa a interface pública.
const LP_CURTA = "/ortodontia";
const ORGANICA = "/tratamentos/ortodontia";

type EventoDataLayer = Record<string, unknown>;

/** Lê o `dataLayer` como ele está. O comando de consentimento entra como
 *  `arguments` (o formato que o Google lê); só os objetos com `event` são
 *  eventos nossos. */
async function eventos(page: Page): Promise<EventoDataLayer[]> {
  return page.evaluate(() => {
    const camada = (window as unknown as { dataLayer?: unknown[] }).dataLayer ?? [];
    return camada.filter(
      (e): e is Record<string, unknown> =>
        typeof e === "object" && e !== null && !Array.isArray(e) && "event" in e,
    );
  });
}

async function nomesDeEventos(page: Page): Promise<string[]> {
  return (await eventos(page)).map((e) => String(e["event"]));
}

/**
 * Espera o evento aparecer, em vez de ler o `dataLayer` na hora.
 *
 * `page.goto` devolve no `load`; os eventos saem de um `useEffect`, ou seja,
 * DEPOIS da hidratação. Ler imediatamente é uma corrida — e ela se comporta
 * como corrida: na primeira execução desta suíte, quatro das oito rotas pagas
 * passaram e três falharam, sem nenhuma diferença entre elas além do tempo que
 * o React levou. Um teste que depende de qual página hidratou mais rápido é um
 * teste que as pessoas aprendem a reexecutar.
 */
async function esperarEvento(page: Page, nome: string): Promise<void> {
  await expect
    .poll(async () => (await nomesDeEventos(page)).filter((e) => e === nome).length, {
      timeout: 10_000,
    })
    .toBeGreaterThan(0);
}

/**
 * O primeiro CTA de WhatsApp **visível**.
 *
 * `:visible` não é preciosismo: no celular o primeiro `a[href*="wa.me"]` do
 * documento é o do cabeçalho, que só aparece a partir de `xl`. Sem o filtro, a
 * suíte mobile testava um elemento que a pessoa nunca vê — e sete testes
 * reprovaram por isso, todos apontando para um link oculto.
 */
function ctaWhatsApp(page: Page) {
  return page.locator('a[href*="wa.me"]:visible').first();
}

/** Lê a mensagem pré-preenchida que a recepção receberia. */
async function mensagemDoPrimeiroCTA(page: Page): Promise<string> {
  const cta = ctaWhatsApp(page);
  await expect(cta).toBeVisible();
  const href = (await cta.getAttribute("href")) ?? "";
  return decodeURIComponent(href.split("text=")[1] ?? "");
}

/**
 * Impede a navegação do clique sem impedir o ouvinte de medir.
 *
 * O CTA é `target="_blank"` para o `wa.me`. Deixá-lo abrir levaria o teste para
 * fora do site (e, em CI, para um domínio que não responde). O `preventDefault`
 * entra na fase de BOLHA, depois do ouvinte de captura do site — então o evento
 * é contado exatamente como seria num clique de verdade.
 */
async function bloquearNavegacao(page: Page): Promise<void> {
  await page.evaluate(() => {
    document.addEventListener(
      "click",
      (e) => {
        const alvo = e.target;
        if (alvo instanceof Element && alvo.closest('a[href*="wa.me"]')) e.preventDefault();
      },
      { capture: false },
    );
  });
}

test.describe("a landing page de anúncio", () => {
  test("responde, tem H1 e sobrevive ao SSR", async ({ page }) => {
    const resposta = await page.goto(URL_ANUNCIO);
    expect(resposta?.status()).toBe(200);

    // O H1 precisa estar no HTML SERVIDO: o robô do Google Ads que avalia a
    // experiência na landing não espera hidratação.
    const html = await (await page.request.get(URL_ANUNCIO)).text();
    expect(html).toContain("<h1");
    expect(html.toLowerCase()).toContain("implante");

    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("main")).toBeVisible();
  });

  test("não derruba o console", async ({ page }) => {
    const erros: string[] = [];
    page.on("pageerror", (e) => erros.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") erros.push(m.text());
    });

    await page.goto(URL_ANUNCIO);
    await page.waitForLoadState("networkidle");

    expect(erros).toEqual([]);
  });

  test("no modo anúncio não oferece outros tratamentos", async ({ page }) => {
    await page.goto(URL_ANUNCIO);
    // O cross-sell é a maior saída de uma LP paga: quem clicou em implante não
    // pode terminar a página sendo convidado a ler sobre ortodontia.
    await expect(page.getByText("Outros caminhos de cuidado")).toHaveCount(0);
    await page.goto(LP_CURTA);
    await expect(page.getByText("Outros caminhos de cuidado")).toHaveCount(0);

    await expect(page.locator('header a[href^="/tratamentos/"]')).toHaveCount(0);
    await page.goto(ORGANICA);
    await expect(
      page.locator('#treat-menu a[href="/tratamentos/implantes-dentarios"]'),
    ).toHaveCount(1);
    await expect(page.locator('main a[href="/tratamentos"]').first()).toBeVisible();
  });
});

/**
 * O MODO ANÚNCIO — o que a primeira dobra precisa dizer.
 *
 * Cada asserção aqui corresponde a uma pergunta que a pessoa que clicou no
 * anúncio faz nos primeiros segundos: "é disso que eu preciso?", "é perto de
 * mim?", "dá para confiar?", "como falo com eles?". Se a resposta não estiver
 * na primeira dobra, o clique já foi pago e a pessoa volta para a busca.
 */
test.describe("o modo anúncio da landing de implante", () => {
  test("o H1 comunica o procedimento E o bairro", async ({ page }) => {
    await page.goto(URL_ANUNCIO);

    const h1 = page.locator("h1");
    await expect(h1).toHaveCount(1);
    const texto = ((await h1.textContent()) ?? "").toLowerCase();

    // As duas coisas que a pessoa digitou na busca.
    expect(texto).toContain("implante");
    expect(texto).toContain("freguesia do ó");
  });

  test("o H1 sai no HTML SERVIDO — o robô do Google Ads não hidrata", async ({ page }) => {
    const html = await (await page.request.get(URL_ANUNCIO)).text();
    const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/u.exec(html)?.[1] ?? "";
    const limpo = h1.replace(/<[^>]*>/gu, " ").toLowerCase();

    expect(limpo).toContain("implante");
    expect(limpo).toContain("freguesia do ó");
  });

  test("a orgânica NÃO usa o H1 de anúncio — o modo é o que muda", async ({ page }) => {
    const h1 = async () => ((await page.locator("h1").textContent()) ?? "").toLowerCase();

    await page.goto(LP_CURTA);
    expect(await h1()).toContain("ortodontia");
    expect(await h1()).toContain("freguesia do ó");

    await page.goto(ORGANICA);
    const texto = await h1();
    expect(texto).toContain("ortodontia");
    // A orgânica abre com o nome do tratamento, não com o bairro.
    expect(texto).not.toContain("freguesia do ó");
  });

  test("o CTA do hero é específico do tratamento", async ({ page }) => {
    await page.goto(URL_ANUNCIO);

    /*
     * O CTA DO HERO, e nao `ctaWhatsApp` — que devolve o primeiro link visivel
     * e no desktop e o do CABECALHO. O do cabecalho e generico de proposito:
     * ele acompanha a pessoa pelo site inteiro e nao pertence a uma pagina.
     * O especifico e o da primeira dobra, dentro do `main`.
     */
    const heroCta = page.locator('main a.button-primary[href*="wa.me"]').first();
    await expect(heroCta).toBeVisible();
    expect(((await heroCta.textContent()) ?? "").toLowerCase()).toContain("implante");

    // O rótulo informa sobre a página. A mensagem externa mantém o pedido genérico.
    const msg = decodeURIComponent(
      ((await heroCta.getAttribute("href")) ?? "").split("text=")[1] ?? "",
    );
    expect(msg.toLowerCase()).not.toMatch(/implante|ref\.:/iu);
  });

  test("a localização aparece na primeira dobra, fora do rodapé", async ({ page }) => {
    await page.goto(URL_ANUNCIO);

    const main = page.locator("main");
    await expect(main.getByText("Vila Bruna", { exact: false }).first()).toBeVisible();
    await expect(main.getByText("Freguesia do Ó", { exact: false }).first()).toBeVisible();
  });

  test("a prova social real continua acima da dobra", async ({ page }) => {
    await page.goto(URL_ANUNCIO);

    /*
     * POR FORMA, E NÃO POR VALOR.
     *
     * Este teste digitava "4,6" e "192". O volume de avaliações sobe toda
     * semana — passou para 193 em 15/09/2026 — e no dia seguinte o teste ficava
     * vermelho sem nada ter quebrado na página. Um invariante que precisa de
     * manutenção semanal deixa de ser lido e passa a ser silenciado.
     *
     * Importar `AVALIACOES` de `@/lib/jp` resolveria a duplicação, mas não dá:
     * aquele módulo importa os retratos em .webp, e o transform do Playwright
     * tenta ler a imagem como JavaScript.
     *
     * Então a pergunta vira a que o teste sempre quis fazer: o selo de prova
     * social está acima da dobra? Nota com vírgula decimal e um volume de dois
     * a quatro dígitos seguido de "avaliações". Qual número, é assunto de
     * `AVALIACOES`, e a home já cobre isso.
     */
    const main = page.locator("main");
    await expect(main.getByText(/\b[45],\d\b/u).first()).toBeVisible();
    await expect(main.getByText(/\b\d{2,4}\s+avaliações\b/u).first()).toBeVisible();
  });

  test("não há saída para 'Todos os tratamentos' na LP paga", async ({ page }) => {
    await page.goto(URL_ANUNCIO);
    await expect(page.getByRole("link", { name: /todos os tratamentos/iu })).toHaveCount(0);
    await page.goto(LP_CURTA);
    await expect(page.getByRole("link", { name: /todos os tratamentos/iu })).toHaveCount(0);

    // Na orgânica ela continua: quem chegou pela busca pode estar comparando.
    await page.goto(ORGANICA);
    await expect(page.locator('#nav a[href="/tratamentos"]')).toHaveText(/todos os tratamentos/iu);
  });

  test("o cabeçalho da LP paga não serve os seis caminhos de fuga", async ({ page }) => {
    await page.goto(URL_ANUNCIO);
    /*
     * `locator`, e nao `getByRole`: no celular a nav do desktop existe no DOM
     * com `display:none`, e `getByRole` so enxerga a arvore de acessibilidade —
     * ela devolveria 0 nas duas paginas e o teste passaria sem testar nada.
     * Aqui a pergunta e se os links ESTAO NO HTML, que e o que o robo do Google
     * Ads le e o que uma pessoa alcanca ao ampliar a janela.
     */
    await expect(page.locator('nav[aria-label="Navegação principal"]')).toHaveCount(0);

    // E o que NÃO pode sair continua: marca, telefone e o CTA.
    await expect(page.locator("header").getByRole("link", { name: /JP/iu }).first()).toBeVisible();
    // Mais de um: a barra de cima tem o telefone e o menu do celular repete.
    // O que importa e que exista pelo menos um caminho, nao quantos.
    expect(await page.locator('header a[href^="tel:"]').count()).toBeGreaterThan(0);
    expect(await page.locator('header a[href*="wa.me"]').count()).toBeGreaterThan(0);
  });

  test("a home e a orgânica continuam com a navegação completa", async ({ page }) => {
    for (const rota of ["/", ORGANICA]) {
      await page.goto(rota);
      const nav = page.locator('nav[aria-label="Principal"]');
      await expect(nav).toHaveCount(1);
      for (const destino of ["/tratamentos", "/carreiras", "/conteudo"]) {
        await expect(nav.locator(`a[href="${destino}"]`)).toHaveCount(1);
      }
    }
  });

  test("nenhuma promessa de resultado entrou na LP", async ({ page }) => {
    await page.goto(URL_ANUNCIO);
    const texto = ((await page.locator("main").textContent()) ?? "").toLowerCase();

    // Resolução CFO 196/2019 — e a tentação de escrever isto numa LP é grande.
    for (const proibido of [
      "resultado garantido",
      "sem dor",
      "indolor",
      "últimas vagas",
      "promoção",
      "melhor clínica",
      "sorriso perfeito",
    ]) {
      expect(texto).not.toContain(proibido);
    }
  });
});

test.describe("a atribuição da campanha", () => {
  test("o identificador da campanha fica fora do armazenamento da sessão", async ({ page }) => {
    await page.goto(URL_ANUNCIO);
    await esperarEvento(page, "treatment_view");
    expect(await page.evaluate(() => sessionStorage.getItem("jp:atribuicao"))).toBeNull();
  });

  test("limpa o registro de atribuição de uma visita anterior", async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem("jp:atribuicao", "legado"));
    await page.goto(URL_ANUNCIO);
    await esperarEvento(page, "treatment_view");
    expect(await page.evaluate(() => sessionStorage.getItem("jp:atribuicao"))).toBeNull();
  });

  test("o gclid não vaza para a mensagem do paciente", async ({ page }) => {
    await page.goto(URL_ANUNCIO);
    const mensagem = await mensagemDoPrimeiroCTA(page);

    expect(mensagem).not.toContain("TEST123");
    expect(mensagem).not.toContain("gclid");
    expect(mensagem).not.toContain("utm_");
  });
});

test.describe("WhatsApp nas páginas de anúncio", () => {
  for (const destino of [URL_ANUNCIO, "/implante-dentario"]) {
    test(`mensagens neutras em ${destino}`, async ({ page }) => {
      await page.goto(destino);
      const links = page.locator('a[href*="wa.me"]');
      await expect(links.first()).toBeAttached();
      for (const href of await links.evaluateAll((itens) =>
        itens.map((a) => a.getAttribute("href") ?? ""),
      )) {
        const mensagem = new URL(href).searchParams.get("text");
        expect(mensagem).toBeTruthy();
        expect(mensagem).not.toMatch(/implante|ref\.:|gclid|utm_/iu);
      }
    });
  }
});

test.describe("dupla contagem — o teste que não pode ficar verde por acaso", () => {
  test("um clique em Agendar produz UM generate_lead, e nada mais", async ({ page }) => {
    await page.goto(URL_ANUNCIO);
    // A view prova que o React já hidratou — sem isso o clique pode chegar
    // antes de o ouvinte existir, e o teste mediria a ausência dele.
    await esperarEvento(page, "treatment_view");
    await bloquearNavegacao(page);

    const antes = await nomesDeEventos(page);
    expect(antes.filter((e) => e === "generate_lead")).toHaveLength(0);

    await ctaWhatsApp(page).click();

    const depois = await nomesDeEventos(page);
    const novos = depois.slice(antes.length);

    // A asserção é a CONTAGEM. Um clique, um evento — não um Contact mais dois
    // Leads, que era o que acontecia.
    expect(novos).toHaveLength(1);
    expect(novos[0]).toBe("generate_lead");
  });

  test("o evento de contato informa o canal sem identificar tratamento ou campanha", async ({
    page,
  }) => {
    await page.goto(URL_ANUNCIO);
    await esperarEvento(page, "treatment_view");
    await bloquearNavegacao(page);
    await ctaWhatsApp(page).click();

    const lead = (await eventos(page)).find((e) => e["event"] === "generate_lead");
    expect(lead).toBeDefined();
    expect(lead).not.toHaveProperty("treatment");
    expect(lead?.["channel"]).toBe("whatsapp");
    expect(lead).not.toHaveProperty("utm_campaign");
    expect(lead).not.toHaveProperty("utm_content");
    expect(lead).not.toHaveProperty("gclid");
    // O gancho para a Conversion API: sem `event_id` comum, a Meta contaria o
    // evento do navegador e o do servidor como dois.
    expect(String(lead?.["event_id"] ?? "")).not.toHaveLength(0);
  });

  test("nenhum dado pessoal ou clínico entra no evento", async ({ page }) => {
    await page.goto(URL_ANUNCIO);
    await esperarEvento(page, "treatment_view");
    await bloquearNavegacao(page);
    await ctaWhatsApp(page).click();

    const lead = (await eventos(page)).find((e) => e["event"] === "generate_lead");
    const chaves = Object.keys(lead ?? {});

    for (const proibida of ["nome", "telefone", "email", "mensagem", "diagnostico", "cpf"]) {
      expect(chaves).not.toContain(proibida);
    }
    expect(JSON.stringify(lead)).not.toContain("97616");
  });

  test("a view do tratamento dispara na LP paga — era o buraco do funil", async ({ page }) => {
    await page.goto(URL_ANUNCIO);
    await esperarEvento(page, "treatment_view");

    const vistas = (await eventos(page)).filter((e) => e["event"] === "treatment_view");
    expect(vistas).toHaveLength(1);
    expect(vistas[0]).not.toHaveProperty("treatment");
  });
});

test.describe("nada disso pode impedir o paciente de falar com a clínica", () => {
  test("sem GTM e sem Pixel, o CTA continua sendo um link válido", async ({ page }) => {
    await page.goto(URL_ANUNCIO);

    // O servidor deste teste sobe sem container nenhum — confirmado aqui, para
    // o teste não passar por acidente num ambiente que tinha medição.
    expect(await page.evaluate(() => typeof (window as { fbq?: unknown }).fbq)).toBe("undefined");

    const href = await ctaWhatsApp(page).getAttribute("href");
    expect(href).toMatch(/^https:\/\/wa\.me\/\d+\?text=/u);
  });

  test("com o consentimento RECUSADO, o WhatsApp continua funcionando", async ({ page }) => {
    await page.goto(URL_ANUNCIO);

    await page.getByRole("button", { name: "Rejeitar" }).click();
    expect(await page.evaluate(() => localStorage.getItem("jp:consentimento"))).toBe("recusado");

    await bloquearNavegacao(page);
    const cta = ctaWhatsApp(page);
    await expect(cta).toBeVisible();
    await cta.click();

    // Medição desligada não pode apagar o link nem o clique.
    const href = await cta.getAttribute("href");
    expect(href).toContain("wa.me");
  });

  test("o aviso de cookies não cobre o CTA e some depois da escolha", async ({ page }) => {
    await page.goto(URL_ANUNCIO);

    const aviso = page.getByRole("dialog");
    await expect(aviso).toBeVisible();
    await page.getByRole("button", { name: "Aceitar" }).click();
    await expect(aviso).toHaveCount(0);

    // E não volta a perguntar na próxima página.
    await page.goto("/politica-de-privacidade");
    await expect(page.locator("#aviso-cookies")).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem("jp:consentimento"))).toBe("aceito");
  });

  test("o formulário da home oferece WhatsApp mesmo com o CRC fora do ar", async ({ page }) => {
    // Simula o 503 sem criar um lead no ambiente contra o qual a suíte rodar.
    let envios = 0;
    await page.route("**/api/crc/lead", (route) => {
      envios++;
      return route.fulfill({ status: 503, json: { ok: false } });
    });
    await page
      .context()
      .route("https://wa.me/**", (route) =>
        route.fulfill({ status: 200, body: "Contato simulado" }),
      );
    await page.goto("/politica-de-privacidade");
    await page.getByRole("button", { name: "Rejeitar" }).click();
    await page.goto("/#ligacao");
    await page.getByLabel("Seu nome").fill("Maria Teste");
    await page.getByLabel("Telefone com DDD").fill("11999999999");
    await page.getByRole("button", { name: "Solicitar ligação" }).click();
    const alternativa = page.locator('#retorno-alternativas a[href^="https://wa.me/"]');
    await expect(alternativa).toBeVisible();
    expect(envios).toBe(2);
    await expect(page.locator("#retorno-status")).toContainText("Não conseguimos confirmar");
    const [popup] = await Promise.all([page.waitForEvent("popup"), alternativa.click()]);
    await popup.waitForLoadState("domcontentloaded");
    expect(new URL(popup.url()).hostname).toBe("wa.me");
    expect(decodeURIComponent(popup.url()).replace(/\+/gu, " ")).not.toMatch(/Maria|11999999999/u);
  });
});

test.describe("as outras sete rotas pagas", () => {
  const rotas: [string, string][] = [
    ["/protese-dentaria", "proteses-dentarias"],
    ["/ortodontia", "ortodontia"],
    ["/clareamento-dental", "clareamento-dental"],
    ["/odontopediatria", "odontopediatria"],
    ["/restauracao-dentaria", "restauracoes"],
    ["/limpeza-dental", "limpeza-profilaxia"],
    ["/harmonizacao-facial", "harmonizacao-orofacial"],
  ];

  for (const [rota, slug] of rotas) {
    test(`${rota} é reconhecida como ${slug}`, async ({ page }) => {
      await page.goto(`${rota}?utm_source=google&gclid=TEST${slug.slice(0, 3)}`);
      await esperarEvento(page, "treatment_view");

      const vistas = (await eventos(page)).filter((e) => e["event"] === "treatment_view");
      expect(vistas).toHaveLength(1);
      expect(vistas[0]).not.toHaveProperty("treatment");

      await expect(page.locator("h1")).toHaveCount(1);
    });
  }
});

test.describe("sinais locais das páginas públicas", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const sinais: unknown[] = [];
      Object.assign(window, { sinais });
      document.addEventListener("jp:metric", (e) => sinais.push((e as CustomEvent).detail));
      document.addEventListener("click", (e) => {
        if (
          e.target instanceof Element &&
          e.target.closest('a[href^="tel:"], a[href^="https://wa.me/"]')
        ) {
          e.preventDefault();
        }
      });
    });
  });

  async function sinais(page: Page): Promise<Record<string, unknown>[]> {
    return page.evaluate(() => (window as unknown as { sinais: Record<string, unknown>[] }).sinais);
  }

  test("somente ligações para a JP contam como contato telefônico", async ({ page }) => {
    await page.goto("/urgencia-odontologica");
    const ligacoes = async () => (await sinais(page)).filter((s) => s["event"] === "click_phone");
    // O beforeEach cancela a navegação de todos os links telefônicos.
    await page.locator('a[href="tel:192"]').first().dispatchEvent("click");
    expect(await ligacoes()).toHaveLength(0);
    for (const telefone of ["+5511976165117", "+551139759902"]) {
      await page
        .locator('footer a[href="tel:' + telefone + '"]')
        .first()
        .dispatchEvent("click");
    }
    expect(await ligacoes()).toHaveLength(2);
  });

  test("a página orgânica não identifica o tratamento nem grava parâmetros de campanha", async ({
    page,
  }) => {
    await page.goto("/tratamentos/implantes-dentarios?utm_medium=cpc&gclid=TESTE_PRIVADO");
    const visitas = (await sinais(page)).filter((e) => e["event"] === "view_service");
    expect(visitas).toEqual([{ event: "view_service", kind: "service", channel: "cpc" }]);
    expect(await page.evaluate(() => sessionStorage.getItem("jp:atribuicao"))).toBeNull();
    expect(await eventos(page)).toEqual([]);
    await expect(
      page.locator('script[src*="googletagmanager"], script[src*="facebook.net"]'),
    ).toHaveCount(0);
  });

  test("a prévia pode ser editada e só o clique registra contato, sem dados da consulta", async ({
    page,
  }) => {
    await page.goto("/?utm_medium=social&gclid=TESTE_PRIVADO#fale");
    const form = page.locator("#schedule");
    const previa = page.locator("#fale .prepare");
    await form.getByLabel("Tipo de consulta").selectOption({ label: "Retorno" });
    await form.getByLabel("Modalidade").selectOption({ label: "SulAmérica" });
    await form.getByText("Tarde", { exact: true }).click();
    await form.getByRole("button", { name: "Revisar mensagem" }).click();
    await expect(previa.locator("h4")).toBeFocused();
    await expect(previa.locator("p")).toContainText(/retorno.*SulAmérica.*tarde/iu);
    await previa.getByRole("button", { name: "Editar preferências" }).click();
    await expect(form.getByLabel("Tipo de consulta")).toBeFocused();
    await form.getByLabel("Modalidade").selectOption({ label: "Particular" });
    await form.getByRole("button", { name: "Revisar mensagem" }).click();
    const link = previa.getByRole("link", { name: "Abrir WhatsApp" });
    const texto = new URL((await link.getAttribute("href")) ?? "").searchParams.get("text");
    expect(texto).toBe(await previa.locator("p").innerText());
    expect(texto).toMatch(/retorno.*particular.*tarde/iu);
    expect(texto).not.toMatch(/SulAmérica|TESTE_PRIVADO|gclid|utm_medium/iu);
    expect((await sinais(page)).filter((e) => e["event"] === "click_whatsapp")).toHaveLength(0);

    await link.click();
    await page.locator('#contato a[href^="tel:"]').first().click();
    const lista = await sinais(page);
    expect(lista.filter((e) => e["event"] === "form_start")).toHaveLength(1);
    expect(lista.filter((e) => e["event"] === "form_submit")).toHaveLength(2);
    for (const event of ["click_whatsapp", "click_phone"]) {
      expect(lista.filter((e) => e["event"] === event)).toEqual([
        { event, kind: "home", channel: "social", placement: "contact" },
      ]);
    }
    expect(JSON.stringify(lista)).not.toMatch(
      /retorno|particular|tarde|SulAmérica|TESTE_PRIVADO|97616/iu,
    );
    expect(await eventos(page)).toEqual([]);
  });
});
