# Arquitetura final da evolução

A aplicação passa a ter uma camada explícita de engenharia ao redor do produto: observabilidade, diagnóstico, Quality Gate, histórico, custos, auditoria e roteamento de providers.

A separação principal é:

- UI: experiência do operador.
- Services: regras reutilizáveis de histórico, custos, auditoria, diagnóstico e fallback.
- Server: autenticação, rate limit, SSRF, secrets, mídia, IA e métricas.
- Persistence: secrets criptografados e telemetria server-side quando configurada.

O Centro de Engenharia funciona como console operacional e não substitui CI/CD, testes ou observabilidade externa.
