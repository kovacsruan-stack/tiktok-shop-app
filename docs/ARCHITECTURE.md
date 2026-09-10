# Arquitetura V0.9

O app separa descoberta, decisão criativa, providers e persistência local.

- `src/data`: Opportunity Score, Creative Score, Creative DNA, Director, storyboard e Campaign.
- `src/services`: providers, Prompt Engine e Learning Engine.
- `src/components`: fluxo de aprovacao humana.
- `api/` e `server/`: acesso server-side aos providers.

O frontend não recebe API keys. Providers reais são opt-in por variáveis de ambiente; mock é o padrão local. O provider de vídeo atual é Gemini Interactions; Veo exige adapter separado.
