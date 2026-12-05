/**
 * O painel de Growth, pela tela.
 *
 * ============================================================================
 *  O QUE SÓ ISTO PROVA: a cadeia inteira — sessão → permissão
 *  (`ver_analytics_gerencial`) → server function → adaptadores → React — e as
 *  três promessas do painel:
 *
 *    HONESTIDADE   fonte sem credencial aparece como "Sem credenciais", com
 *                  próximo passo e responsável; o que não se mede aparece como
 *                  "Indisponível" com o motivo, e nunca como zero.
 *    PRIVACIDADE   nenhum e-mail ou telefone na página.
 *    PERMISSÃO     marketing vê funil e aquisição, não custo nem receita;
 *                  recepção nem abre a tela.
 *
 *  Roda no CRC Integração (banco de teste). A organização do E2E é instalada do
 *  zero, então o caminho normal aqui é o de poucos dados.
 * ============================================================================
 */
import { expect, test, type Page } from "@playwright/test";

import { lerDoBanco } from "./apoio/ambiente";
import { abrirAba, entrarNoCrc, navegacao } from "./apoio/entrar";

const MARKETING = {
  nome: "Marketing do Growth",
  email: "marketing-growth@e2e.local",
  senha: "senha-do-marketing-1",
  papel: "marketing",
} as const;

const RECEPCAO = {
  nome: "Recepção do Growth",
  email: "recepcao-growth@e2e.local",
  senha: "senha-da-recepcao-g1",
  papel: "recepcao",
} as const;

/** O texto visível da tela inteira, sem depender de uma estrutura. */
async function textoDaPagina(page: Page): Promise<string> {
  return page.locator("body").innerText();
}

async function cadastrar(page: Page, pessoa: typeof MARKETING | typeof RECEPCAO): Promise<void> {
  const existe = await lerDoBanco(`crc_users?email=eq.${pessoa.email}&select=id`);
  if (existe.length > 0) return;

  await abrirAba(page, "Equipe");
  await page.getByRole("button", { name: "Cadastrar pessoa" }).first().click();
  await page.getByLabel("Nome").fill(pessoa.nome);
  await page.getByLabel("E-mail").fill(pessoa.email);
  await page.getByLabel("Senha").fill(pessoa.senha);
  await page.getByLabel("Papel").selectOption(pessoa.papel);
  await page.getByRole("button", { name: "Cadastrar", exact: true }).click();

  await expect
    .poll(async () => (await lerDoBanco(`crc_users?email=eq.${pessoa.email}&select=id`)).length, {
      timeout: 10_000,
      message: "o usuário não foi criado",
    })
    .toBe(1);
}

async function entrarComo(page: Page, pessoa: { email: string; senha: string }): Promise<void> {
  await page.getByRole("button", { name: "Sair do CRC" }).click();
  await expect(page.getByLabel("E-mail")).toBeVisible();
  await page.getByLabel("E-mail").fill(pessoa.email);
  await page.getByLabel("Senha").fill(pessoa.senha);
  await page.getByRole("button", { name: "Entrar no CRC" }).click();
  await expect(page.locator(".crc-barra-contexto")).toBeVisible();

  const guia = page.getByRole("button", { name: "Já sei usar — não mostrar mais" });
  if (await guia.isVisible().catch(() => false)) await guia.click();
}

test("o admin abre o Growth pelo menu e vê uma seção por bloco", async ({ page }) => {
  await entrarNoCrc(page);
  await abrirAba(page, "Growth");
  await expect(page).toHaveURL(/\/crc\/growth/u);

  for (const bloco of [
    "Visão geral",
    "Aquisição",
    "Funil",
    "Custos e receita",
    "SEO (Search Console)",
    "SEO local (Perfil da Empresa)",
    "AEO: o que a IA responde",
    "Concorrência",
    "Performance do site",
    "Operação: estado de cada fonte",
  ]) {
    await expect(page.getByRole("heading", { name: bloco, exact: true })).toBeVisible({
      timeout: 15_000,
    });
  }
});

test("fonte sem credencial é dita sem credencial, com próximo passo e responsável", async ({
  page,
}) => {
  await entrarNoCrc(page);
  await page.goto("/crc/growth");

  const operacao = page.getByRole("group", { name: "Operação: estado de cada fonte" });
  await expect(operacao).toBeVisible({ timeout: 15_000 });

  // Search Console, GA4, Perfil da Empresa e Ads: nenhum tem credencial no E2E.
  await expect(operacao.getByText("Sem credenciais")).toHaveCount(4);
  await expect(operacao.getByText(/Próximo passo:/u).first()).toBeVisible();
  await expect(operacao.getByText(/Responsável:/u).first()).toBeVisible();

  // Nada de número inventado onde não há fonte.
  const funil = page.getByRole("group", { name: "Funil", exact: true });
  await expect(funil.getByText("Indisponível").first()).toBeVisible();
});

test("as definições provisórias e o rótulo de eventos no período estão na tela", async ({
  page,
}) => {
  await entrarNoCrc(page);
  await page.goto("/crc/growth");

  await expect(page.getByText(/não é coorte/u).first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Definições ainda provisórias")).toBeVisible();
  await expect(page.getByText(/aguardam a aprovação do Felipe/u)).toBeVisible();
  await expect(page.getByText("Paciente novo", { exact: true })).toBeVisible();
});

test("o período mora na URL e a tela o respeita", async ({ page }) => {
  await entrarNoCrc(page);
  await page.goto("/crc/growth?periodo=7");

  const sete = page.getByRole("button", { name: "7 dias", exact: true });
  await expect(sete).toHaveAttribute("aria-pressed", "true", { timeout: 15_000 });

  await page.getByRole("button", { name: "90 dias", exact: true }).click();
  await expect(page).toHaveURL(/periodo=90/u);
  await expect(page.getByRole("button", { name: "90 dias", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  // Valor fora dos três oferecidos cai no padrão (30), e não vira consulta de anos.
  await page.goto("/crc/growth?periodo=9000");
  await expect(page.getByRole("button", { name: "30 dias", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
    { timeout: 15_000 },
  );
});

test("nenhum e-mail nem telefone aparece na página do Growth", async ({ page }) => {
  await entrarNoCrc(page);
  await page.goto("/crc/growth");
  await expect(page.getByRole("heading", { name: "Visão geral", exact: true })).toBeVisible({
    timeout: 15_000,
  });

  const texto = await textoDaPagina(page);
  // O e-mail do admin do E2E aparece na barra de contexto do CRC; o painel em si
  // não tem nenhum. Por isso a varredura é só na região do Growth.
  const regiao = await page.locator(".crc-growth").innerText();
  expect(regiao).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/u);
  expect(regiao).not.toMatch(/\(?\b\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b/u);
  expect(texto.length).toBeGreaterThan(200);
});

test("marketing vê funil e aquisição, mas não custo nem receita", async ({ page }) => {
  await entrarNoCrc(page);
  await cadastrar(page, MARKETING);
  await entrarComo(page, MARKETING);

  await expect(navegacao(page, "Growth")).toBeVisible();
  await abrirAba(page, "Growth");

  await expect(page.getByRole("heading", { name: "Funil", exact: true })).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByRole("heading", { name: "Aquisição", exact: true })).toBeVisible();

  await expect(
    page.getByText("Custo e receita não aparecem para o seu perfil", { exact: true }),
  ).toBeVisible();

  const regiao = await page.locator(".crc-growth").innerText();
  expect(regiao).not.toMatch(/R\$\s?\d/u);
  expect(regiao).not.toContain("Retorno sobre o gasto");
  expect(regiao).not.toContain("Receita confirmada do mês");
});

test("recepção não vê o Growth no menu, e a URL direta recusa", async ({ page }) => {
  await entrarNoCrc(page);
  await cadastrar(page, RECEPCAO);
  await entrarComo(page, RECEPCAO);

  await expect(navegacao(page, "Growth")).toHaveCount(0);

  await page.goto("/crc/growth");
  await expect(page.getByText("Você não tem acesso a esta tela.")).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByRole("heading", { name: "Visão geral", exact: true })).toHaveCount(0);
});
