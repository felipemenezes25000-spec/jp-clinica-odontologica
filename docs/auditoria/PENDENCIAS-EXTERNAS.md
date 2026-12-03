# Pendências externas

| Pendência                                                                          | Depende de           | Tipo                   |
| ---------------------------------------------------------------------------------- | -------------------- | ---------------------- |
| Revogar o token GitHub colado no chat                                              | Dono da conta GitHub | Segurança — urgente    |
| Merge da branch claude/finalizacao-360 e deploy                                    | Responsável          | Autorização            |
| Aplicar supabase/47 no Supabase de produção (aditivo)                              | Dono do banco        | Autorização            |
| Rodar scripts/indexnow.mjs após deploy                                             | Responsável          | Autorização            |
| Comparar sessões GA4 antes/depois do GTM adiado                                    | Acesso GA4           | Acesso                 |
| Search Console + Bing Webmaster: indexação das páginas de tratamento, CWV de campo | Acesso               | Acesso                 |
| GBP: 25→24 anos, categorias, serviços, UTM, fotos                                  | Acesso GBP           | Acesso                 |
| Lista oficial de convênios (site 8 × CRC 6)                                        | Clínica              | Informação             |
| Posição sobre JP Odonto; verificar jpodonto.codental.site                          | Clínica              | Informação             |
| Estacionamento, transporte, exames, urgência, sábado                               | Clínica              | Informação             |
| Revisão clínica dos artigos prioritários                                           | Dentista + RT        | Aprovação profissional |
| Consultas em ChatGPT/Gemini/Perplexity/Copilot                                     | Operador com contas  | Acesso                 |
| Ads/Meta: auditoria de campanhas e conversões offline                              | Contas + jurídico    | Acesso + autorização   |
| Decisão: Pixel nas páginas de tratamento (hoje Pixel não está ativo)               | Jurídico             | Autorização            |
| Leitor de tela real (NVDA/VoiceOver)                                               | Pessoa               | Validação              |
| Dependency graph no GitHub                                                         | Admin do repositório | Configuração           |
| Reivindicar perfis no dentmap                                                      | Clínica              | Autorização            |

## Rodada 6

- Merge desta branch e deploy (autorização).
- Conferir em produção após deploy: `x-vercel-cache: HIT` na 2ª visita à home.
- Chaves de API (OpenAI/Perplexity/Gemini) para o monitor AEO — custo por consulta.
- URLs oficiais de OIT Odontologia, Ridere, Sensitive Odonto, Odontomais e C&P Odontologia (unidades da região).
- Conferir migração 47 no Supabase com a consulta de SEGURANCA-LGPD.md (não verificável daqui).
- Fonte de dados para o dashboard (GA4 Data API, Ads, export agregado do CRC).
