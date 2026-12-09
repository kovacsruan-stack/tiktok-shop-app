# Achados em 1 Min

A web application for organizing products and running an AI-assisted commercial content workflow, with human approval at relevant stages.

## Product workflow

Product intake → catalog → strategy → creative assets → storyboard → video → content → results.

Products can be added manually or by URL. The saved catalog is persisted in the browser.

## Technology and architecture

- React and Vite frontend.
- Node.js application and API server.
- Server-side endpoints for product import and image/video generation.
- AI provider adapters, including mock modes for development.
- Playwright/Chromium for UI quality assurance.

A single Render Web Service can serve the API under `/api/*` and the compiled frontend assets.

## Run locally

```bash
pnpm install
pnpm dev
```

Additional available commands:

```bash
pnpm start
pnpm test
pnpm lint
pnpm build
pnpm qa:chromium
pnpm qa:browser
```

Use mock modes to test without calling external APIs. Real credentials must be configured only in the server environment, never in the frontend or repository.

## Security and limitations

- Never commit provider keys, tokens, or credentials.
- Configure secrets through server-side environment variables.
- Review provider costs and quotas before enabling real generation.
- AI-generated content should receive human review before publication.

## Status

Work in progress. Check the default branch and test suite to confirm which workflows are currently available. A configured deployment does not, by itself, mean the application is production-ready or fully validated.

## AI-assisted development (Vibecoding)

This project is built using Vibecoding, an AI-assisted software development approach. AI tools support solution exploration, implementation, refactoring, documentation, and testing. Requirements, architecture decisions, code review, technical validation, and accountability for the result remain under human direction. AI assistance does not replace tests, security review, or functional validation.

## Languages

- [Português (Brasil)](README.pt-BR.md)
- [English](README.en.md)

## Documentation

Browse the [Portuguese documentation index](docs/README.md) or the [English index](docs/README.en.md) for architecture, creative workflow, Radar, AI, providers, costs, security, and QA.
