# Radar Discovery

O fluxo do produto segue Radar -> analise -> Creative Director -> conceitos -> OpenAI Images -> storyboard -> Gemini Omni -> copy -> campanha -> metricas.

## Providers

- Imagens reais: OpenAI Images, usando `OPENAI_IMAGE_MODEL`.
- Video real: Gemini Interactions API, modelo `gemini-omni-1.1-flash`.
- Modo sem custo: `IMAGE_PROVIDER=mock` e `VIDEO_PROVIDER=mock`.

As chaves ficam somente no servidor. O frontend usa `/api/images/generate` e `/api/video/generate`; o status do video e consultado pelo mesmo endpoint com `interactionId`.

## Human-in-the-loop

Estrategia, conceito, imagem, storyboard e video exigem aprovacao explicita. Edicoes de video usam `previous_interaction_id` e criam uma nova versao.

Creative DNA, Opportunity Score, Creative Director, Storyboard, Campaign Builder e Learning Engine ficam separados em `src/data` e `src/services` para permitir providers reais no futuro.

Valores de radar, resultados e modo mock continuam sendo dados de demonstracao quando nao existe fonte real conectada.
