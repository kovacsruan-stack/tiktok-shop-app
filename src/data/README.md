# Frontend domain data and workflows

## Português (Brasil)
Módulos de dados e regras para campanhas, conteúdo, prompts, análise de produtos, descoberta, pontuação, métricas, recomendações e histórico de produção. Trate esta pasta como lógica de domínio consumida pela interface, não como armazenamento confiável de servidor.

**Segurança e consistência:** valide dados externos; normalize formatos; evite duplicar regras com o backend; torne cálculos determinísticos; cubra funções puras com testes; não persista segredos ou dados pessoais desnecessários no browser.

## English
Domain-oriented frontend modules for campaigns, content, prompts, product analysis, discovery, scoring, metrics, recommendations, and production history. Treat this as client-side domain logic, not as a trusted server-side data store.

**Safety and consistency:** validate external data; normalize formats; avoid duplicating backend rules; keep calculations deterministic; test pure functions; do not persist secrets or unnecessary personal data in the browser.
