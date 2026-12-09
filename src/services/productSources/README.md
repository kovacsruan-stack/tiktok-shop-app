# Adaptadores de origem de produtos

## Português (Brasil)

Conjunto de adaptadores que normaliza diferentes origens de produtos para o pipeline de importação/criação.

- `manualProductSource.js`: fonte de dados informada manualmente.
- `tiktokShopSource.js`: adaptador para dados associados ao TikTok Shop.
- `tiktokShopUrl.js`: validação e interpretação de URLs do TikTok Shop.
- `productSourceRegistry.js`: registro/seleção dos adaptadores disponíveis.

Mantenha o contrato de saída consistente entre fontes, trate conteúdo externo como não confiável, valide URLs para evitar SSRF, não contorne autenticação de provedores e registre a procedência do conteúdo importado. Testes de cada fonte devem cobrir URLs inválidas, indisponibilidade e respostas inesperadas.

## English

Adapters that normalize different product sources for the import/creation pipeline.

- `manualProductSource.js`: manually supplied product data.
- `tiktokShopSource.js`: adapter for TikTok Shop-related data.
- `tiktokShopUrl.js`: validation and parsing of TikTok Shop URLs.
- `productSourceRegistry.js`: registry/selection of available adapters.

Keep output contracts consistent across sources, treat external content as untrusted, validate URLs to prevent SSRF, do not bypass provider authentication, and preserve imported-content provenance. Tests should cover invalid URLs, provider outages, and unexpected responses.
