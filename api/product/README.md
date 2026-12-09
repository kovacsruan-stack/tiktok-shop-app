# Importação de produtos / Product import

## Português (Brasil)
Handler HTTP responsável pelo fluxo de importação de dados de produto, incluindo solicitações originadas por URL ou entrada manual, conforme o contrato do endpoint.

Valide e normalize URLs, bloqueie destinos internos/privados para evitar SSRF, imponha timeouts e limites de tamanho e sanitize o conteúdo externo antes de exibi-lo ou usá-lo em prompts.

## English
HTTP handler responsible for product-data import, including requests originating from URLs or manual input, according to the endpoint contract.

Validate and normalize URLs, block internal/private destinations to prevent SSRF, enforce timeouts and size limits, and sanitize external content before displaying it or using it in prompts.
