# projeto-ruan-app

## Configuracao

- `OPENAI_API_KEY` deve existir somente no ambiente do servidor.
- `GEMINI_API_KEY` deve existir somente no ambiente do servidor.
- `OPENAI_IMAGE_MODEL` pode sobrescrever o modelo padrao de imagem.
- `GEMINI_VIDEO_MODEL` pode sobrescrever o modelo padrao de video.

## Escolher Mock Ou Real

- `IMAGE_PROVIDER=mock` usa fallback mock.
- `IMAGE_PROVIDER=openai` usa `/api/images/generate`.
- `VIDEO_PROVIDER=mock` usa fallback mock.
- `VIDEO_PROVIDER=gemini` usa `/api/video/generate`.

## Endpoints

- `POST /api/images/generate`
- `POST /api/video/generate`

## Como Testar

- Inicie o proxy local com `node server/imageServer.js`.
- Rode a interface com `pnpm dev` ou `npm run dev`.
- Use `IMAGE_PROVIDER=mock` e `VIDEO_PROVIDER=mock` para validar sem custo.
- Use `IMAGE_PROVIDER=openai` e `VIDEO_PROVIDER=gemini` com as chaves server-side para validar geracao real.

O modelo default atual da Image API e `gpt-image-2.5-sunburst`, definido no adapter central e sobrescritivel por `OPENAI_IMAGE_MODEL`. A chave OpenAI nunca e lida pelo frontend: apenas o servidor de midia acessa `OPENAI_API_KEY`.

O endpoint retorna `{ ok: true, images }` em sucesso ou `{ ok: false, error: { code, message, provider, retryable } }` em falhas. O modo mock continua funcionando sem chave e aceita varias variacoes na mesma requisicao.
