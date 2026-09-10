# Repository Guidelines

## Product and Scope

Achados em 1 Min is a responsive React/Vite creative intelligence workspace for product discovery and short-form campaigns. The current target is V0.9: Radar, Creative Intelligence, Creative Director, scores, Quality Gate, Prompt Engine, Storyboard, provider adapters, Campaign Builder, Learning Engine and Content Library exist with a mix of deterministic, mock and prepared provider behavior. The UX principle is **“IA trabalha. Usuário aprova.”**

The active app is `src/AppV04.jsx`. Read `docs/HANDOFF.md`, `docs/PROJECT_STATE.md`, `docs/ARCHITECTURE.md`, `docs/PRODUCT_FLOW.md` and `docs/DECISIONS.md` before changing code. The video checkout currently uses Gemini Interactions; Veo is not implemented by changing only a model string.

## Structure

- `src/AppV04.jsx` coordinates the active navigation and page-level state.
- `src/App.jsx` is legacy and must not be reused without removing its silent product fallback.
- `src/components/` contains reusable presentational and flow components.
- `src/data/mockData.js` is the single source for V0.1 products, scores, and recommendations.
- `src/styles.css` contains the shared navy/neon design system and responsive rules.
- `public/manifest.webmanifest` provides PWA metadata.

Keep UI, application state, data services, and future providers separate. Future integrations should be accessed through adapters (for example, `VideoProvider`), never directly from display components.

## Commands

Use pnpm:

```bash
pnpm install
pnpm test
pnpm dev
pnpm lint
pnpm build
pnpm preview
```

Run tests, lint and build before submitting a change. Tests are deterministic and must not call external APIs or use API keys.

After changes, update documentation when behavior or decisions change, run the validation commands, update `docs/CHANGELOG.md`, and check `git diff --check`.

## Coding Conventions

Use modern JavaScript/JSX, React function components, hooks, two-space indentation, single quotes, no semicolons, and trailing commas in multiline code. Use PascalCase for components (`CampaignBuilder.jsx`), camelCase for variables, and clear kebab-case mock IDs (`mini-aspirador`). Prefer small, reusable components and accessible button labels.

## UI and Pull Requests

Desktop uses the sidebar; mobile must use the bottom navigation and a touch-first flow, not a compressed desktop layout. Keep screens focused and visual. For visual changes, include screenshots in the pull request and state the mobile breakpoint checked. Use concise imperative commits, for example `Add explainable radar filters`.

## Configuration

Never commit credentials or print them in terminal output. Configuration belongs in server-side environment variables documented in `.env.example`; never use `VITE_*` for secrets. Clearly label simulated market values as mock data until a verified data source is connected.
