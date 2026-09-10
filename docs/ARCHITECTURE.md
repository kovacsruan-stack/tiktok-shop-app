# Arquitetura

O app separa descoberta, decisao criativa, providers e persistencia local.

- `src/data`: Opportunity Score, Creative Score, Creative DNA, Director, storyboard e Campaign.
- `src/services`: providers, Prompt Engine e Learning Engine.
- `src/components`: fluxo de aprovacao humana.
- `api/` e `server/`: acesso server-side aos providers.

O frontend nao recebe API keys. Providers reais sao opt-in por variaveis de ambiente; mock e o padrao local.
