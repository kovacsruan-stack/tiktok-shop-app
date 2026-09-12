# Segurança

## Controles ativos

- `.env` e `.env.*` são ignorados pelo Git.
- Nenhuma API key deve existir em `src/`, documentação, testes ou frontend.
- OpenAI/Gemini são chamados somente no backend.
- `VITE_OPENAI_API_KEY` e `VITE_GEMINI_API_KEY` não são permitidos.
- Todas as rotas `/api/*` exigem `Authorization: Bearer <APP_ACCESS_TOKEN>`.
- O painel valida o token em `/api/auth/check` antes de carregar o aplicativo.
- Rate limiting por IP e endpoint.
- Payloads JSON possuem limite de 20 MB.
- Importação de produtos rejeita HTTP, localhost, domínios `.local` e IPs privados/loopback.
- URLs externas são validadas contra SSRF antes do fetch server-side.
- API Keys de providers ficam fora do frontend e são armazenadas criptografadas quando salvas pela interface.
- Telemetria e auditoria não devem registrar payloads, tokens, API Keys, senhas ou credenciais.
- Idempotência protege operações de mídia contra duplicação.

## Regras para novas integrações

1. Nunca enviar segredo para o frontend além do campo necessário para uma ação imediata.
2. Nunca registrar payloads em logs de aplicação.
3. Validar URLs externas antes de qualquer fetch server-side.
4. Aplicar autenticação e rate limit em endpoints privados.
5. Usar fallback somente em operações seguras para retry.
6. Adicionar teste automatizado para cada controle novo.
7. Revisar variáveis de ambiente antes de qualquer release.

## Persistência

No Render Free, filesystem local não deve ser tratado como persistência permanente. Para produção, configure Redis/Valkey persistente em `REDIS_URL` ou mantenha secrets críticos em variáveis de ambiente do serviço.
