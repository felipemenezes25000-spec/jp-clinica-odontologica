# Painel Growth Intelligence (CRC, `/crc/growth`)

> Entrega da trilha H do encerramento (GR-01 e GR-02, lacunas 57 a 62), 04/12/2026. Fase 1: sem migração, sem arquivo SQL novo, sem credencial externa.

## O que é

Uma tela do CRC (`/crc/growth`, aba "Growth" no grupo Performance, ao lado de Gestão) que reúne, num lugar só, de onde vêm os contatos, o que acontece depois e o que ainda não se mede: visão geral, aquisição, funil, custos e receita, SEO, SEO local, AEO, concorrência, performance e operação (estado de cada fonte).

Princípio: **todo número diz de onde vem; o que não tem fonte aparece como "Indisponível" com o motivo, nunca como zero.**

## Acesso e permissão

| Quem                    | Vê a tela | Vê custo e receita |
| ----------------------- | --------- | ------------------ |
| admin, gestor           | sim       | sim                |
| marketing               | sim       | não                |
| crc, recepção, dentista | não       | não                |

- Server function `carregarGrowth` (`src/lib/crc/api.ts`) usa `comContexto("ver_analytics_gerencial")`: a permissão existente mais restrita que cabe. Nenhuma permissão nova, RBAC intocado.
- Custo, gasto, ROAS e receita só com `ver_financeiro`. Sem a permissão, o bloco financeiro **nem é lido** do banco.
- A organização vem sempre do contexto da sessão. A unidade (`?clinica=`) só vale se o usuário a alcança (`ctx.alcanca`).
- Período validado: 7, 30 ou 90 dias (`?periodo=`). Outro valor é recusado no servidor e ignorado na URL.
- A tela não entra em sitemap, `llms`, busca interna nem IndexNow: o layout `/crc` é `noindex, nofollow`, o IndexNow declara que `/rh`, `/crc` e `/api` nunca vão, e a lista de rotas cacheáveis em `src/server.ts` é de permitidos. Testes em `growth-privacidade.test.ts`.

## O que é medido (fase 1)

**"Eventos no período", não coorte.** Contatos criados na janela e consultas que começam na janela são números independentes. Não dizem "dos contatos, quantos agendaram": isso exige a função de coorte (fase 2, abaixo).

| Etapa                          | Fonte                                                       | Situação                         |
| ------------------------------ | ----------------------------------------------------------- | -------------------------------- |
| Sessões, interesse, formulário | GA4 (`page_view`, `generate_lead`)                          | sem credencial: indisponível     |
| Contatos recebidos             | `crc_leads` (contagem exata, `chave_dedupe`)                | medida                           |
| Contatos com ficha de paciente | `crc_leads.patient_id` não nulo                             | medida                           |
| Agendamentos no período        | `crc_appointments` (início no período, status != CANCELLED) | **provisória**, todas as origens |
| Consultas realizadas           | `crc_appointments` status COMPLETED                         | **provisória**, todas as origens |
| Eventos de oportunidade        | `crc_funnel_events` (só etapas com emissor)                 | medida                           |
| Receita confirmada / potencial | `crc_receita_por_mes`                                       | só com `ver_financeiro`          |

Escondidas (nenhum código as emite): `primeiro_contato`, `paciente_respondeu`, `consulta_agendada` de `crc_funnel_events`. A tela mostra uma nota, não zero.

Regras de contagem (`src/lib/crc/dominio/growth-funil.ts`):

- Clique e formulário **nunca** são somados como pessoas. Contato é por `chave_dedupe` (uma pessoa por dia); paciente, por `patient_id`, que nunca sai do servidor.
- Origem sem campanha entra no balde explícito **"Direto / sem campanha"**.
- Janela de atribuição do CRC: 90 dias (`JANELA_DIAS` de `dominio/atribuicao.ts`, reaproveitado).
- Comparação entre períodos só com a mesma duração (a janela anterior tem o mesmo número de dias); base zero ou ponta oculta por privacidade também bloqueiam.
- Fuso: America/Sao_Paulo (`dominio/dia-local.ts`). O dia de hoje conta e está em andamento.

### Definições provisórias (aguardam o Felipe)

- **Agendamento**: proposta é a primeira consulta do paciente ligado ao contato, com início depois da chegada do contato e status diferente de CANCELLED. Hoje a tela conta consultas do período, de todas as origens.
- **Paciente novo**: proposta é paciente ligado a um contato do período que teve consulta COMPLETED. Sem a coorte, não se calcula custo por paciente novo.

A tela diz isso (seção Funil e etiqueta "Provisória"). Enquanto não houver aprovação, não use esses números para decidir verba.

## Custos e fórmulas (`dominio/growth-custos.ts`)

Calculados **só sobre o mês fechado anterior**, porque o gasto é lançado por mês (`crc_ad_spend`). Dividir um mês de gasto por 7 dias de contato daria um custo falso e plausível.

| Medida                  | Fórmula                                    | Hoje                                                  |
| ----------------------- | ------------------------------------------ | ----------------------------------------------------- |
| CPL                     | gasto ÷ contatos recebidos no CRC          | disponível com gasto lançado e >= 5 contatos          |
| CPA                     | gasto ÷ quantidade de **uma ação nomeada** | indisponível: sem contagem atribuída                  |
| Custo por paciente novo | gasto ÷ pacientes novos atribuídos         | indisponível: exige coorte (fase 2)                   |
| ROAS                    | receita **confirmada atribuída** ÷ gasto   | indisponível: não há atribuição de receita a anúncios |

Qualquer denominador zero, gasto ausente ou zero, receita ausente, ou falta de atribuição vira `indisponivel` com o motivo. Moeda BRL. Receita confirmada e valor potencial são exibidos separados e nunca somados (invariante já testada em `invariantes-arquiteturais.test.ts`).

A receita confirmada do mês é mostrada como "todas as origens" e dita "não é receita de anúncio".

## Privacidade por construção

- O agregador só devolve contagens e somas. O painel é montado **campo a campo** em `aplicacao/growth-painel.ts` (nenhum `...dados` do banco). Nenhum nome, telefone, e-mail, `patient_id`, mensagem, procedimento, `gclid`, `fbclid`, `utm_term` ou `landing_page` existe no tipo `PainelGrowth`.
- **Supressão de células < 5** (`dominio/growth-supressao.ts`): em qualquer quebra (campanha, unidade, etapa, custo por campanha) a célula com 1 a 4 casos mostra "menos de 5" e o número não sai do servidor. Zero continua zero.
- **Supressão complementar**: se só uma célula fica oculta e o total é mostrado, a menor célula visível também é ocultada; se não há outra, é o total que some. Isso vale também para o custo (gasto ÷ CPL devolveria a contagem).
- Quebras por `landing_page` e `utm_term` não existem nesta fase.
- `gclid`/`fbclid` não são lidos em nenhuma visão.
- Teste de varredura: `growth-privacidade.test.ts` faz o leitor **vazar** PII sintética de propósito e procura chaves e valores proibidos no JSON final. O e2e confere ausência de e-mail e telefone na página.

## Fontes e estados (`src/lib/crc/growth/`)

Contrato único `AdaptadorResultado<T>`: `fonte`, `estado` (`conectado`, `sem_credenciais`, `sem_dados`, `parcial`, `erro`, `desatualizado`), `dados`, `coletadoEm`, `periodo` (fuso America/Sao_Paulo), `versaoMetrica`, `aviso`, `proximoPasso`, `responsavel`.

Execução (`executarAdaptador`): nunca lança, timeout por tentativa (4 s), no máximo 2 retentativas (só para falha de transporte), somente leitura, texto de erro de terceiros nunca vai ao resultado. O orquestrador usa `Promise.allSettled`: uma fonte lenta ou quebrada vira `erro` naquela fonte e o resto do painel segue.

| Fonte        | Estado hoje     | Frescor   | O que falta (próximo passo, responsável)                                                                                                          |
| ------------ | --------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| CRC          | ao vivo         | sem prazo | recepção registrar contatos de WhatsApp; manter o sync do Dental Office                                                                           |
| GSC          | sem credenciais | 5 dias    | Felipe: conta de serviço de leitura e `GSC_CLIENT_EMAIL`, `GSC_PRIVATE_KEY`, `GSC_SITE_URL`                                                       |
| GA4          | sem credenciais | 5 dias    | Felipe: `GA4_PROPERTY_ID`, `GA4_CLIENT_EMAIL`, `GA4_PRIVATE_KEY`                                                                                  |
| GBP          | sem credenciais | 5 dias    | Felipe: aprovação da API de Performance; `GBP_LOCATION_ID`, `GBP_CLIENT_ID`, `GBP_CLIENT_SECRET`, `GBP_REFRESH_TOKEN`                             |
| Ads          | sem credenciais | 5 dias    | Felipe: concluir a verificação do anunciante (conta suspensa); `GOOGLE_ADS_DEVELOPER_TOKEN`, `GOOGLE_ADS_CUSTOMER_ID`, `GOOGLE_ADS_REFRESH_TOKEN` |
| AEO          | sem dados       | 35 dias   | Felipe: rodar `scripts/monitor-aeo.mjs`, versionar `docs/monitoramento/aeo/`, novo deploy                                                         |
| Concorrência | sem dados       | 35 dias   | Felipe: rodar o monitor, versionar `docs/monitoramento/concorrentes/`, novo deploy                                                                |
| Performance  | conectado (lab) | 35 dias   | medir no PageSpeed após cada deploy e acrescentar em `performance-lab.json`                                                                       |

Segredos ficam em variáveis de ambiente do servidor; os adaptadores externos só são carregados por `await import()` dentro do handler e só o **nome** da variável ausente aparece no aviso. Os leitores reais (chamadas às APIs) **não foram implementados**: dependem de credenciais e aprovações externas. Quando existirem, entram como o parâmetro `leitor` de `criarAdaptadorExterno`, sem mexer em contrato, orquestrador ou tela.

### Retrato do build (AEO, concorrência, performance)

Esses três são lidos de arquivos versionados por `import.meta.glob(..., ?raw)` em módulos que só o servidor carrega: o runtime da Vercel não enxerga `docs/` em disco. Consequência dita na tela: **uma coleta nova só aparece depois de um novo deploy.** Sem arquivos, a fonte é `sem_dados`; passado o prazo, `desatualizado`. Nunca se mostra o texto bruto das respostas das IAs, só taxas agregadas (denominador = consulta válida; sem consulta válida a taxa é nula, não zero). A concorrência mostra cobertura (lidos/total) e lacunas, sem estimar tráfego.

`docs/auditoria/performance-lab.json` guarda as medições de laboratório já documentadas em `PERFORMANCE.md` (03/12 Lighthouse em produção; 04/12 ~02h20 e ~07h PageSpeed, deploy `dpl_GBxtfsKF3KZszSzcjbkPEdJZmn5S`, commit `0536ec9`), todas com `tipo: "laboratorio"` e `crux: null`. O orçamento de bundle é lido de `scripts/orcamento-de-bundle.json` (o mesmo que `conferir-bundle.mjs` aplica), sem cópia. Para registrar uma medição nova, acrescente um item em `medicoes` (nunca edite um antigo); o teste valida o arquivo real contra o esquema.

## Escopo de unidade

As RPCs existentes (`crc_leads_por_campanha`, `crc_funil_do_periodo`, `crc_receita_por_mes`) recebem só a organização. Por isso, quem não alcança todas as unidades, ou escolhe uma, recebe só o que dá para filtrar por `clinic_id` com contagem exata (contatos, contatos com ficha, agendamentos, consultas realizadas, faltas). Campanha, funil de eventos, gasto e receita somem nesse recorte, e a tela diz por quê: mostrar o total da organização a quem só enxerga uma unidade vazaria o número das outras.

## Tetos e leituras

Nenhum número vem de `selecionar(...).length`. Contagens usam `contar` (HEAD com `Content-Range`); o gasto é contado antes de ser lido e, se passar de 500 lançamentos ou a leitura vier incompleta, o custo é omitido em vez de sair menor. Isso respeita o invariante "sem consulta limitada tratada como total".

## Fase 2 (opcional, NÃO feita)

Função SQL de coorte `supabase/48-crc-growth-coorte.sql` (`stable`, sem `security definer`, parâmetros organização, clínicas e período; devolve só contagens por origem e mês: leads, com paciente, com agendamento, com COMPLETED, no fuso America/Sao_Paulo). Não foi criada porque esta trilha proíbe arquivo novo em `supabase/` e qualquer DDL. Desbloqueia: custo por paciente novo, "dos contatos, quantos agendaram" e ROAS por origem. Antes de aplicar em qualquer banco é preciso autorização separada; só em banco de teste/CI (`aplicar-schema.mjs`), o adaptador testaria a existência da função e responderia `parcial` se faltasse. Rollback: `drop function`. A migração 47 nunca é reaplicada.

## Pendências

- Felipe aprovar as definições de "agendamento" e "paciente novo".
- Credenciais e aprovações das fontes externas (tabela acima); a conta do Google Ads segue suspensa.
- Rodar o monitor de AEO e de concorrência e versionar os resultados.
- Fase 2 (coorte) e atribuição de lead no formulário (lacuna 56, fora desta trilha).
- GR-03 (conversões offline) não se aplica por política e privacidade; o painel usa só o funil agregado interno.
