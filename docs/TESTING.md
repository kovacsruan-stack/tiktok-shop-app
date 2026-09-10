# Testing

Validacoes executadas nesta etapa:

- `npm run lint`
- `npm run build`
- smoke test mock do handler de video
- smoke test sintetico de resposta sincronizada `output_video.data`
- `git diff --check`
- busca por referencias antigas de provider

O teste real da OpenAI Images passou anteriormente. O ultimo teste real Gemini retornou HTTP 429 por quota/rate limit; V1 e V2 nao foram validados end-to-end. Os testes automatizados desta fase nao usam APIs externas nem chaves.
