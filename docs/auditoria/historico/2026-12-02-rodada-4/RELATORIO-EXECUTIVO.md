# Relatório executivo

> Rodada de 02/12/2026 sobre a `main` em `b108aea` (PR #13). Evidência entre parênteses. Documentos das rodadas anteriores: `historico/2026-12-02-rodadas-1-a-3/`.

## Em uma frase

A base técnica (entidade, SEO, segurança, CI) está sólida e em produção. O que separa a JP dos concorrentes nas buscas de tratamento agora é **conteúdo clínico revisado e autoridade externa**, que dependem da clínica, não de código.

## Fatos medidos nesta rodada

- **Produção** está com o PR #13 (cabeçalhos `nosniff`/`SAMEORIGIN`/`Referrer-Policy`/`Permissions-Policy` presentes; `/crc-vitrine` com `noindex, nofollow`; Guilherme Fazzato ausente; validator.schema.org 0 erros/0 avisos em / e /tratamentos/implantes-dentarios — `curl` e validator em 02/12/2026 22:29 GMT).
- **Busca (12 consultas, ferramenta de busca deste agente, não Google):** JP em 1º para marca e "clínica odontológica Vila Bruna"; 2º–7º para "dentista/ortodontista/odontopediatra/clareamento Freguesia do Ó"; **ausente** para "implante dentário Freguesia do Ó", "prótese dentária Freguesia do Ó", "dentista Pirituba". Em todos os casos em que aparece, a URL é a **home**, nunca a página do tratamento. Ver AEO-GEO-MONITORAMENTO.md.
- **Confusão de marca:** a busca pelo nome devolve também `jpodonto.com.br` ("JP Odonto", rede, "desde 2001"). Outra empresa.

## O que foi feito nesta rodada (código, testado)

1. Grafo de entidade: 8 `Person` (RT, gestor, 6 da equipe) com `@id` estável, `worksFor`/`employee`/`founder`, registro no conselho; `WebPage` da home; `alternateName`, `medicalSpecialty`, `contactPoint` (telefone e WhatsApp).
2. `/llms.txt` gerado de `jp.ts` a cada pedido (sem cópia manual).
3. `robots.txt` com regras explícitas para buscadores de IA e treinamento.
4. CSP em **Report-Only** + endpoint `/api/csp-relatorio` que grava só diretiva e origem.
5. Limite de taxa em `/api/crc/lead` (10/IP/10 min por instância).
6. `lead_stage` nos `generate_lead` (`intencao` no clique, `formulario_enviado` no form) — clique deixa de ser indistinguível de lead no relatório, sem renomear a conversão do Ads.
7. E2E de SEO no HTML do servidor: 11 páginas indexáveis (status, title/description únicos, 1 H1, canonical próprio, JSON-LD parseável), crawl de links internos, cabeçalhos, robots e llms.
8. Social: cards de equipe e template de story regerados com a equipe atual; 3 PNGs de quem saiu removidos; documentos gerados atualizados; vídeos com a nota do Google regerados (ver INSTAGRAM em STATUS); calendário dez/2026–jan/2027.

## O que trava o próximo salto (fora do repositório)

1. **Texto clínico revisado** para as lacunas da lista de perguntas (canal, gengiva, siso, DTM, protocolo) — exige dentista revisor.
2. **Google Business Profile**: corrigir "25 anos" → 24, categorias, serviços, link com UTM.
3. **Search Console/GA4/Ads**: dados de campo e confirmação de quais URLs estão indexadas.
4. **Citações externas** (dentmap já cita; Doctoralia, associações, imprensa local).
