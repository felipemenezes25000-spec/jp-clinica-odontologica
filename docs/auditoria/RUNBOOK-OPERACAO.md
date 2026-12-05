# Runbook de operação do site

> Vigente desde 05/12/2026 (missão de encerramento). Site público `https://www.jpclinicaodontologica.com.br` e CRC no mesmo projeto Vercel (`jp-clinica-odontologica-award-final`). O CRC tem runbook próprio em `docs/crc/RUNBOOK.md`; este documento cobre o site, a publicação e os monitores. Periodicidade e donos de cada rotina: `PLANO-DE-MANUTENCAO.md`. Estado de cada item: `MATRIZ-ENCERRAMENTO.md`.

## Regras que nunca mudam

- **Deploy é local, manual e só com autorização do dono (Felipe).** O merge ou push na `main` não publica nada: a Vercel não constrói a partir do GitHub.
- **O CLI da Vercel envia o disco, não o commit.** Arquivo não commitado vai junto. Por isso o deploy sai de um checkout **limpo**, igual a `origin/main`, nunca da pasta principal se houver trabalho de outra sessão sem commit (`git status` precisa estar vazio).
- **Migração 47 do Supabase: já executada pelo responsável. Nunca reaplicar**, nunca `npm run schema:aplicar`, nunca `db push`/reset/DDL. A conferência é só a consulta somente leitura de `SEGURANCA-LGPD.md`.
- Nenhum segredo em log, issue, doc ou chat: `vercel env ls` mostra só nomes; valores ficam no painel.
- Nenhum teste de ataque, fuzzing ou carga contra produção ou terceiros.

## 1. Antes do deploy

1. `git fetch origin` e `git rev-list --left-right --count HEAD...origin/main` → `0 0`. Se `origin/main` tiver commits, trazer antes (sessões web abrem commits direto no GitHub).
2. `git status --porcelain` vazio e `git log -1` conferido (outra sessão pode estar mexendo no repositório).
3. Gates locais, todos com exit 0:

   ```
   npm ci
   npm run lint
   npm run typecheck
   npm run test
   npm run build
   node scripts/conferir-bundle.mjs
   node scripts/varrer-segredos.mjs
   npm run e2e:site
   ```

   `npm run test:integracao` só com banco isolado de teste (o CI `CRC Integração` faz isso); nunca com credencial de produção.

4. CI da `main` verde no GitHub (Quality, CRC Smoke, CRC Integração, Cadeia de suprimentos).
5. O checkout precisa de `.vercel/project.json` (vínculo com o projeto). Numa worktree nova: `npx vercel link --yes --project jp-clinica-odontologica-award-final` ou copiar o `.vercel/` da pasta principal (o arquivo só tem IDs, sem segredo).

## 2. Deploy (só com autorização explícita do dono)

```
npx vercel deploy --prod --yes --build-env JP_BUILD_SHA=$(git rev-parse --short=12 HEAD)
```

`JP_BUILD_SHA` faz o servidor devolver `X-JP-Build: <sha>` em toda resposta HTML (sem dado pessoal). Anote o ID `dpl_…` que o CLI imprime e o deploy anterior (para rollback).

## 3. Depois do deploy (smoke de produção)

1. `node scripts/verificar-producao.mjs https://www.jpclinicaodontologica.com.br --esperar-sha HEAD`. Precisa sair com 0: todas as URLs do sitemap 200, canonical exato, JSON-LD do tipo esperado e sem `@id` solto, 404 real, robots, llms, cabeçalhos, `X-JP-Build` igual ao HEAD.
2. `node scripts/auditar-seo.mjs https://www.jpclinicaodontologica.com.br` → 0 problemas.
3. `node scripts/medir-bundle.mjs https://www.jpclinicaodontologica.com.br --limites` → dentro dos tetos e sem corpo de artigo fora de `/conteudo/<slug>`.
4. IndexNow **só das URLs que mudaram** (simule antes, sem `--enviar`):

   ```
   node scripts/indexnow.mjs --desde <sha do deploy anterior>
   node scripts/indexnow.mjs --desde <sha do deploy anterior> --enviar
   ```

   No Git Bash, prefixe `MSYS_NO_PATHCONV=1` quando usar `--urls /caminho`.

5. PageSpeed mobile (pagespeed.web.dev, 3 execuções por rota) em `/`, `/tratamentos/implantes-dentarios`, `/tratamentos/ortodontia`, `/tratamentos/clareamento-dental`, `/conteudo`, um artigo, `/urgencia-odontologica` e `/implante-dentario`. Registre a mediana, o LCP, o TBT e o CLS em `PERFORMANCE.md`, separados de dado de campo (CrUX).
6. Registrar em `STATUS-IMPLEMENTACAO.md`: `dpl_…`, SHA, data e resultado dos passos 1 a 5.

## 4. Rollback

Quando: 5xx em rota pública, formulário ou WhatsApp quebrado, `noindex` ou canonical errado em página indexável, conteúdo clínico não aprovado no ar, ou regressão grave de performance confirmada no PageSpeed. Falha só de monitor (por exemplo, um aviso de referência vencida) não justifica rollback.

```
npx vercel promote <dpl do deploy anterior> --yes
```

(ou `npx vercel rollback`, que volta ao deploy de produção anterior). Depois: passo 3.1 com `--esperar-sha <sha do deploy restaurado>` e registro em `STATUS-IMPLEMENTACAO.md`. Corrigir na `main` com teste que reproduza a falha e só então publicar de novo.

Deploys de referência (os IDs mudam a cada publicação; a tabela vigente fica em `STATUS-IMPLEMENTACAO.md`):

| Deploy                             | Código    | Situação em 05/12/2026                                          |
| ---------------------------------- | --------- | --------------------------------------------------------------- |
| `dpl_8aCGeek34KS5tUEQfj31sXWjaUXw` | `c9b1853` | produção vigente (05/12/2026 09:46; 19 artigos)                 |
| `dpl_77dLWSSBUkF1QCyRS1puYWULdSvL` | `b961fbc` | anterior; **alvo de rollback** enquanto o vigente for o de cima |
| `dpl_6keUCMHUFMMmXcjwAHo68arLHHvJ` | `2403517` | superado (05/12 02:05)                                          |
| `dpl_FmANjSNz9s1r6QUAPsgAtJKvHyEU` | `c7fa186` | superado (primeiro deploy da missão, 05/12 01:3x)               |
| `dpl_GUxHuAv369eAWf1UoSH7noT3QYLt` | `824c8b3` | superado (vigente no início da missão, 04/12 08:05)             |

Rollback para o anterior: `npx vercel promote dpl_77dLWSSBUkF1QCyRS1puYWULdSvL --yes` e depois `node scripts/verificar-producao.mjs https://www.jpclinicaodontologica.com.br --esperar-sha b961fbc`. Atenção: o `b961fbc` tem 14 artigos; as 5 URLs novas de `/conteudo` dão 404 enquanto ele estiver no ar, e o sitemap volta a 30 URLs.

## 5. Incidentes por tipo

| Sintoma                            | Onde aparece                                                             | Primeira ação                                                                    | Correção                                                                                                                                                                |
| ---------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Issue `monitor-producao` aberta    | GitHub Issues (rótulo `monitor-producao`)                                | Ler a issue e o log; reproduzir com `node scripts/verificar-producao.mjs <site>` | Rede/Vercel: costuma sumir sozinho, conferir status da Vercel. Código: rollback se grave (seção 4), corrigir com teste. A issue fecha sozinha na próxima execução verde |
| `@id` solto no JSON-LD             | monitor (`--grafo-como-aviso` rebaixa para aviso)                        | Ver qual rota e qual `@id`                                                       | O nó tem de ser definido na própria página (`noMinimoDoSite`, `noMinimoDaClinica`, pessoa do artigo)                                                                    |
| Orçamento de bundle estourado      | monitor diário e E2E (`orcamento.spec.ts`)                               | `node scripts/medir-bundle.mjs <site> --limites`                                 | Achar o que entrou no pacote. Teto só sobe com medição e justificativa no commit; nunca para esconder regressão                                                         |
| Formulário responde 503            | usuário / logs da Vercel (`"escopo"`)                                    | Conferir Supabase e variáveis (só nomes)                                         | O site nunca diz "enviado" quando falhou; o WhatsApp segue funcionando como canal                                                                                       |
| Aviso "limite de taxa sem segredo" | logs da Vercel                                                           | Conferir `LIMITE_DE_TAXA_SEGREDO` em `vercel env ls` (nome)                      | Cadastrar no painel (Production, Sensitive, sem `VITE_`) e fazer deploy; os contadores zeram                                                                            |
| Suspeita de segredo vazado         | varredura do CI (`supply-chain.yml`, job `segredos`), alerta do GitHub   | Revogar/rotacionar no provedor imediatamente                                     | Remover do código, `node scripts/varrer-segredos.mjs`, registrar data em `SEGURANCA-LGPD.md` sem o valor                                                                |
| Violações de CSP                   | logs da Vercel (`"escopo":"csp"`)                                        | Classificar: recurso legítimo × ruído de extensão                                | Ajustar a política em Report-Only; enforcing só depois de uma janela limpa (pendência humana)                                                                           |
| Queda de indexação                 | relatório semanal do Search Console (quando houver credencial) ou painel | Inspecionar a URL no Search Console                                              | Conferir canonical, `noindex`, sitemap e status HTTP com o monitor                                                                                                      |
| Referência perecível vencida       | `! aviso:` no monitor diário (não falha o CI)                            | Ver `src/lib/monitor-producao/referencias.ts`                                    | Atualizar o texto com fonte e nova data `revisarAte`                                                                                                                    |
| CRC fora do ar                     | uso interno                                                              | `docs/crc/RUNBOOK.md`                                                            | —                                                                                                                                                                       |

## 6. Comandos de diagnóstico (só leitura)

```
node scripts/verificar-producao.mjs https://www.jpclinicaodontologica.com.br --json
node scripts/auditar-seo.mjs https://www.jpclinicaodontologica.com.br
node scripts/medir-bundle.mjs https://www.jpclinicaodontologica.com.br --limites
node scripts/monitor-concorrentes.mjs            # simulação; --gravar grava o retrato
node scripts/monitor-aeo.mjs                     # simulação; --executar exige chaves, --limite e --teto-usd
node scripts/relatorio-aeo.mjs                   # sem dados diz "não medido"
node scripts/relatorio-search-console.mjs        # sem credencial diz "indisponível"
npx vercel ls jp-clinica-odontologica-award-final --prod
npx vercel env ls production                     # só nomes
```

## 7. Donos

| Papel               | Quem                                         | Responde por                                                                  |
| ------------------- | -------------------------------------------- | ----------------------------------------------------------------------------- |
| Dono técnico        | Felipe                                       | deploy, rollback, contas (Vercel, GitHub, Google), segredos, monitores        |
| Clínica             | recepção/gestão da JP                        | dados de atendimento (horários, convênios, estacionamento), Perfil da Empresa |
| Responsável técnica | Dra. Juliana Pelisser Barbosa (CROSP 75.159) | aprovação de todo texto clínico, por versão (hash)                            |
