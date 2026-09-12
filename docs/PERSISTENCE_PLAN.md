# Persistência segura das credenciais de providers

As chaves configuradas em Configurações não dependem do estado React nem do `localStorage`. O frontend envia a chave ao endpoint server-side e recebe apenas estado não secreto.

`server/providerSecrets.js` mantém AES-256-GCM. Quando `REDIS_URL` está configurada, cada provider é persistido como envelope criptografado em Render Key Value/Valkey. Sem `REDIS_URL`, o arquivo criptografado continua como fallback para desenvolvimento ou filesystem explicitamente persistente.

O fluxo é: salvar no servidor → `GET /api/providers` retorna apenas estado não secreto → `useWorkspaceState` reidrata o provider após refresh → chamadas de IA resolvem a chave exclusivamente no servidor → DELETE remove a credencial.

Em produção Render, o serviço atual usa filesystem efêmero. Persistência entre reinícios/deploys exige um Render Key Value persistente conectado como `REDIS_URL`. Essa infraestrutura tem custo e deve ser conectada no Render antes de considerar a persistência de produção concluída.
