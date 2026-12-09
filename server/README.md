# Backend services

## Português (Brasil)
Serviços Node do backend que coordenam provedores de IA, importação e descoberta de produtos, processamento de mídia, roteamento, custos, persistência e controles de segurança. Os módulos `externalUrlSecurity`, `externalImageFetch`, `externalTextFetch`, `security`, `providerSecrets` e `idempotency` indicam fronteiras importantes de proteção.

**Regras obrigatórias:** validar URLs contra SSRF e destinos privados; limitar tamanho, tipo e tempo de downloads; manter segredos exclusivamente no servidor; aplicar rate limiting e idempotência em operações repetíveis; registrar erros sem tokens ou payloads sensíveis.

## English
Node backend services coordinate AI providers, product import/discovery, media processing, routing, cost controls, persistence, and security. Modules such as `externalUrlSecurity`, `externalImageFetch`, `externalTextFetch`, `security`, `providerSecrets`, and `idempotency` mark important trust boundaries.

**Required controls:** defend URL fetching against SSRF and private destinations; cap download size, type, and duration; keep secrets server-side; apply rate limits and idempotency to repeatable operations; log failures without tokens or sensitive payloads.
