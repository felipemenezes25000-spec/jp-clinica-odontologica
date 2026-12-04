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
- Referência perecível: "obras da futura estação Penteado do metrô" vale até a estação Itaberaba–Hospital Vila Penteado abrir (entrega prevista para o fim de 2026). Um teste vence em 01/02/2027 para forçar a reconferência.

## Fora do site

- Perfil da Empresa: ver `GOOGLE-BUSINESS-PROFILE.md`. Telefone principal agora alinhado (WhatsApp nos dois lados). Falta: descrição "25 → 24 anos", UTM no link do site, fotos de quem saiu.
- Diretórios vistos nas buscas: dentmap (2 perfis; cita profissional fora da equipe), Waze, Serasa, encontreumdentista (Dra. Juliana). `jpodonto.codental.site` aparece na busca por "telefone" da JP — **verificar** se é perfil de outra empresa (JP Odonto é outra PJ).
- Convênios: site 8 (logos carregam), CRC 6. Confirmar a lista oficial com a clínica antes de mexer.
- Bing Webmaster Tools: pendente (conta Microsoft da JP).
