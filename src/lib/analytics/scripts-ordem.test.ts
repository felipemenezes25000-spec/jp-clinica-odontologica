/**
 * A ORDEM DOS SCRIPTS DE MEDIÇÃO NO `<head>` RENDERIZADO.
 *
 * Consent Mode só vale se o `default` negado já estiver no `dataLayer` quando o
 * GTM sobe; o Pixel só respeita `revoke` se ele vier antes do `init`. Este teste
 * lê a lista que `__root.tsx` realmente entrega ao `<head>` (e não a de
 * `scripts.ts`), porque é na montagem que a ordem poderia inverter.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function scriptsDoHead(): Promise<string[]> {
  vi.resetModules();
  const { Route } = await import("@/routes/__root");
  const head = (
    Route.options.head as (() => { scripts?: { children?: string }[] }) | undefined
  )?.();
  return (head?.scripts ?? []).map((s) => s.children ?? "");
}

describe("ordem dos scripts de medição no head", () => {
  it("consentimento < cliques antes < GTM < Pixel", async () => {
    vi.stubEnv("VITE_GTM_ID", "GTM-ABC1234");
    vi.stubEnv("VITE_META_PIXEL_ID", "1234567890123");
    const s = await scriptsDoHead();
    const indice = (trecho: string) => s.findIndex((x) => x.includes(trecho));

    const consent = indice("'consent','default'");
    const cliques = indice("__jpPararCliquesAntes");
    const gtm = indice("googletagmanager.com/gtm.js");
    const pixel = indice("fbevents.js");

    expect(consent).toBe(0);
    for (const i of [consent, cliques, gtm, pixel]) expect(i).toBeGreaterThanOrEqual(0);
    expect(consent).toBeLessThan(cliques);
    expect(cliques).toBeLessThan(gtm);
    expect(gtm).toBeLessThan(pixel);
  });

  it("sem IDs só ficam os dois scripts inertes, e nada vai à rede", async () => {
    vi.stubEnv("VITE_GTM_ID", "");
    vi.stubEnv("VITE_META_PIXEL_ID", "");
    const s = await scriptsDoHead();
    expect(s).toHaveLength(2);
    expect(s.join("")).not.toMatch(/googletagmanager|facebook/u);
  });

  it("o default negado precede qualquer `consent update` dentro do próprio script", async () => {
    const [consent = ""] = await scriptsDoHead();
    expect(consent.indexOf("'consent','default'")).toBeGreaterThan(-1);
    expect(consent.indexOf("'consent','default'")).toBeLessThan(
      consent.indexOf("'consent','update'"),
    );
  });
});
