# Segurança e LGPD

> Rodada de 03/12/2026 sobre a `main` em `0b81749` (PR #14), branch `claude/finalizacao-360`. Versões anteriores: `historico/`.

- **RLS:** schema versionado aplicado do zero em Postgres local: 98/98 tabelas com RLS, 0 policies; anon via PostgREST lê `[]`. Teste de integração novo impede regressão.
- **Funções:** `rh_proximo_protocolo` (SECURITY DEFINER) era executável por anon via PUBLIC → correção na migração 47 (**execução informada pelo responsável; verificação independente pendente**, ver abaixo); teste de integração exige zero SECURITY DEFINER executável por anon num Postgres local, o que prova o schema versionado e não o banco de produção.
- **Rate limit:** compartilhado via `crc_consumir_limite`, com fallback em memória. A chave que chega ao banco é **HMAC-SHA256 com segredo de servidor** (`LIMITE_DE_TAXA_SEGREDO`, sem prefixo `VITE_`): pseudonimizada, nunca o IP cru. **Sem o segredo, cai no SHA-256 simples** (reversível por força bruta, pois o espaço IPv4 é pequeno e o nome do limite é público) e um aviso sai uma vez por instância. Definir a variável no painel da Vercel é ação do dono; trocar o segredo zera os contadores, o que é aceitável. O IP do visitante vem de `x-vercel-forwarded-for`, depois `x-real-ip`, e só então da 1ª entrada de `x-forwarded-for` (falsificável quando o proxy apenas acrescenta ao cabeçalho).
- **CSP:** continua em modo **Report-Only** (`src/server.ts`, cabeçalho `Content-Security-Policy-Report-Only`), com as origens reais de GTM, GA4, doubleclick e Meta. Hoje ele não bloqueia nada. Passar a enforcing exige antes os relatórios de violação de produção (acesso à Vercel/endpoint `/api/csp-relatorio`) e teste em preview, porque uma política restritiva pode quebrar GTM, mapa ou fontes; numa 2ª etapa, trocar `'unsafe-inline'` por hash do script de consentimento. Não alterado nesta rodada.
- **Logs de erro:** `registrar` mascara por chave (telefone, e-mail, CPF...) e, desde 04/12/2026, também por **valor**: e-mail vira `[email oculto]` e sequência de 10+ dígitos (telefone, CPF, CNPJ) vira `[número oculto]`, inclusive na mensagem. Vale só para o log; auditoria e dead letter guardam payload para reprocessar e não passam por essa máscara de valor.
- **Pixel da Meta (hoje desligado):** não carrega em `/conteudo`, `/tratamentos/*` nem nas URLs de anúncio, nem em URL com `utm_term`; quando carregar, `autoConfig` fica desligado antes do `init`. Detalhe e dicionário de eventos em `ANALYTICS-CONVERSOES.md`.
- **`/api/crc/lead`:** responde 503 `{ok:false}` (sem detalhe do erro) quando não consegue gravar; 200 só para gravado, duplicata e campo-armadilha.
- **Segredos:** varredura do histórico git por padrões (GitHub, OpenAI, AWS, JWT, chaves privadas, Meta, Google API): nenhum segredo próprio. Só um _AWS access key ID_ de terceiro dentro de URLs pré-assinadas expiradas (2023) num exemplo de API do Dental Office em `docs/crc` — ID não é segredo; assinatura expirada.
- **Token GitHub colado no chat em 02/12:** não versionado, mas **segue válido** até ser revogado. Remoção do repositório não neutraliza credencial exposta.
- Consulta para conferir RLS no banco real:
  `select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and not c.relrowsecurity;` (esperado: vazio)

## Rodada 6

- Cache de CDN só para GET 200 HTML de rotas públicas em lista de permitidos e sem `set-cookie`; /crc, /rh, /api, /carreiras, /trabalhe-conosco nunca (teste).
- Migração 47: **execução informada pelo responsável; verificação independente pendente.** Sem credencial do banco, daqui não se confirma. **Nunca reaplicar** a migração por causa desta pendência. A consulta abaixo é **somente leitura**, para o responsável rodar no banco real: `select has_function_privilege('anon','public.rh_proximo_protocolo(integer)','execute'), has_function_privilege('anon','public.crc_consumir_limite(text,integer,integer)','execute');` → esperado `false | false`; e `select count(*) from public.crc_limites_de_taxa;` existe.
- Monitores de terceiros: só leitura pública, robots.txt respeitado, user-agent identificado.
