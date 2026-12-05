# Relatório executivo

> Atualizado em 05/12/2026 (missão de encerramento). O bloco **Estado vigente** é a leitura atual; as seções de 04/12 e 03/12 ficam abaixo como registro. Detalhe por item: `MATRIZ-ENCERRAMENTO.md`. Relatório final com o quadro único de pendências humanas: `ENCERRAMENTO-FINAL.md`. Versões anteriores: `historico/`.

## Estado vigente (05/12/2026)

- **No ar:** deploy `dpl_8aCGeek34KS5tUEQfj31sXWjaUXw`, código `c9b1853` (5 artigos aprovados pela RT), publicado em 05/12 09:46 com autorização do dono. Smoke de produção sem problema (verificador com o SHA esperado, auditor de SEO, orçamento de carregamento, FAQ do JSON-LD visível). Rollback pronto para o deploy anterior (`dpl_77dLWSSBUkF1QCyRS1puYWULdSvL`, `b961fbc`).
- **Site público:** 35 URLs no sitemap, 19 artigos aprovados pela RT (os 5 últimos em 05/12), `/como-chegar`, `/sobre`, `/urgencia-odontologica`, índice `/tratamentos`, JSON-LD com entidades resolvidas em cada página, sem nota de avaliação, e toda pergunta do `FAQPage` visível na tela (a de clareamento não estava; corrigido em 05/12).
- **Velocidade (laboratório, PageSpeed mobile, 05/12):** home 98 de mediana, outras 7 rotas 100. **Usuários reais:** sem dados no CrUX ainda.
- **Operação:** monitor diário de produção com alerta que abre e fecha issue sozinho (testado em 05/12), relatório semanal do Search Console agendado, CI com 7 workflows de permissões mínimas, runbook e plano de manutenção atualizados.
- **Painel Growth (`/crc/growth`):** no ar para admin, gestor e marketing; fontes externas sem credencial aparecem como "Sem credenciais", sem número inventado.
- **Não medido:** presença em respostas de IA (AEO) — falta autorizar o piloto pago (~US$ 0,08 por plataforma). Search Console, Perfil da Empresa e Bing dependem de ações nas contas.
- **Segurança:** migração 47 nunca reaplicada; verificação somente leitura pendente com o dono do banco. Token do GitHub colado no chat em 02/12 ainda precisa ser revogado.

As 22 ações que dependem de pessoas (contas, clínica, RT, jurídico) estão num único quadro em `ENCERRAMENTO-FINAL.md`.

## Missão final (04/12/2026)

**Superado em 05/12 (ver Estado vigente):** quando esta seção foi escrita, nada disto estava em produção e o deploy não estava autorizado. O código foi publicado em 04/12 (`824c8b3`) e de novo em 05/12.

O que mudou:

1. **Conteúdo clínico só publica a versão aprovada.** Cada texto tem uma versão (hash); só vai ao ar a versão com aprovação registrada por escrito. Os 5 artigos aprovados pela RT em 03/12 estavam no ar; os 6 novos ficavam em `em-revisao.ts`, fora até do JavaScript público (aprovados e publicados depois, em 04/12).
2. **SEO local sem página de bairro:** `/como-chegar` da unidade real, regiões atendidas na home com a mesma fonte do JSON-LD, entidade ligada à ficha do Google (CID) por `hasMap` e `sameAs`.
3. **Páginas de implante e clareamento** passam a ter modo orgânico nas URLs canônicas, sem mudar o modo anúncio.
4. **AEO:** `llms.txt` com localização e áreas ligadas aos artigos, `llms-full.txt`, robots explícito por robô de IA, JSON-LD validado por teste (sem nota de avaliação: política do Google).
5. **Peso da home:** JS 198 → 175 KB gz e HTML 60 → 29 KB (react-query e fotos em base64 fora). O Lighthouse local não mudou (76, LCP 4,8 s nos dois lados) e o ambiente local é pessimista; a meta de 90 / 2,5 s ficou sem verificação até a medição em produção (superado: atingida em 04/12 e 05/12).
6. **Acessibilidade:** pausa nos carrosséis e na faixa de convênios (WCAG 2.2.2), atalho de teclado para o aviso de cookies, varredura axe no E2E.
7. **Formulário e segurança:** o lead nunca diz "enviado" quando falhou (503 honesto), limite de taxa com HMAC, dados pessoais mascarados nos logs, Pixel da Meta nunca em página de saúde, `noindex` para `*.vercel.app`.
8. **Monitores:** produção diário (abre e fecha issue), concorrentes (só HTML público e robots.txt) e AEO por APIs oficiais, todos em simulação por padrão.
9. **Contas Google (navegador liberado pelo Felipe):** Search Console criado e verificado, sitemap enviado, indexação pedida para `/conteudo` e os 5 artigos, GA4 ligado. Perfil da Empresa só conferido (nada alterado).

Decisões que ficavam com a clínica/Felipe naquele momento (várias já resolvidas): deploy; telefone principal da ficha do Google; revisão dos 6 textos; Bing com conta da JP; chaves de API para o monitor AEO; juntar as duas Google tags do GTM (conta do Ads suspensa). Lista vigente: quadro único em `ENCERRAMENTO-FINAL.md`.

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
