# SEO local

> Atualizado em 04/12/2026 (missão final). Rodada anterior: `historico/`.

## O que existe no site

- **NAP numa fonte só** (`src/lib/jp.ts`), idêntico em HTML, JSON-LD e llms.txt, com testes. Endereço: R. Rio Verde, 1029 — Vila Bruna, São Paulo-SP, 02934-201.
- **`/como-chegar`** (SEOL-01, novo): endereço, referências locais (`COMO_CHEGAR`), horário, telefone, rota no Google Maps e regiões atendidas. Indexável, no sitemap, no llms.txt, com WebPage + BreadcrumbList e cache de borda. Não é página de bairro: é a página de localização da única unidade.
- **Regiões atendidas** (SEOL-02): frase gerada de `CLINICA.regioes` (Freguesia do Ó, Cachoeirinha, Pirituba) — a mesma fonte do `areaServed` do JSON-LD — exibida em `/como-chegar` e, desde 04/12, no bloco de endereço da home, com link para `/como-chegar`. Deixa explícito que o endereço é um só (Vila Bruna).
- **Entidade ligada ao Perfil da Empresa**: `hasMap` e `sameAs` apontam para a ficha do Google por CID (`PERFIL_GOOGLE` em jp.ts). Nota e total de avaliações **não** entram em marcação.
- **Horário estruturado** (`HORARIO_ESTRUTURADO`) amarrado por teste ao texto exibido e ao "aberto agora".
- Artigos com a frase factual de localização montada de jp.ts (sem afirmar que a clínica faz o procedimento do artigo).
- `*.vercel.app` recebe `X-Robots-Tag: noindex` nas respostas do servidor, para preview não competir com o domínio oficial.

## Regras mantidas

- **Sem páginas de bairro** (doorway). Pirituba/Cachoeirinha aparecem como região atendida, não como endereço.
- Referência perecível: "obras da futura estação Penteado do metrô" vale até a estação Itaberaba–Hospital Vila Penteado abrir (entrega prevista para o fim de 2026). Um teste vence em 01/02/2027 para forçar a reconferência.

## Fora do site

- Perfil da Empresa: ver `GOOGLE-BUSINESS-PROFILE.md` (divergência de telefone principal, UTM, descrição "25 → 24 anos").
- Diretórios vistos nas buscas: dentmap (2 perfis; cita profissional fora da equipe), Waze, Serasa, encontreumdentista (Dra. Juliana). `jpodonto.codental.site` aparece na busca por "telefone" da JP — **verificar** se é perfil de outra empresa (JP Odonto é outra PJ).
- Convênios: site 8 (logos carregam), CRC 6. Confirmar a lista oficial com a clínica antes de mexer.
- Bing Webmaster Tools: pendente (conta Microsoft da JP).
