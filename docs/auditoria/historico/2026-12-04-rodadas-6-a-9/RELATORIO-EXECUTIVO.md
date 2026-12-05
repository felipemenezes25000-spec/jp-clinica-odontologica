# Relatório executivo

> Atualizado em 04/12/2026 (missão final, branch `claude/missao-final`, enviada direto à `main`). A seção de 03/12 segue abaixo. Versões anteriores: `historico/`.

## Missão final (04/12/2026)

**Nada disto está em produção ainda:** o deploy na Vercel é local e não foi autorizado. Tudo foi verificado em build de produção local.

O que mudou:

1. **Conteúdo clínico só publica a versão aprovada.** Cada texto tem uma versão (hash); só vai ao ar a versão com aprovação registrada por escrito. Os 5 artigos aprovados pela RT em 03/12 estão no ar; os 6 novos ficam em `em-revisao.ts`, fora até do JavaScript público, aguardando a RT.
2. **SEO local sem página de bairro:** `/como-chegar` da unidade real, regiões atendidas na home com a mesma fonte do JSON-LD, entidade ligada à ficha do Google (CID) por `hasMap` e `sameAs`.
3. **Páginas de implante e clareamento** passam a ter modo orgânico nas URLs canônicas, sem mudar o modo anúncio.
4. **AEO:** `llms.txt` com localização e áreas ligadas aos artigos, `llms-full.txt`, robots explícito por robô de IA, JSON-LD validado por teste (sem nota de avaliação: política do Google).
5. **Peso da home:** JS 198 → 175 KB gz e HTML 60 → 29 KB (react-query e fotos em base64 fora). O Lighthouse local não mudou (76, LCP 4,8 s nos dois lados) e o ambiente local é pessimista; **a meta de 90 / 2,5 s segue sem verificação** até medir em produção.
6. **Acessibilidade:** pausa nos carrosséis e na faixa de convênios (WCAG 2.2.2), atalho de teclado para o aviso de cookies, varredura axe no E2E.
7. **Formulário e segurança:** o lead nunca diz "enviado" quando falhou (503 honesto), limite de taxa com HMAC, dados pessoais mascarados nos logs, Pixel da Meta nunca em página de saúde, `noindex` para `*.vercel.app`.
8. **Monitores:** produção diário (abre e fecha issue), concorrentes (só HTML público e robots.txt) e AEO por APIs oficiais, todos em simulação por padrão.
9. **Contas Google (navegador liberado pelo Felipe):** Search Console criado e verificado, sitemap enviado, indexação pedida para `/conteudo` e os 5 artigos, GA4 ligado. Perfil da Empresa só conferido (nada alterado).

Decisões que ficam com a clínica/Felipe: deploy; telefone principal da ficha do Google (hoje o WhatsApp, o site mostra o fixo); revisão dos 6 textos; Bing com conta da JP; chaves de API para o monitor AEO; juntar as duas Google tags do GTM (conta do Ads suspensa). Lista completa: `PENDENCIAS-EXTERNAS.md`.

## Rodada de 03/12/2026

### Estado encontrado

- **Produção já roda o PR #14** (Vercel, gru1): `/llms.txt` 200, CSP Report-Only no cabeçalho. 14 rotas conferidas.
- CI da `main` verde nos 4 workflows.
- O gargalo de aquisição **não é técnico**: em 30 buscas, a JP aparece só pela **home**; nenhuma página de tratamento aparece em nenhuma consulta, nem quando a busca inclui o nome da clínica. Implante, prótese, protocolo, canal, harmonização, Pirituba, Cachoeirinha e Brasilândia: ausente.

### O que esta rodada corrigiu/implementou (branch `claude/finalizacao-360`)

1. CSP ajustada às violações **reais** coletadas em produção.
2. GTM carregado após o `load` ou na 1ª interação (tirava 580–760 ms da thread principal no mobile).
3. Limite de taxa **compartilhado** no Postgres (migração 47, aditiva) com fallback. Migração 47: execução informada pelo responsável; verificação independente pendente.
4. Brecha de privilégio: `anon` executava `rh_proximo_protocolo` (SECURITY DEFINER) via PUBLIC — fechada na 47 (execução informada pelo responsável; verificação independente pendente).
5. Teste de integração que garante RLS em todas as tabelas e nenhuma função SECURITY DEFINER executável por anon.
6. `disambiguatingDescription` e linha de desambiguação no llms.txt (JP Odonto é outra pessoa jurídica).
7. Biblioteca editorial: contrato de artigo com autor/revisor/datas/fontes e validação que impede publicar sem dentista revisor.
8. IndexNow (Bing → Copilot/ChatGPT Search) pronto para rodar após deploy.
9. Teste que fica vermelho no aniversário da clínica até a idade ser atualizada.
10. Inventário de 101 perguntas e linha de base de 30 buscas.

### O que segue bloqueado

GBP, Search Console, GA4, Ads, Meta, consultas em IAs generativas, artigos clínicos (revisão), conferência somente leitura da migração 47 (execução informada pelo responsável; verificação independente pendente; nunca reaplicar), deploy, revogação do token.
