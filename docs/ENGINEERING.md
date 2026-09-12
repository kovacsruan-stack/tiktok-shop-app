# Engenharia e Operação

## Arquitetura

```text
React/Vite
  ├── Fluxos de produto e criação
  ├── Centro de Engenharia
  └── Autenticação de acesso
          ↓
Node HTTP Server
  ├── Security / rate limiting / SSRF
  ├── Provider Secrets
  ├── AI Brain
  ├── Media handlers
  └── Idempotência
          ↓
OpenAI / Google Gemini / Redis opcional
```

## Observabilidade

O Centro de Engenharia apresenta requests, taxa de sucesso, erros, latência, diagnóstico, Quality Gate, histórico local, produções versionadas, custos estimados e auditoria.

A telemetria não deve registrar body de request, API Key, token, senha ou credencial.

## Quality Gate

O Quality Gate é uma camada reutilizável de validação. Uma saída pode ser aprovada, encaminhada para revisão ou rejeitada conforme as regras configuradas.

## Providers e fallback

`src/services/providerRouter.js` fornece o núcleo de seleção e fallback entre providers configurados. A integração de cada fluxo de IA deve chamar o roteador quando a operação puder ser repetida com segurança.

## Custos

`src/services/aiCostCatalog.js` calcula estimativas a partir de tokens e tarifas configuradas em variáveis `VITE_*`. Sem tarifa configurada, o sistema mostra custo zero como estimativa, não como custo real.

## Persistência

Credenciais de providers são tratadas server-side e criptografadas. Para persistência de produção entre reinícios/deploys, configure um datastore externo compatível com `REDIS_URL`. O fallback em arquivo criptografado é apropriado para desenvolvimento ou filesystem explicitamente persistente.

Histórico de engenharia, auditoria e snapshots de produção do frontend são locais ao navegador nesta versão. Eles não devem ser tratados como armazenamento de produção multiusuário.

## Diagnóstico

O diagnóstico verifica API/health, providers, autenticação, telemetria e storage. Falhas devem ser tratadas como sinais de manutenção, não como substituição dos testes automatizados.

## CI/CD

Fluxo recomendado:

1. Alteração em branch de feature.
2. Testes unitários e lint.
3. Build Vite.
4. Pull Request.
5. Merge na `main`.
6. Deploy automático no Render.
7. Health check e validação funcional.

## Checklist antes de produção

- [ ] `APP_ACCESS_TOKEN` configurado.
- [ ] `PROVIDER_SECRET_KEY` com pelo menos 32 caracteres.
- [ ] `REDIS_URL` configurada para persistência externa.
- [ ] Providers testados pelo painel de Configurações.
- [ ] Lint, testes e build verdes.
- [ ] Health check respondendo.
- [ ] Nenhum segredo em código, logs ou frontend.
- [ ] Tarifas de IA revisadas antes de usar o dashboard de custos como dado financeiro.
