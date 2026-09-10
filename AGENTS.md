# Repository Guidelines

## Product and Scope

Achados em 1 Min is a responsive React/Vite interface for discovering product opportunities and planning short-form campaigns. The V0.1 experience is mock-data only: do not add TikTok, OpenAI, Google, payment, publishing, or analytics integrations without an explicit product decision. The UX principle is **“IA trabalha. Usuário aprova.”** Keep technical choices behind simple recommendations and approvals.

## Structure

- `src/App.jsx` coordinates navigation and page-level state.
- `src/components/` contains reusable presentational and flow components.
- `src/data/mockData.js` is the single source for V0.1 products, scores, and recommendations.
- `src/styles.css` contains the shared navy/neon design system and responsive rules.
- `public/manifest.webmanifest` provides PWA metadata.

Keep UI, application state, data services, and future providers separate. Future integrations should be accessed through adapters (for example, `VideoProvider`), never directly from display components.

## Commands

Use pnpm:

```bash
pnpm install
pnpm dev
pnpm lint
pnpm build
pnpm preview
```

Run lint and build before submitting a change. There is no test runner yet; add focused component tests alongside new stateful or user-critical behavior.

## Coding Conventions

Use modern JavaScript/JSX, React function components, hooks, two-space indentation, single quotes, no semicolons, and trailing commas in multiline code. Use PascalCase for components (`CampaignBuilder.jsx`), camelCase for variables, and clear kebab-case mock IDs (`mini-aspirador`). Prefer small, reusable components and accessible button labels.

## UI and Pull Requests

Desktop uses the sidebar; mobile must use the bottom navigation and a touch-first flow, not a compressed desktop layout. Keep screens focused and visual. For visual changes, include screenshots in the pull request and state the mobile breakpoint checked. Use concise imperative commits, for example `Add explainable radar filters`.

## Configuration

Never commit credentials. Future configuration belongs in environment variables documented in `.env.example`. Clearly label simulated market values as mock data until a verified data source is connected.
