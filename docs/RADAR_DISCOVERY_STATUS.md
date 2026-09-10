# Radar Discovery — status

Implementado nesta branch:

- Opportunity Score centralizado.
- Classificação de oportunidade.
- Normalização de candidatos.
- Discovery engine.
- Registry inicial de fontes.
- Product provider com fallback explícito.
- Componente RadarDiscovery.
- Análise complementar de produto.
- Endpoint de imagens com modelo OpenAI configurável.

Ainda depende de integração na tela principal:

- Substituir o Radar antigo pelo componente `RadarDiscovery` dentro do `AppV04`.
- Conectar fontes externas reais quando tecnicamente disponíveis.
- Integrar o provider de vídeo Gemini.
- Conectar métricas e learning ao fluxo de resultados.
