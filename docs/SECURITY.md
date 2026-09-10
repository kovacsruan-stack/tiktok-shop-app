# Security V0.9

- `.env` e `.env.*` são ignorados pelo Git.
- Nenhuma API key deve existir em `src/`, documentação, testes ou frontend.
- OpenAI/Gemini são chamados somente em `server/mediaHandlers.js`.
- `VITE_OPENAI_API_KEY` e `VITE_GEMINI_API_KEY` não são permitidos.
- Prompts, MIME, tasks, resolução, proporção e IDs são validados no backend.
- URLs de imagem externas são restritas a HTTPS e hosts permitidos.
- 429 retorna erro amigável/retryable sem credenciais.

Incidente: uma busca de terminal em auditoria anterior expôs valores de chaves presentes no ambiente. Esses secrets devem ser considerados comprometidos e rotacionados. Os valores não são registrados neste documento.
