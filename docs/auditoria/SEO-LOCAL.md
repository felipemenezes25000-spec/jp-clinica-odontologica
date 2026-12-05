# SEO local

> Atualizado em 04/12/2026 (missão final). Rodada anterior: `historico/`.

## O que existe no site

- **NAP numa fonte só** (`src/lib/jp.ts`), idêntico em HTML, JSON-LD e llms.txt, com testes. Endereço: R. Rio Verde, 1029 – Vila Bruna, Freguesia do Ó, São Paulo – SP, 02934-201. Telefone principal = WhatsApp (11) 97616-5117 (como no Perfil da Empresa); fixo (11) 3975-9902 como secundário, nos dois `contactPoint`. Coordenadas do Perfil no `geo`.
- **`/como-chegar`** (SEOL-01, novo): endereço, referências locais (`COMO_CHEGAR`), horário, telefone, rota no Google Maps e regiões atendidas. Indexável, no sitemap, no llms.txt, com WebPage + BreadcrumbList e cache de borda. Não é página de bairro: é a página de localização da única unidade.
- **`/como-chegar` (04/12)**: distância de carro de seis bairros (OSRM sobre OpenStreetMap, sem trânsito e sem tempo de viagem), transporte público pelo Google Maps e SPTrans (nenhuma linha afirmada) e foto da fachada.
- **`/sobre`** (04/12): história (fundada em 17/08/2002 em Pirituba, na Vila Bruna desde 01/2024, JP desde 07/2020), RT, equipe, razão social, CNPJ, inscrição no CRO e a frase confirmada: "clínica independente da Freguesia do Ó, sem relação com a rede JP Odonto". AboutPage com `disambiguatingDescription`.
- **`/urgencia-odontologica`** (04/12): urgência de segunda a sexta, das 9h às 18h (`URGENCIA`, horário próprio; a clínica abre às 8h), WhatsApp e fixo, endereço e os artigos aprovados. O texto clínico de urgência está em rascunho para a RT.
- **`/tratamentos`** (04/12): índice com os 8 tratamentos (CollectionPage); a trilha de cada tratamento passa por ele.
- **lastmod** de toda página fixa vem de `src/lib/sitemap-datas.ts`, travado por assinatura do conteúdo: mudou o texto, o teste exige data nova.
- **Regiões atendidas** (SEOL-02): frase gerada de `CLINICA.regioes` (Freguesia do Ó, Cachoeirinha, Pirituba) — a mesma fonte do `areaServed` do JSON-LD — exibida em `/como-chegar` e, desde 04/12, no bloco de endereço da home, com link para `/como-chegar`. Deixa explícito que o endereço é um só (Vila Bruna).
- **Entidade ligada ao Perfil da Empresa**: `hasMap` e `sameAs` apontam para a ficha do Google por CID (`PERFIL_GOOGLE` em jp.ts). Nota e total de avaliações **não** entram em marcação.
- **Horário estruturado** (`HORARIO_ESTRUTURADO`) amarrado por teste ao texto exibido e ao "aberto agora".
- Artigos com a frase factual de localização montada de jp.ts (sem afirmar que a clínica faz o procedimento do artigo).
- `*.vercel.app` recebe `X-Robots-Tag: noindex` nas respostas do servidor, para preview não competir com o domínio oficial.

## Regras mantidas

- **Sem páginas de bairro** (doorway). Pirituba/Cachoeirinha aparecem como região atendida, não como endereço.
- Referência perecível: "obras da futura estação Penteado do metrô" vale até a estação Itaberaba–Hospital Vila Penteado abrir (entrega prevista para o fim de 2026). O vencimento (01/02/2027) é dado em `src/lib/monitor-producao/referencias.ts` e vira aviso no monitor diário, sem derrubar o CI.

## Fora do site

- Perfil da Empresa: ver `GOOGLE-BUSINESS-PROFILE.md`. Telefone principal alinhado (WhatsApp nos dois lados, conferido em 04/12/2026). Falta: descrição "25 → 24 anos", UTM no link do site (padrão único `utm_medium=gbp`), fotos de quem saiu. Diff proposto em `GOOGLE-BUSINESS-PROFILE.md`.
- Diretórios vistos nas buscas: dentmap (2 perfis; cita profissional fora da equipe), Waze, Serasa, encontreumdentista (Dra. Juliana). `jpodonto.codental.site` aparece na busca por "telefone" da JP — **verificar** se é perfil de outra empresa (JP Odonto é outra PJ).
- Convênios: site 8 (logos carregam), CRC 6. Confirmar a lista oficial com a clínica antes de mexer.
- Bing Webmaster Tools: pendente (conta Microsoft da JP).

## Relatório semanal do Search Console (SEO-01)

Código pronto, somente leitura: `scripts/relatorio-search-console.mjs` + `src/lib/search-console/`, e o workflow `.github/workflows/relatorio-search-console.yml` (segunda-feira, e `workflow_dispatch`). Sem o secret o job **não falha**: grava um resumo `sem_credenciais` sem nenhum número e sai com 0. Nada é consultado até o dono fazer o passo a passo abaixo.

O que o relatório traz: janela fixa de 7 dias terminando 3 dias antes da execução (atraso do Search Console), período, propriedade, fonte e `dataState` gravados; cliques, impressões, CTR (Σcliques/Σimpressões) e posição média ponderada por impressões, para marca, não marca e homônimo (JP Odonto, à parte) e por tipo de página (home, tratamentos, urgência, /como-chegar, artigos, sobre); consultas ocultas (total sem dimensão menos a soma por consulta) como limitação, nunca zero; dias sem dado e dias provisórios; `sitemaps.list` (envio, última leitura, erros, enviadas e, se a API informar, indexadas); inspeção de URL só com `--inspecionar N` (até 25, bem abaixo da cota de 2.000/dia e 600/min), registrando veredito, estado de cobertura e canonical do Google × declarado. Consultas com e-mail ou 8+ dígitos nunca entram nas listas. Saída em `docs/monitoramento/search-console/AAAA-Wnn-<runId>.json` e `.md`, que nunca sobrescreve. No workflow, vai como artefato (sem commit).

### Passo a passo para o DONO (Felipe) — nada disso foi feito por código

1. No Google Cloud (projeto da JP ou um novo), ativar a API **Google Search Console API**.
2. Em IAM e administrador > Contas de serviço, criar uma conta (ex.: `gsc-leitura`) **sem nenhum papel de projeto**.
3. Nessa conta, Chaves > Adicionar chave > JSON. Guardar o arquivo fora do repositório.
4. No Search Console (conta `felipemenezes20000`), propriedade `https://www.jpclinicaodontologica.com.br/` > Configurações > Usuários e permissões > Adicionar usuário: o e-mail `client_email` da conta de serviço, permissão **Restrita** (somente leitura).
5. No GitHub, Settings > Secrets and variables > Actions > New repository secret: nome `GSC_CREDENCIAIS_JSON`, valor = o conteúdo inteiro do JSON. Apagar o arquivo local depois.
6. Rodar o workflow "Relatório do Search Console" manualmente (workflow_dispatch) e baixar o artefato. Se vier `sem_permissao`, o passo 4 não foi feito na propriedade certa.
7. Em máquina local (opcional): `GSC_CREDENCIAIS_JSON='{…}' node scripts/relatorio-search-console.mjs --executar`. Sem `--executar` o script só diagnostica.

Limitações que valem sempre: dados de 2 a 3 dias atrás são provisórios; a API omite consultas anônimas; no máximo 25.000 linhas por pedido.

## NAP em fonte única (LOC-01) — fechado em 04/12/2026

- `src/lib/nap-fonte-unica.test.ts` amarra: o texto aprovado de `urgencia.ts` (congelado por impressão digital, não editado) contém logradouro, bairro, "Freguesia do Ó", WhatsApp e fixo de `CLINICA`; as regex do detector do AEO reconhecem os valores de `CLINICA`; e uma varredura reprova telefone, CEP e "R. Rio Verde, 1029" escritos em código de `src` fora de `jp.ts`, `urgencia.ts` e `aeo/analisar.ts` (comentários e testes ficam de fora).
- `EXPEDIENTE` (`horario.ts`) agora deriva de `HORARIO_ESTRUTURADO`, sem número paralelo; nenhum texto renderizado mudou.
- `aeo/analisar.ts` mantém os dígitos literais: o Node o carrega direto e ele não pode importar `jp.ts` (que importa imagens com `@/`). A igualdade é provada por teste, e a pasta `src/lib/aeo` é de outra trilha.

## /como-chegar: afirmações e fontes (LOC-01)

| Afirmação na página                                                                                                        | Fonte hoje                                                                                                                                  | Verificável em fonte oficial?                                                                                                                                                                                                   | Situação                                                                                                                |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Endereço, CEP, telefone, horário                                                                                           | `jp.ts` (clínica) e ficha do Google                                                                                                         | sim, é o NAP                                                                                                                                                                                                                    | ok                                                                                                                      |
| "Travessa da Av. Edgar Facó", "esquina com o supermercado Violeta", "perto do Hospital Geral de Vila Penteado"             | informado pela clínica (comentário em `jp.ts`)                                                                                              | só o hospital e a avenida são verificáveis em mapa; o supermercado vem da clínica                                                                                                                                               | manter; entra no checklist da clínica                                                                                   |
| "Próximo às obras da futura estação Penteado do metrô"                                                                     | campo `evidencia` de `src/lib/monitor-producao/referencias.ts` (04/12/2026: 87,7% das obras em 02/11/2026, entrega prevista no fim de 2026) | **não confirmado hoje**: a busca de 04/12 não achou fonte oficial atual do Metrô/Governo de SP; matérias de 01/2026 e 04/2026 falam em operação da 1ª fase em out/2026 e a estação oficial é "Itaberaba–Hospital Vila Penteado" | **texto mantido** (não mexer antes de a clínica e uma fonte oficial atual confirmarem); risco real de já estar defasado |
| Distâncias de carro (Vila Penteado 1,9 km; Freguesia do Ó 3,0; Pirituba 3,8; Brasilândia 4,0; Limão 6,2; Cachoeirinha 7,8) | medidas "no OSRM/OpenStreetMap em 04/12/2026" (comentário em `dados.ts`)                                                                    | a página já mostra a data da medição ("em 04/12/2026"); seguem sem coordenadas e sem script                                                                                                                                     | pendente: coordenadas por bairro e `scripts/medir-distancias.mjs`                                                       |
| Transporte público                                                                                                         | link do Google Maps (modo transporte) e site da SPTrans; nenhuma linha afirmada                                                             | sim (os links são os oficiais)                                                                                                                                                                                                  | ok                                                                                                                      |
| Estacionamento, acessibilidade, ônibus                                                                                     | **não afirmados** (teste barra)                                                                                                             | —                                                                                                                                                                                                                               | só afirmar com confirmação da clínica; só "barras de apoio" está confirmado                                             |

O vencimento da referência do metrô (01/02/2027) não é mais um teste: é dado em `referencias.ts` e vira aviso no monitor diário (`scripts/verificar-producao.mjs`).

## Vila Cruz das Almas (LOC-01)

Não consta em nenhuma região atendida (`CLINICA.regioes` = Freguesia do Ó, Cachoeirinha, Pirituba), nem no site, nem no JSON-LD, nem no llms.txt, nem em documentos. É **região de busca, não confirmada**: não há evidência de oferta. Perguntar à clínica se atende e se quer divulgar; sem confirmação, fica fora de `regioes` e de `areaServed`, e sem página de bairro.

## Pedidos de indexação (SEO-01)

Cota diária do Search Console acabou na 6ª URL em 04/12/2026. Registrar data e resposta de cada pedido (só quem tem acesso à propriedade faz; não automatizar a interface). Datas de 04/12/2026 vêm de `STATUS-IMPLEMENTACAO.md`; células vazias = ainda não registrado.

| URL                                             | Situação                      | Data do pedido | Resposta    | Quem pediu |
| ----------------------------------------------- | ----------------------------- | -------------- | ----------- | ---------- |
| /                                               | já indexada                   | —              | —           | —          |
| /conteudo                                       | feito                         | 04/12/2026     | a registrar | Felipe     |
| /urgencia-odontologica                          | feito                         | 04/12/2026     | a registrar | Felipe     |
| /sobre                                          | feito                         | 04/12/2026     | a registrar | Felipe     |
| /tratamentos                                    | feito                         | 04/12/2026     | a registrar | Felipe     |
| /tratamentos/limpeza-profilaxia                 | feito                         | 04/12/2026     | a registrar | Felipe     |
| /tratamentos/clareamento-dental                 | feito                         | 04/12/2026     | a registrar | Felipe     |
| 5 artigos aprovados em 03/12                    | feito (slugs não registrados) | 04/12/2026     | a registrar | Felipe     |
| /como-chegar                                    | **falta**                     |                |             |            |
| /tratamentos/restauracoes                       | **falta**                     |                |             |            |
| /tratamentos/implantes-dentarios                | **falta**                     |                |             |            |
| /tratamentos/proteses-dentarias                 | **falta**                     |                |             |            |
| /tratamentos/ortodontia                         | **falta**                     |                |             |            |
| /tratamentos/odontopediatria                    | **falta**                     |                |             |            |
| /tratamentos/harmonizacao-orofacial             | **falta**                     |                |             |            |
| /conteudo/dor-de-dente-a-noite                  | provavelmente nunca pedido    |                |             |            |
| /conteudo/mau-halito-gengiva                    | provavelmente nunca pedido    |                |             |            |
| /conteudo/ranger-os-dentes-bruxismo             | provavelmente nunca pedido    |                |             |            |
| /conteudo/boca-seca-carie                       | provavelmente nunca pedido    |                |             |            |
| /conteudo/gestante-no-dentista                  | provavelmente nunca pedido    |                |             |            |
| /conteudo/carie-no-dente-de-leite               | provavelmente nunca pedido    |                |             |            |
| /conteudo/quanto-custa-implante-dentario        | provavelmente nunca pedido    |                |             |            |
| /conteudo/como-saber-se-um-dentista-e-bom       | provavelmente nunca pedido    |                |             |            |
| /conteudo/clareamento-caseiro-ou-no-consultorio | provavelmente nunca pedido    |                |             |            |

(Os prefixos `/conteudo/` e os slugs dos artigos seguem o sitemap; conferir no sitemap antes de pedir.) Ordem sugerida: /como-chegar, implantes, ortodontia, harmonização, depois os demais.

### IndexNow

Último envio registrado: 24 URLs, HTTP 200, em 05/12/2026 02:27, depois do deploy de `b961fbc` (todas as URLs com `lastmod` desde 04/12, o que cobre `824c8b3` e os deploys de 05/12). Para ver o que mudou: `node scripts/indexnow.mjs --desde <data ou commit>` (simulação) e, com autorização, `--enviar`. A cada envio, anotar aqui a data e a lista de URLs enviadas por deploy:

| Deploy / commit       | Data do envio | URLs enviadas                                                                             | Resposta |
| --------------------- | ------------- | ----------------------------------------------------------------------------------------- | -------- |
| rodada 8 (04/12/2026) | 04/12/2026    | 14 URLs                                                                                   | HTTP 200 |
| 824c8b3 a b961fbc     | 05/12/2026    | `/como-chegar` (05/12); clareamento e `/como-chegar` (02:24); 24 URLs desde 04/12 (02:27) | HTTP 200 |
| c9b1853               | 05/12/2026    | 11 URLs desde 05/12 (09:47): 5 artigos novos, `/conteudo`, 4 tratamentos e `/como-chegar` | HTTP 200 |
