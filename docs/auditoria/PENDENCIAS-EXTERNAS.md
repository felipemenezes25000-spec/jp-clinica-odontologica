# Pendências externas

| Pendência                                                                | Depende de                 | Tipo                   |
| ------------------------------------------------------------------------ | -------------------------- | ---------------------- |
| Merge desta rodada e deploy                                              | Autorização do responsável | Autorização            |
| GBP: 25→24 anos, categorias, serviços, UTM, fotos                        | Acesso ao GBP              | Autorização            |
| Search Console: indexação das páginas de tratamento; CWV de campo        | Acesso                     | Autorização            |
| Conversões offline CRC→Ads/Meta                                          | Contas + aprovação         | Autorização            |
| Pixel nas páginas de tratamento                                          | Jurídico (LGPD art. 11)    | Autorização            |
| Texto clínico das lacunas (canal, gengiva, siso, DTM, protocolo)         | Dentista revisor + RT      | Aprovação profissional |
| Confirmar e-mail comercial@ para publicar                                | Clínica                    | Informação             |
| Posição sobre "JP Odonto" (desambiguação explícita)                      | Clínica                    | Informação             |
| Bloquear ou não robôs de treinamento                                     | Clínica                    | Decisão                |
| Reivindicar perfil no dentmap (cita profissional que não está na equipe) | Clínica                    | Autorização            |
| RLS: rodar consulta em produção                                          | Acesso ao banco            | Autorização            |
| Rate limit compartilhado (KV/Postgres)                                   | Decisão de infraestrutura  | Autorização            |
| Teste com leitor de tela real                                            | Pessoa testando            | Validação              |
| Consultas reais em ChatGPT/Gemini/Perplexity                             | Conta e operador           | Validação              |
| Dependency graph no GitHub (checagem de PR)                              | Admin do repositório       | Autorização            |
| Revogar o token do GitHub exposto no chat                                | Dono da conta              | Segurança              |
