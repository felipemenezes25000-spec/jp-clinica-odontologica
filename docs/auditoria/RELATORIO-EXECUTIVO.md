# Relatório executivo

> Rodada de 03/12/2026 sobre a `main` em `0b81749` (PR #14), branch `claude/finalizacao-360`. Versões anteriores: `historico/`.

## Estado encontrado

- **Produção já roda o PR #14** (Vercel, gru1): `/llms.txt` 200, CSP Report-Only no cabeçalho. 14 rotas conferidas.
- CI da `main` verde nos 4 workflows.
- O gargalo de aquisição **não é técnico**: em 30 buscas, a JP aparece só pela **home**; nenhuma página de tratamento aparece em nenhuma consulta, nem quando a busca inclui o nome da clínica. Implante, prótese, protocolo, canal, harmonização, Pirituba, Cachoeirinha e Brasilândia: ausente.

## O que esta rodada corrigiu/implementou (branch `claude/finalizacao-360`)

1. CSP ajustada às violações **reais** coletadas em produção.
2. GTM carregado após o `load` ou na 1ª interação (tirava 580–760 ms da thread principal no mobile).
3. Limite de taxa **compartilhado** no Postgres (migração 47, aditiva) com fallback.
4. Brecha de privilégio: `anon` executava `rh_proximo_protocolo` (SECURITY DEFINER) via PUBLIC — fechada na 47.
5. Teste de integração que garante RLS em todas as tabelas e nenhuma função SECURITY DEFINER executável por anon.
6. `disambiguatingDescription` e linha de desambiguação no llms.txt (JP Odonto é outra pessoa jurídica).
7. Biblioteca editorial: contrato de artigo com autor/revisor/datas/fontes e validação que impede publicar sem dentista revisor.
8. IndexNow (Bing → Copilot/ChatGPT Search) pronto para rodar após deploy.
9. Teste que fica vermelho no aniversário da clínica até a idade ser atualizada.
10. Inventário de 101 perguntas e linha de base de 30 buscas.

## O que segue bloqueado

GBP, Search Console, GA4, Ads, Meta, consultas em IAs generativas, artigos clínicos (revisão), aplicar migração 47 em produção, deploy desta branch, revogação do token.
