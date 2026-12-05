import { beforeAll, describe, expect, it } from "vitest";

import { exigirBanco, sql } from "./apoio";

beforeAll(() => {
  exigirBanco();
});

describe("supabase/47 — limite de taxa e EXECUTE público", () => {
  it("conta por chave e recusa depois do máximo", async () => {
    const chave = `teste-${String(Math.random()).slice(2)}`;
    const r = await sql<{ a: boolean; b: boolean; c: boolean }>(`
      select public.crc_consumir_limite('${chave}', 2, 600) as a,
             public.crc_consumir_limite('${chave}', 2, 600) as b,
             public.crc_consumir_limite('${chave}', 2, 600) as c
    `);
    expect(r[0]).toEqual({ a: true, b: true, c: false });
  });

  it("sob concorrência real, 20 chamadas paralelas com máximo 5 aceitam exatamente 5", async () => {
    const chave = `teste-conc-${String(Math.random()).slice(2)}`;
    const resultados = await Promise.all(
      Array.from({ length: 20 }, () =>
        sql<{ ok: boolean }>(`select public.crc_consumir_limite('${chave}', 5, 600) as ok`),
      ),
    );
    const aceitos = resultados.filter((r) => r[0]?.ok === true).length;
    expect(aceitos).toBe(5);
  });

  it("anon não executa as funções SECURITY DEFINER nem o contador", async () => {
    const r = await sql<{ proname: string }>(`
      select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public'
         and (p.prosecdef or p.proname = 'crc_consumir_limite')
         and has_function_privilege('anon', p.oid, 'execute')
    `);
    expect(r).toEqual([]);
  });

  it("toda tabela de public tem RLS ligado", async () => {
    const r = await sql<{ relname: string }>(`
      select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity
         and c.relname <> 'crc_banco_de_teste'
    `);
    expect(r).toEqual([]);
  });
});
