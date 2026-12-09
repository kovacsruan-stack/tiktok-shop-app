# Documentação — Achados em 1 Min

Índice central da documentação do Achados em 1 Min, workspace de inteligência criativa e produção de conteúdo comercial assistida por IA, com aprovação humana nos pontos de decisão.

## Comece por aqui

| Objetivo | Documento |
|---|---|
| Retomar o trabalho com contexto | [Handoff V0.9](HANDOFF.md) · [Estado do projeto](PROJECT_STATE.md) |
| Entender arquitetura e limites | [Arquitetura](ARCHITECTURE.md) · [Arquitetura final](FINAL_ARCHITECTURE.md) |
| Entender o fluxo do produto | [Fluxo do produto](PRODUCT_FLOW.md) · [Pipeline criativo](CREATIVE_PIPELINE.md) |
| Revisar provedores de IA | [Provedores](AI_PROVIDERS.md) · [Roteador de IA](AI_ROUTER.md) |
| Revisar segurança | [Segurança](SECURITY.md) · [Guia do repositório](../AGENTS.md) |
| Validar alterações | [Testes](TESTING.md) · [Checklist de release](RELEASE_CHECKLIST.md) |
| Consultar decisões e mudanças | [Decisões](DECISIONS.md) · [Changelog](CHANGELOG.md) |

## Índice por assunto

### 1. Produto, handoff e evolução
- [Handoff V0.9](HANDOFF.md)
- [Estado do projeto](PROJECT_STATE.md)
- [Status do projeto](PROJECT_STATUS.md)
- [Roadmap](ROADMAP.md)
- [Versão 0.9](V0.9.md)
- [Changelog](CHANGELOG.md)
- [Changelog do projeto](CHANGELOG_PROJECT.md)
- [Handoff Lovable](../LOVABLE_HANDOFF.md)

### 2. Arquitetura e fluxo criativo
- [Arquitetura](ARCHITECTURE.md)
- [Arquitetura final](FINAL_ARCHITECTURE.md)
- [Fluxo do produto](PRODUCT_FLOW.md)
- [Pipeline criativo](CREATIVE_PIPELINE.md)
- [Campanhas](CAMPAIGN.md)
- [Modelo de dados](DATA_MODEL.md)
- [Plano de persistência](PERSISTENCE_PLAN.md)
- [Engenharia](ENGINEERING.md)

### 3. Descoberta e Radar
- [Radar Discovery](RADAR_DISCOVERY.md)
- [Status Radar Discovery](RADAR_DISCOVERY_STATUS.md)
- [Revisão Radar Discovery](RADAR_DISCOVERY_REVIEW.md)
- [PR Radar Discovery](RADAR_DISCOVERY_PR.md)
- [Changelog Radar Discovery](RADAR_DISCOVERY_CHANGELOG.md)

### 4. IA, roteamento e provedores
- [Provedores de IA](AI_PROVIDERS.md)
- [Multi-provider IA](AI_MULTI_PROVIDER.md)
- [Roteador de IA](AI_ROUTER.md)
- [Integração do roteador](AI_ROUTER_INTEGRATION.md)
- [Prontidão do roteador](AI_ROUTER_READY.md)
- [Rollout de IA](AI_ROLLOUT.md)
- [Status Gemini](GEMINI_STATUS.md)
- [Gemini Omni](GEMINI_OMNI.md)
- [Learning Engine](LEARNING_ENGINE.md)

### 5. Custos, créditos e billing
- [Créditos e billing](CREDITS_AND_BILLING.md)

### 6. Segurança e qualidade
- [Segurança](SECURITY.md)
- [Testes](TESTING.md)
- [Checklist de release](RELEASE_CHECKLIST.md)

## Estrutura técnica

- `src/AppV04.jsx` — fluxo principal ativo, conforme documentação do projeto.
- `src/components/` — componentes de interface.
- `src/data/` — domínio de produto, campanhas, prompts, score, pipeline criativo e aprendizado.
- `src/services/` — serviços de aplicação, autenticação, auditoria, providers, custos e qualidade.
- `src/hooks/` — estado e memória do workspace.
- `server/` — orquestração de IA, providers, segurança, importação, mídia, idempotência e custos.
- `api/` — handlers serverless para imagens, vídeo e importação.
- `e2e/` e `tests/` — testes de navegador e testes automatizados.
- `scripts/` — execução local e scripts auxiliares.
- `render.yaml` — configuração declarativa do serviço Render.

## Validação

Use pnpm e confira os scripts atuais em `package.json`:

```bash
pnpm install
pnpm test
pnpm lint
pnpm build
pnpm qa:chromium
pnpm qa:browser
```

Mudanças de UI exigem smoke test real com Chromium, além de testes, lint e build. Testes automatizados não devem depender de API keys nem consumir serviços externos.

## Limites e segurança operacional

- Credenciais de providers devem existir somente no backend; nunca usar variáveis `VITE_*` para segredos.
- A documentação registra que o provider de vídeo Gemini Interactions está implementado, mas o último teste externo documentado falhou por quota HTTP 429. Não afirmar geração real validada end-to-end.
- Veo não está implementado apenas por alterar o nome do modelo; exige adapter e contrato próprios.
- O arquivo criptografado de credenciais no filesystem do Render Free não é persistência permanente. Use variáveis server-side ou armazenamento persistente antes de depender dele em produção.
- Carteira/créditos internos não equivalem ao saldo real das contas OpenAI ou Google.
- Conteúdo gerado por IA requer revisão humana antes de publicação.
- Não exponha valores de `.env`, tokens ou segredos em logs, commits ou respostas de diagnóstico.

## Convenções de manutenção

1. Atualize este índice e `CHANGELOG.md` após mudanças relevantes.
2. Preserve a distinção entre código ativo e legado (`src/App.jsx` não é o fluxo ativo documentado).
3. Mantenha providers atrás de adapters e não chame serviços externos diretamente de componentes visuais.
4. Não implemente fallback que transforme falha real em resultado mock silenciosamente.
5. Diferencie provider preparado, testado com mock, validado externamente e homologado em produção.
6. Mantenha Vibecoding transparente; decisões, revisão, testes e responsabilidade permanecem humanas.
- [Mapa da estrutura do repositório](REPOSITORY_MAP.md) — diretórios, responsabilidades e cuidados de manutenção.

## Estrutura do repositório

- [Mapa da estrutura](REPOSITORY_MAP.md) — visão geral dos diretórios e pontos de entrada.
- [Guia de diretórios](REPOSITORY_DIRECTORY_GUIDE.md) — finalidade das pastas e fronteiras entre frontend, API e servidor.
- [Catálogo de arquivos da raiz](ROOT_FILE_CATALOG.md) — função dos arquivos de configuração e entrada.
