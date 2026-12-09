# Documentation — Achados em 1 Min

Central documentation index for Achados em 1 Min, an AI-assisted creative intelligence and commercial content workspace with human approval at key decision points.

## Start here

| Goal | Document |
|---|---|
| Resume work with context | [V0.9 handoff](HANDOFF.md) · [Project state](PROJECT_STATE.md) |
| Understand architecture and boundaries | [Architecture](ARCHITECTURE.md) · [Final architecture](FINAL_ARCHITECTURE.md) |
| Understand product workflow | [Product flow](PRODUCT_FLOW.md) · [Creative pipeline](CREATIVE_PIPELINE.md) |
| Review AI providers | [Providers](AI_PROVIDERS.md) · [AI router](AI_ROUTER.md) |
| Review security | [Security](SECURITY.md) · [Repository guide](../AGENTS.md) |
| Validate changes | [Testing](TESTING.md) · [Release checklist](RELEASE_CHECKLIST.md) |
| Review decisions and changes | [Decisions](DECISIONS.md) · [Changelog](CHANGELOG.md) |

## Topic index

### 1. Product, handoff, and evolution
- [V0.9 handoff](HANDOFF.md)
- [Project state](PROJECT_STATE.md)
- [Project status](PROJECT_STATUS.md)
- [Roadmap](ROADMAP.md)
- [Version 0.9](V0.9.md)
- [Changelog](CHANGELOG.md)
- [Project changelog](CHANGELOG_PROJECT.md)
- [Lovable handoff](../LOVABLE_HANDOFF.md)

### 2. Architecture and creative workflow
- [Architecture](ARCHITECTURE.md)
- [Final architecture](FINAL_ARCHITECTURE.md)
- [Product flow](PRODUCT_FLOW.md)
- [Creative pipeline](CREATIVE_PIPELINE.md)
- [Campaigns](CAMPAIGN.md)
- [Data model](DATA_MODEL.md)
- [Persistence plan](PERSISTENCE_PLAN.md)
- [Engineering](ENGINEERING.md)

### 3. Discovery and Radar
- [Radar Discovery](RADAR_DISCOVERY.md)
- [Radar Discovery status](RADAR_DISCOVERY_STATUS.md)
- [Radar Discovery review](RADAR_DISCOVERY_REVIEW.md)
- [Radar Discovery PR](RADAR_DISCOVERY_PR.md)
- [Radar Discovery changelog](RADAR_DISCOVERY_CHANGELOG.md)

### 4. AI, routing, and providers
- [AI providers](AI_PROVIDERS.md)
- [Multi-provider AI](AI_MULTI_PROVIDER.md)
- [AI router](AI_ROUTER.md)
- [Router integration](AI_ROUTER_INTEGRATION.md)
- [Router readiness](AI_ROUTER_READY.md)
- [AI rollout](AI_ROLLOUT.md)
- [Gemini status](GEMINI_STATUS.md)
- [Gemini Omni](GEMINI_OMNI.md)
- [Learning Engine](LEARNING_ENGINE.md)

### 5. Costs, credits, and billing
- [Credits and billing](CREDITS_AND_BILLING.md)

### 6. Security and quality
- [Security](SECURITY.md)
- [Testing](TESTING.md)
- [Release checklist](RELEASE_CHECKLIST.md)

## Repository structure

- `src/AppV04.jsx` — active main flow, according to project documentation.
- `src/components/` — UI components.
- `src/data/` — product, campaign, prompt, scoring, creative pipeline, and learning domain.
- `src/services/` — application services, authentication, audit, providers, costs, and quality.
- `src/hooks/` — workspace state and memory.
- `server/` — AI orchestration, providers, security, imports, media, idempotency, and costs.
- `api/` — serverless handlers for images, video, and product import.
- `e2e/` and `tests/` — browser and automated tests.
- `scripts/` — local execution and helper scripts.
- `render.yaml` — Render service configuration.

## Validation

Use pnpm and check the current scripts in `package.json`:

```bash
pnpm install
pnpm test
pnpm lint
pnpm build
pnpm qa:chromium
pnpm qa:browser
```

UI changes require a real Chromium smoke test in addition to tests, lint, and build. Automated tests must not depend on API keys or consume external services.

## Operational boundaries and security

- Provider credentials must remain server-side; never use `VITE_*` variables for secrets.
- The documentation states that the Gemini Interactions video provider is implemented, but the latest documented external test failed with HTTP 429 quota. Do not claim real end-to-end generation is validated.
- Veo is not implemented by changing only a model name; it requires its own adapter and contract.
- The encrypted credential file on Render Free's filesystem is not durable persistence. Use server-side environment variables or persistent storage before relying on it in production.
- Internal wallet/credits are not the real balance of OpenAI or Google accounts.
- AI-generated content requires human review before publication.
- Never expose `.env` values, tokens, or secrets in logs, commits, or diagnostic responses.

## Maintenance conventions

1. Update this index and `CHANGELOG.md` after meaningful changes.
2. Preserve the distinction between active code and legacy code (`src/App.jsx` is not the documented active flow).
3. Keep providers behind adapters; do not call external services directly from visual components.
4. Do not silently turn real provider failures into mock results.
5. Distinguish provider prepared, mock-tested, externally validated, and production-homologated states.
6. Keep Vibecoding transparent; decisions, review, testing, and accountability remain human responsibilities.
- [Repository structure map](REPOSITORY_MAP.md) — directory responsibilities and maintenance guidance.

## Repository structure

- [Repository map](REPOSITORY_MAP.md) — directory overview and entry points.
- [Directory guide](REPOSITORY_DIRECTORY_GUIDE.md) — folder purposes and boundaries between frontend, API handlers, and server.
- [Root file catalog](ROOT_FILE_CATALOG.md) — purpose of root configuration and entry-point files.
