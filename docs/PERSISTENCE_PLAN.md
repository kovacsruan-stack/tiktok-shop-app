# Persistência segura das credenciais de providers

## Objetivo

As chaves configuradas em Configurações não podem depender do estado React nem do `localStorage`. O frontend envia a chave uma única vez ao endpoint server-side e recebe apenas estado não secreto (configurado, origem e preview mascarado).

## Persistência em produção

O arquivo criptografado usado hoje em `server/providerSecrets.js` fica no filesystem do serviço. Em Render, o filesystem padrão é efêmero, portanto esse arquivo não é uma fonte de persistência confiável entre deploys.

A arquitetura alvo é usar um datastore server-side persistente. O primeiro adapter será Render Key Value/Valkey por meio de `REDIS_URL`, mantendo o arquivo criptografado apenas como fallback para desenvolvimento ou ambientes que explicitamente utilizem filesystem persistente.

## Segurança

- Nunca gravar API keys no navegador.
- Nunca devolver a chave real em `GET /api/providers`.
- Manter criptografia AES-256-GCM para o valor armazenado no datastore.
- `PROVIDER_SECRET_KEY` continua obrigatório para criptografar/descriptografar.
- O Redis/Valkey armazena apenas o envelope criptografado.
- O frontend continua recebendo somente `configured`, `updatedAt`, `source` e um preview mascarado localmente.

## Validação

O fluxo de regressão deve provar:

1. salvar uma credencial no servidor;
2. obter a lista de providers sem expor o segredo;
3. recarregar a aplicação;
4. reidratar o provider como conectado;
5. testar a credencial no servidor;
6. desconectar e confirmar que o estado volta a não configurado.

A configuração do datastore persistente no Render deve ser concluída antes de considerar a persistência de produção encerrada.
