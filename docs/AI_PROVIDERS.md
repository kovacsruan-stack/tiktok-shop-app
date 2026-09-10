# AI Providers

## OpenAI Images

- Provider: OpenAI Images.
- Model: `gpt-image-2.5-sunburst`.
- Chave: somente backend via `OPENAI_API_KEY`.
- Mock: disponível por `IMAGE_PROVIDER=mock`.

## Video

O código atual implementa Gemini Interactions com `gemini-omni-1.1-flash`, incluindo tarefas de vídeo, resposta síncrona/assíncrona e edição por interação anterior. O último teste real foi bloqueado por HTTP 429/quota.

Veo `veo-3.1-generate-preview` não está implementado neste checkout. Não trocar o model id sem adapter e contrato compatíveis.
