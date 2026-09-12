# Persistência segura das credenciais de providers

## Objetivo

As chaves configuradas em Configurações não dependem do estado React nem do `localStorage`. O frontend envia a chave ao endpoint server-side e recebe apenas estado não secreto.

## Arquitetura

`server/providerSecrets.js` mantém AES-256-GCM. Quando `REDIS_URL` está configurada, cada provider é persistido como um envelope criptografado em Render Key Value/Valkey. Sem `REDIS_URL`, o arquivo criptografado continua como fallback para desenvolvimento ou filesystem explicitamente persistente.

O Redis/Valkey nunca recebe a chave em texto puro. O valor armazenado é o envelope autenticado pelo AES-GCM.

## Segurança

- Nunca gravar API keys no navegador.
- Nunca devolver a chave real em `GET /api/providers`.
- `PROVIDER_SECRET_KEY` continua obrigatório.
- O frontend recebe apenas `configured`, `updatedAt` e `source`.
- O preview da chave é gerado no cliente no momento da configuração e não é persistido no browser.

## Fluxo de reidratação

1. Configurações envia a chave para `POST /api/providers`.
2. O servidor criptografa e persiste a credencial.
3. `GET /api/providers` retorna somente estado não secreto.
4. `useWorkspaceState` reidrata o provider como conectado após refresh.
5. Chamadas de IA continuam resolvendo a chave exclusivamente no servidor.
6. `DELETE /api/providers/:id` remove a credencial do datastore.

## Produção Render

O serviço atual usa filesystem efêmero. A persistência entre reinícios/deploys depende de conectar um Render Key Value persistente e expor sua connection URL ao web service como `REDIS_URL`. Essa etapa requer um datastore persistente pago; não deve ser criada automaticamente sem confirmação do custo.
