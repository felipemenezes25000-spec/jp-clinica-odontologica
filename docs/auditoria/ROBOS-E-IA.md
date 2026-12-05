# Robôs e IA: o que o `robots.txt` libera hoje e o que falta decidir

> Estado do `public/robots.txt` em 04/12/2026 (trilha D do encerramento, AEO-04). O arquivo e o teste `src/lib/llms.test.ts` (bloco "robots.txt") são a fonte; este documento só os explica. As descrições do que cada agente faz vêm da documentação pública de cada empresa e **não foram reconferidas ao vivo nesta rodada** (sem navegador): confirme na página oficial de cada uma antes de decidir algo que dependa de detalhe.

## 1. Estado atual por agente

Todos os grupos abaixo estão com `Allow: /` e com `/rh` e `/api/` fechados (cada grupo repete os dois de propósito: o robô que casa com um grupo específico ignora o grupo `*`).

### Busca com IA e acesso a pedido do usuário (liberados)

São estes que fazem a clínica poder aparecer como fonte numa resposta.

| Agente           | Empresa    | O que faz                                                     |
| ---------------- | ---------- | ------------------------------------------------------------- |
| Googlebot        | Google     | Indexa para a Busca do Google                                 |
| Bingbot          | Microsoft  | Indexa para o Bing (que alimenta outras buscas e assistentes) |
| OAI-SearchBot    | OpenAI     | Indexa páginas para os resultados de busca do ChatGPT         |
| ChatGPT-User     | OpenAI     | Visita uma página quando a pessoa pede ao ChatGPT             |
| PerplexityBot    | Perplexity | Indexa para os resultados do Perplexity                       |
| Perplexity-User  | Perplexity | Visita uma página quando a pessoa pede                        |
| Claude-SearchBot | Anthropic  | Indexa para melhorar os resultados de busca do Claude         |
| Claude-User      | Anthropic  | Visita uma página quando a pessoa pede ao Claude              |
| Applebot         | Apple      | Indexa para Siri, Spotlight e Safari                          |
| DuckAssistBot    | DuckDuckGo | Busca páginas para as respostas de IA do DuckDuckGo           |
| MistralAI-User   | Mistral    | Visita uma página quando a pessoa pede ao Le Chat             |

### Treinamento de modelos (também liberados hoje)

| Agente            | Empresa      | O que faz                                                                                                                     |
| ----------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| GPTBot            | OpenAI       | Rastreia páginas que podem entrar no treinamento de modelos                                                                   |
| ClaudeBot         | Anthropic    | Rastreia páginas que podem entrar no treinamento de modelos                                                                   |
| CCBot             | Common Crawl | Forma o acervo público da Common Crawl, que muitos laboratórios usam para treinar modelos                                     |
| Google-Extended   | Google       | **Não é rastreador**: é um token de controle. Diz se o conteúdo que o Googlebot já coletou pode ser usado nos modelos Gemini  |
| Applebot-Extended | Apple        | **Não é rastreador**: token de controle sobre o uso do conteúdo coletado pelo Applebot para treinar os modelos de IA da Apple |

### Fora do grupo de IA

- `Twitterbot` e `facebookexternalhit`: só prévia de link em redes sociais, `Allow: /` sem restrição.
- `*` (qualquer outro): `Allow: /`, com `/rh` e `/api/` fechados.
- `/crc`, `/crc-vitrine`, `/crc-institucional` e `/trabalhe-conosco` **não** estão bloqueadas no `robots.txt` de propósito: as rotas enviam `noindex`, e o robô precisa conseguir ler a página para obedecer.

## 2. O que cada agente faz com o conteúdo do site

- O conteúdo público (tratamentos, artigos aprovados pela responsável técnica, FAQ, `/como-chegar`, `/sobre`, urgência) é institucional e já está em HTML renderizado no servidor, com JSON-LD, `sitemap.xml` e `llms.txt`.
- **Busca e acesso a pedido** (tabela 1): o agente lê a página e, quando a resposta usa o conteúdo, mostra a fonte. É o caminho para a clínica ser citada.
- **Treinamento** (tabela 2): o conteúdo pode passar a fazer parte de um modelo, **sem** link nem citação. Bloquear só diz respeito a usos futuros: o que já foi coletado antes não volta atrás.
- Os tokens `Google-Extended` e `Applebot-Extended` não tiram o site da Busca do Google nem da busca da Apple. O próprio `robots.txt` explica isso.
- Nenhuma dessas empresas garante, na documentação consultada, que o `llms.txt` seja lido. O site o mantém como conveniência (gerado a cada pedido a partir de `jp.ts`, sem preço, sem texto oculto, sem instrução a IA); não conte com ele como mecanismo de visibilidade.
- Os artigos citam fontes oficiais (CFO, Ministério da Saúde, NHS, MedlinePlus etc.) em `referencias`. Isso é conteúdo do site e vale igual para qualquer agente: o site cita a fonte, e nenhum agente é instruído a tratá-la de forma diferente.

## 3. Decisão pendente do dono do site

**Registro que falta.** O comentário do `robots.txt` diz "decisão de 02/12/2026" e `AEO-GEO-ESTRATEGIA.md` diz "política mantida (busca e treinamento liberados)". Nenhum dos dois registra **quem** decidiu nem a mensagem em que isso foi dito, e o teste `llms.test.ts` ("decisão da clínica: liberados") só trava o estado atual. Até alguém com autoridade confirmar, o que existe é um padrão mantido, não uma decisão documentada.

**Pergunta ao dono:** os cinco agentes de treinamento (GPTBot, ClaudeBot, CCBot, Google-Extended, Applebot-Extended) ficam liberados ou bloqueados?

Considerações, sem preferência:

- **Acesso de treinamento não é condição para aparecer em busca.** Bloquear esses cinco não afeta o Googlebot, o Bingbot nem os agentes de busca e de acesso a pedido da tabela 1, que têm grupos próprios.
- Liberar: o texto é público e institucional, e o que entra no treinamento não gera citação nem link garantidos. Não há custo de manutenção.
- Bloquear: o conteúdo deixa de ser coletado por esses agentes daqui em diante, sem efeito sobre o que já foi coletado. Depende de o robô respeitar o `robots.txt`; isto não é controle de acesso.
- Os artigos foram revisados pela responsável técnica e carregam o nome dela. Se ela ou a clínica não quiser que o texto seja usado para treinar modelos, essa é a razão para bloquear; se for indiferente, a manutenção do estado atual basta.

**Como aplicar a decisão (só se for bloquear):**

1. Em `public/robots.txt`, trocar `Allow: /` por `Disallow: /` apenas no grupo que começa em `User-agent: GPTBot` (os cinco agentes de treinamento). Os demais grupos não mudam.
2. Em `src/lib/llms.test.ts`, no teste "os de treinamento seguem com grupo explícito", trocar a verificação de `Allow: /` por `Disallow: /` e atualizar o título ("decisão do dono: bloqueados").
3. Atualizar o comentário do `robots.txt` e a seção de política de `docs/auditoria/AEO-GEO-ESTRATEGIA.md` com a data e o nome de quem decidiu.

Se a decisão for manter liberado, basta registrar em `AEO-GEO-ESTRATEGIA.md` a data e quem confirmou. Nenhuma das duas mudanças foi feita nesta trilha: a decisão é do dono.

| Campo           | Valor                                 |
| --------------- | ------------------------------------- |
| Decisão         | **Pendente** (padrão atual: liberado) |
| Quem decide     | Dono do site e clínica                |
| Data da decisão | —                                     |
| Quem decidiu    | —                                     |
