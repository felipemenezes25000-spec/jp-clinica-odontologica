# 02 — SEO local

> Auditoria de 02/12/2026, branch `claude/auditoria-360`, base `3aa056e` (main). Só registra como feito o que está no diff e foi executado; o resto aparece como pendência.

## NAP no repositório (fonte única: `src/lib/jp.ts`)

| Campo               | Valor no código                                                         | Conferido contra                                                               |
| ------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Nome                | JP Clínica Integrada Odontológica                                       | —                                                                              |
| Razão social        | J P Clínica Integrada Odontológica LTDA                                 | —                                                                              |
| CNPJ                | 42.401.404/0001-37                                                      | —                                                                              |
| CRO-PJ              | CRO-SP 4491                                                             | Letreiro da fachada. O próprio código registra que não achou consulta pública. |
| Endereço            | R. Rio Verde, 1029 — Vila Bruna, São Paulo-SP, 02934-201                | Coordenadas do Google no código                                                |
| Telefone / WhatsApp | (11) 3975-9902 / (11) 97616-5117                                        | Varredura: nenhum outro número em site ou social                               |
| Horário             | Seg–sex, 08:00–18:00                                                    | JSON-LD igual                                                                  |
| Responsável técnica | Dra. Juliana Pelisser Barbosa, CROSP 75.159                             | —                                                                              |
| Perfis              | instagram.com/jpclinicaodontologica, facebook.com/jpclinicaodontologica | São os únicos `sameAs`                                                         |

O código registra uma divergência conhecida: o Perfil da Empresa no Google diz "Há 25 anos" e a clínica confirmou 24. Quem precisa corrigir é o perfil.

## Google Business Profile

Não há acesso ao perfil nesta sessão. **Nada foi alterado nem conferido ao vivo.** Checklist para quem tiver acesso de proprietário:

1. Categoria principal "Dentista" e secundárias apenas para serviços prestados de fato, como "Clínica odontológica" e "Odontopediatra" se houver profissional habilitado.
2. Corrigir "Há 25 anos" para 24 (fundação em 17/08/2002).
3. O NAP deve bater exatamente com a tabela acima, inclusive o CEP 02934-201.
4. Link do site apontando para `https://www.jpclinicaodontologica.com.br/` (www, porque o apex responde 308).
5. Serviços espelhando os 8 tratamentos com página, com links para `/tratamentos/<slug>`.
6. Fotos reais e atuais, sem ninguém que saiu da equipe (ver 07).
7. Responder avaliações sem expor dados de saúde do paciente. Nunca pedir avaliação só a quem ficou satisfeito nem oferecer recompensa.
8. Atualizar `AVALIACOES` em `jp.ts` sempre a partir da ficha. A última conferência direta, segundo o código, foi em 21/09.

## Páginas geográficas

Nenhuma página de bairro foi criada. As regiões declaradas pela clínica (Freguesia do Ó, Cachoeirinha e Pirituba) já estão no `areaServed` e nos títulos. Criar páginas por bairro sem conteúdo diferenciado seria o padrão de doorway pages que a missão proíbe. Uma página como "Pirituba" só se justifica com conteúdo real, por exemplo a história da mudança em 2024 e o trajeto.

## Autoridade local (oportunidades, nada executado)

Cadastro no CRO-SP (já existe por exigência legal), associações de bairro e comerciais da Freguesia do Ó, páginas de rede credenciada dos convênios listados em `jp.ts` (que geralmente têm buscador de dentistas com link) e imprensa local. Não comprar links.
