# Radar Discovery — status

## Implementado

- Discovery com normalização de candidatos.
- Opportunity Score e tiers de recomendação.
- Componente `RadarDiscovery` conectado ao `AppV04`.
- Seleção de produto do Radar abre a etapa de campanha.
- Filtros por oportunidade, tendência e potencial de vídeo.
- Busca textual no Radar.
- Abstração de provider de imagens.
- Endpoint server-side para OpenAI Images.
- Abstração de provider de vídeo.
- Endpoint server-side para Gemini Omni 1.1 Flash.
- Configuração documentada em `.env.example`.

## Providers

O modo padrão permanece `mock` para permitir desenvolvimento sem chaves externas.

Para imagens, o endpoint usa `OPENAI_IMAGE_MODEL` e tem `gpt-image-2.5-sunburst` como padrão.

Para vídeo, o endpoint usa `GEMINI_VIDEO_MODEL` e tem `gemini-omni-1.1-flash` como padrão. O endpoint aceita `text_to_video`, `image_to_video`, `reference_to_video`, `edit` e `extend` via `task`.

## Próxima integração de produto

A etapa seguinte é ligar o botão de geração de vídeo ao storyboard aprovado, persistir os resultados e substituir os números simulados da tela de Resultados por eventos reais de campanha.

## Regra de segurança operacional

Nenhuma chave de provider deve ser enviada ao frontend ou commitada no repositório. O frontend usa apenas rotas server-side.
