# Status técnico

## Estado

O produto possui frontend React/Vite, API Node, autenticação por token, rate limiting, proteção SSRF, idempotência de mídia, credenciais de providers criptografadas e Centro de Engenharia.

## Observabilidade

Existe telemetria local no navegador e telemetria server-side opcional via `ENGINEERING_DATA_DIR`. O endpoint autenticado `/api/engineering/metrics` expõe apenas métricas operacionais sanitizadas.

## Persistência crítica

Credenciais usam o armazenamento server-side criptografado. Em Render Free, filesystem não é garantia de persistência entre reinícios/deploys. A solução de produção é conectar Redis/Valkey persistente por `REDIS_URL`.

## Custos

O painel suporta estimativa de custo por tokens quando tarifas são configuradas. Sem tarifas, nenhum valor deve ser interpretado como custo real.

## Fallback

O núcleo de fallback existe no frontend e no servidor. Cada fluxo de IA deve optar por utilizá-lo apenas quando a operação for idempotente e o erro for realmente recuperável, evitando duplicar operações caras ou com efeitos colaterais.
