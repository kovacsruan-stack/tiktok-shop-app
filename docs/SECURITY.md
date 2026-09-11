# Security V0.9

- `.env` e `.env.*` são ignorados pelo Git.
- Nenhuma API key deve existir em `src/`, documentação, testes ou frontend.
- OpenAI/Gemini são chamados somente no backend.
- `VITE_OPENAI_API_KEY` e `VITE_GEMINI_API_KEY` não são permitidos.
- Prompts, MIME, tasks, resolução, proporção e IDs são validados no backend.
- Todas as rotas `/api/*` exigem `Authorization: Bearer <APP_ACCESS_TOKEN>`.
- O painel valida o token em `/api/auth/check` antes de carregar o aplicativo.
- Rotas de IA e integrações possuem rate limit por IP.
- Payloads JSON possuem limite de 20 MB.
- Importação de produtos rejeita HTTP, localhost, domínios `.local` e IPs privados/loopback.
- URLs de imagem externas continuam restritas a HTTPS e hosts permitidos.
- 429 retorna erro amigável/retryable sem credenciais.
- API Keys de providers continuam fora do frontend e são armazenadas criptografadas quando salvas pela interface.
- `OPENAI_API_KEY` e `GEMINI_API_KEY` também podem ser fornecidas pelas variáveis de ambiente para sobreviver a reinícios/deploys em ambientes com armazenamento efêmero.

## Persistência

No plano Free do Render, o armazenamento local não deve ser tratado como persistência permanente. Para produção, prefira configurar `OPENAI_API_KEY` e `GEMINI_API_KEY` diretamente nas variáveis de ambiente do serviço ou migrar as credenciais para armazenamento persistente apropriado.

## Próximas melhorias

- Migrar o rate limit para armazenamento compartilhado caso o serviço tenha múltiplas instâncias.
- Adicionar auditoria de ações administrativas.
- Considerar autenticação por usuário quando o produto deixar de ser um painel privado de operador único.

## Incidente anterior

Uma busca de terminal em auditoria anterior expôs valores de chaves presentes no ambiente. Esses secrets devem ser considerados comprometidos e rotacionados. Os valores não são registrados neste documento.
