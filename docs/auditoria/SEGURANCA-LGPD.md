# Segurança e LGPD

> Atualizado em 05/12/2026 (missão de encerramento). Estado de produção vigente: `STATUS-IMPLEMENTACAO.md`. Estado de cada item: `MATRIZ-ENCERRAMENTO.md`; pendências humanas: quadro único em `ENCERRAMENTO-FINAL.md`. O conteúdo abaixo vem da rodada de 03/12/2026, com acréscimos de 04/12/2026; onde divergir de `STATUS-IMPLEMENTACAO.md`, vale o status. Versões anteriores: `historico/`.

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

## Encerramento (04/12/2026) — trilha de segurança e privacidade

### Medição desligada nas ferramentas internas (`/rh`, `/crc`)

- **Antes:** o GTM, o snippet de cliques anteriores à hidratação e o ouvinte de cliques valiam em toda rota. Um clique do RH no WhatsApp de uma candidata (`https://wa.me/55<telefone>?text=…`) empurrava `contact_click` e um `gtm.linkClick` com o telefone no `dataLayer`.
- **Agora:** a decisão é em **tempo de execução, pela URL real** (o `<head>` é idêntico no servidor e no navegador, então decidir em `__root.tsx` quebraria a hidratação). Em `/rh` e `/crc` o script do GTM sai sem carregar e sem gravar `gtm.start`; o snippet de cliques sai sem escutar; `processarLink` e `rastrear()` retornam cedo. A regra é uma só (`REGEX_ROTA_INTERNA` em `src/lib/analytics/rotas.ts`); `/rhum` e `/crc-vitrine` continuam medidos. Testes: `gtm-adiado.test.ts`, `cliques-antes.test.ts`, `eventos-contrato.test.ts`.
- **Limite conhecido:** quem entra no site público, deixa o GTM carregar e navega (sem recarregar) para `/rh` mantém o ouvinte **nativo** do GTM, que o snippet não controla. O snippet sintético e o rastreio próprio já se calam; o fechamento total depende do contêiner (pendência abaixo) ou de recarregar a página ao entrar na ferramenta.

### `gtm.elementUrl` sem query

O `gtm.linkClick` sintético (antes de o GTM carregar) agora leva só origem e caminho: sem `?text=` (tratamento, referência de campanha) e sem `#fragmento`. O gatilho de conversão do Ads (`wa.me|whatsapp`, `tel:`) continua casando (teste). O ouvinte **nativo** do GTM depois do carregamento continua enviando a URL completa; isso só se resolve no contêiner.

### Texto dos links `wa.me` (`?text=`)

Hoje: nome da clínica + intenção (agendar, dúvida, orientação, informações, urgência) + opcionalmente o NOME da página de tratamento de onde a pessoa veio + uma referência de campanha opaca (`Ref.: IMP-G-A01`). Nunca nome, telefone, e-mail, CPF nem queixa clínica; o formulário (que leva nome, período, convênio e mensagem livre) abre o WhatsApp por `window.open`, sem link no DOM. O teste `wa-me-sem-dado-clinico.test.ts` varre todas as combinações. O nome do tratamento foi mantido porque é a informação útil à recepção e a mensagem é do próprio paciente; **decisão do dono/jurídico:** se o nome do tratamento no `?text=` for considerado dado de saúde para fins de GA4/Ads, a redução é trocar o `assunto` por texto neutro em `src/lib/contato.ts`.

### Parâmetros dos eventos (SEC-04)

`eventos-contrato.test.ts` fixa uma lista fechada de parâmetros e prova que nenhum valor emitido tem telefone, e-mail, CPF, texto clínico ou a mensagem do WhatsApp. Os únicos parâmetros que revelam interesse em saúde são `treatment`, `pagina`, `utm_term` e `landing_page`. **Decisão jurídica pendente:** se `treatment` e `utm_term` devem sair do `generate_lead` (o evento que o Ads usa e que leva `gclid`); a remoção custa o relatório do GA4 por tratamento.

### `LIMITE_DE_TAXA_SEGREDO` — roteiro para o DONO

Conferido por nomes em 04/12: a variável **não existe** na Vercel; o limite usa SHA-256 simples e registra um aviso por instância. Para configurar sem exibir o valor (Git Bash ou PowerShell com Node):

```
node -e "process.stdout.write(require('crypto').randomBytes(48).toString('base64url'))" | vercel env add LIMITE_DE_TAXA_SEGREDO production
```

O valor é gerado e vai direto para a Vercel pelo pipe; não é impresso nem gravado em arquivo. **Não** use prefixo `VITE_`. Depois, um novo deploy (`vercel deploy --prod`, trazendo `origin/main` antes). Efeito: os contadores zeram (janela de minutos). Rotação: repetir o comando (com `vercel env rm` antes) e novo deploy, mesmo efeito. Conferir: a linha de aviso `LIMITE_DE_TAXA_SEGREDO ausente` deixa de aparecer nos logs de runtime.

Observabilidade nova: quando o limite compartilhado cai para memória (banco fora do ar, função inexistente, resposta inesperada), sai **uma** linha JSON por instância e por limite (`escopo: limite-de-taxa`, `limite: <nome>`), sem IP, chave, hash, segredo nem mensagem de erro (teste em `limite-de-taxa-hmac.test.ts`). Teste de concorrência real contra Postgres (20 chamadas, máximo 5, exatamente 5 aceitas): `src/lib/crc/testes/integracao/limite-de-taxa.test.ts`, roda no workflow CRC Integração.

### Varredura de segredos no CI

`scripts/varrer-segredos.mjs` (só `node:`) lê os arquivos de `git ls-files` e procura `ghp_`, `github_pat_`, `sk-`, `AKIA`, chave privada PEM e JWT de três partes. Imprime **arquivo, padrão e contagem, nunca o trecho**. Roda no job `segredos` de `supply-chain.yml` (permissions `contents: read`). Exceções justificadas, por arquivo e com teto: o AKIA de exemplo de terceiro em `docs/crc/dental-office-api/customers.yml` (x3) e valores fictícios de teste em `gateway.test.ts` (x5) e `segredo.test.ts` (x1). Resultado na árvore atual: nenhum segredo fora das exceções. A varredura do **histórico** continua sendo só de `ghp_`/`github_pat_` (0 em 747 commits); o `.env.example` tem placeholder `troque-esta-senha` para `ADMIN_RH_PASSWORD`, que o dono deve confirmar que não é o valor de produção.

Workflows do CRC (`crc-smoke`, `crc-integracao`, `crc-pulso`) passaram a declarar `permissions: contents: read` no topo (antes herdavam o padrão do repositório).

### CodeQL

- Alerta #4 (`js/xss-through-dom`, `CartaoVaga.tsx`): o `href` já era prefixado por `/carreiras/`; o slug passou por `encodeURIComponent` (no-op para slugs kebab ASCII). Só a reexecução do CodeQL confirma o fechamento.
- Não tratados aqui (fora desta trilha, baixa prioridade, sem código de produção): 18 alertas `incomplete-html-attribute-sanitization` nos templates de Instagram, 5 `insecure-temporary-file` em scripts de mídia (`gerar-narracao.mjs`, `gerar-videos.mjs`), variáveis não usadas. Não foram dispensados no GitHub.

### CSP: plano para sair de Report-Only (política NÃO alterada)

- **Onde os relatórios chegam hoje:** `/api/csp-relatorio` (`src/routes/api/csp-relatorio.ts`) resume só diretiva violada e origem bloqueada (sem URL da página, query nem amostra) e grava `console.warn` com `{escopo:"csp"}` nos **logs de runtime da Vercel**. Não há tabela, contagem nem painel, e a retenção dos logs é curta.
- **Coleta (dono):** a cada poucos dias, exportar os logs filtrando `escopo` = `csp` (painel da Vercel ou `vercel logs`), sem URLs, e guardar as linhas agregadas (diretiva × origem × contagem).
- **Classificar:** _legítimo_ = origem que a clínica usa de propósito (GTM, GA4, doubleclick, Meta, mapa, fontes, vídeo) bloqueada por política incompleta: exige ajustar a política. _Ruído_ = extensões de navegador, injeção de ISP/antivírus, origens `chrome-extension:`/`moz-extension:`/`safari-extension:`, `inline`/`eval` vindos de extensões, esquemas `data:`/`blob:` sem origem do site. Regra prática: se a origem não está em nenhum script ou recurso do repositório, é ruído.
- **Janela de observação:** mínimo de 14 dias corridos incluindo uma semana com campanha paga ativa e tráfego normal, depois de testar em **preview** as jornadas críticas (menu, WhatsApp, mapa, formulário, consentimento, `/crc`, `/rh`).
- **Critério para propor enforcing:** zero violação legítima não tratada na janela; remover `'unsafe-inline'` de `script-src` por hash ou nonce antes (o script de consentimento é fixo, o do GTM e do Pixel dependem do ID); `img-src` sem `https:` irrestrito.
- **Rollback:** voltar o nome do cabeçalho para `Content-Security-Policy-Report-Only` em `src/server.ts` e novo deploy (ou `vercel rollback`). Fazer o primeiro enforcing em preview e promover só depois de conferir as jornadas.

### Pendências humanas desta trilha

1. Revogar o token GitHub colado em 02/12 e registrar a **data** da revogação aqui (sem o valor).
2. Configurar `LIMITE_DE_TAXA_SEGREDO` (roteiro acima) e novo deploy.
3. GTM (conta felipemenezes20000, authuser=2): conferir se alguma tag ou variável usa Click URL, Page URL ou Page Title; restringir gatilhos de clique do Ads às páginas públicas (excluir `/rh` e `/crc`) e ao `wa.me` do número da clínica; desligar Google Signals e conversões avançadas se não forem desejados.
4. Parecer jurídico sobre `treatment`/`utm_term` no `generate_lead` e sobre o nome do tratamento no `?text=`.
5. Ligar no GitHub (Settings > Code security): secret scanning, push protection e dependency graph.
6. Rodar os testes de integração (`npm run test:integracao`) antes do próximo deploy se houver Postgres de teste; o CI CRC Integração cobre o novo teste de concorrência.
