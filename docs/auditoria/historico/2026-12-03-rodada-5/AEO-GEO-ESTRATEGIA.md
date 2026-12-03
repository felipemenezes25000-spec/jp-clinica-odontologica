# Estratégia AEO/GEO

> Rodada de 03/12/2026 sobre a `main` em `0b81749` (PR #14), branch `claude/finalizacao-360`. Versões anteriores: `historico/`.

## Entidade

Grafo (implementado nas rodadas anteriores, ampliado aqui): `#clinica` (Dentist+MedicalClinic, `alternateName`, `disambiguatingDescription`, `taxID`, CRO-PJ, `contactPoint`, `founder`, `employee`) ← `#site` ← `#pagina`; 8 `#pessoa-*`; `MedicalWebPage` por tratamento com `BreadcrumbList`. Artigos futuros: `dadosDoArtigo` (autor/reviewedBy → `#pessoa-*`).

## Desambiguação

"JP Odonto" é rede com várias unidades em SP, razão social Invictus Serviços Odontológicos, CNPJ 33.241.158/0001-02 (fontes: resultados de busca de diretórios empresariais, 03/12/2026 — conferir em fonte oficial). Aparece em 5 das 6 buscas pela marca da JP. Feito: fatos distintivos (endereço único, CNPJ, CRO-PJ, domínio) no schema e no llms.txt, **sem** afirmar ausência de relação. `sameAs` continua só Instagram e Facebook oficiais.

## Crawlers

Política mantida (busca e treinamento liberados, /rh e /api bloqueados). IndexNow adicionado para Bing.

## Perguntas

101 perguntas em [`aeo-perguntas.json`](aeo-perguntas.json), por estágio (descoberta 15, informação 18, comparação 10, consideração 17, decisão 21, agendamento 11, pós-atendimento 9), com a página que responde ou "sem página"/"lacuna". As respostas **não foram escritas**: são clínicas e exigem revisão (ver AUTORIDADE-CLINICA.md). Lacunas não clínicas para a clínica responder: estacionamento, transporte público, exames para levar, urgência, sábado.

## Achado estrutural

`/tratamentos/implantes-dentarios` e `/tratamentos/clareamento-dental` servem a **landing de anúncio** (sem menu, foco em conversão — decisão do commit 7f7b09a). São as duas URLs canônicas orgânicas desses tratamentos. Se a busca orgânica de implante continuar ausente depois de indexada, testar uma versão orgânica mais completa nessa URL e manter a landing enxuta só em `/implante-dentario`.
