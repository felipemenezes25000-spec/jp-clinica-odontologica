# Plano de manutenção

- **Toda mudança de dado da clínica**: editar só `src/lib/jp.ts` → `node social/instagram/source/scripts/extrair-dados.mjs` → `renderizar.mjs` (peças afetadas) → `gerar-docs.mjs`. Site, JSON-LD, llms.txt e social se atualizam juntos; os testes acusam divergência.
- **17/08 de cada ano**: `HISTORIA.anos` e `anoCopyright`; regerar peças com "anos".
- **Avaliações**: atualizar `AVALIACOES` a partir da ficha; regerar vídeos com `{{avaliacoes.*}}` (R11, R16, AD04–AD06).
- **Mensal**: bateria de AEO-GEO-MONITORAMENTO.md; Search Console (cobertura e CWV); logs de CSP na Vercel.
- **Trimestral**: `npm audit`; revisão das políticas RLS; conferência do GBP contra jp.ts.
- **Cada artigo clínico**: fluxo de aprovação de AEO-GEO-ESTRATEGIA.md.
