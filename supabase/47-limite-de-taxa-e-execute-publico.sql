-- ============================================================================
-- Limite de taxa COMPARTILHADO entre instâncias, e um EXECUTE que vazava.
-- ============================================================================
--
-- Aditivo e idempotente: cria uma tabela e uma função, e retira um privilégio.
-- Não apaga nem altera dado existente. Rode depois do 46.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. rh_proximo_protocolo: o `revoke ... from anon` do 01 não bastava.
-- ----------------------------------------------------------------------------
--
-- Em Postgres, toda função nasce com EXECUTE para PUBLIC, e `anon` herda de
-- PUBLIC. Medido em 03/12/2026 num banco montado só com estes arquivos:
--     has_function_privilege('anon', 'rh_proximo_protocolo(integer)', 'execute') = true
-- A função é SECURITY DEFINER e incrementa o contador de protocolos do RH:
-- qualquer um com a chave pública podia queimar números pela /rpc. Nada vaza,
-- mas a sequência que o candidato recebe deixa de ser confiável.

revoke execute on function public.rh_proximo_protocolo(integer) from public;
revoke execute on function public.rh_proximo_protocolo(integer) from anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. Limite de taxa por chave em janela fixa.
-- ----------------------------------------------------------------------------
--
-- A chave é um HASH do IP feito no servidor (nunca o IP cru). Uma linha por
-- (chave, janela); linhas de janelas passadas são apagadas na própria chamada,
-- com teto, para a tabela não crescer.

create table if not exists public.crc_limites_de_taxa (
  chave text not null,
  janela timestamptz not null,
  contagem integer not null default 0,
  primary key (chave, janela)
);

alter table public.crc_limites_de_taxa enable row level security;
revoke all on public.crc_limites_de_taxa from anon, authenticated;

create or replace function public.crc_consumir_limite(
  p_chave text,
  p_maximo integer,
  p_janela_segundos integer
)
returns boolean
language plpgsql
set search_path = public
as $$
declare
  v_janela timestamptz;
  v_contagem integer;
begin
  v_janela := to_timestamp(floor(extract(epoch from now()) / p_janela_segundos) * p_janela_segundos);

  insert into public.crc_limites_de_taxa (chave, janela, contagem)
       values (p_chave, v_janela, 1)
  on conflict (chave, janela)
    do update set contagem = public.crc_limites_de_taxa.contagem + 1
  returning contagem into v_contagem;

  delete from public.crc_limites_de_taxa
   where ctid in (
     select ctid from public.crc_limites_de_taxa
      where janela < v_janela - make_interval(secs => p_janela_segundos)
      limit 200
   );

  return v_contagem <= p_maximo;
end;
$$;

revoke execute on function public.crc_consumir_limite(text, integer, integer) from public;
revoke execute on function public.crc_consumir_limite(text, integer, integer) from anon, authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant all on public.crc_limites_de_taxa to service_role';
    execute 'grant execute on function public.crc_consumir_limite(text, integer, integer) to service_role';
  end if;
end $$;
