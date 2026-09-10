# Testing

Validacoes executadas nesta etapa:

- `npm run lint`
- `npm run build`
- smoke test mock do handler de video
- smoke test sintetico de resposta sincronizada `output_video.data`
- `git diff --check`
- busca por referencias antigas de provider

O projeto ainda nao possui runner de testes configurado. Nao houve teste real Gemini ou OpenAI: ambos dependem de chaves server-side ausentes neste ambiente.
