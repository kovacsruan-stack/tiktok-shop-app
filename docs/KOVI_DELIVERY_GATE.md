# KOVI Delivery Gate — Achados em 1 Min

This project is the commerce/content studio surface.

## Required gates
- ESLint
- Vitest
- Vite production build
- Chromium desktop smoke
- Chromium mobile smoke for responsive changes
- Server security regression tests

Provider credentials remain server-side. Generation and external URL ingestion stay behind the existing security and idempotency boundaries.

Do not promote UI or media-flow changes based only on source inspection. Run the real runtime and Chromium smoke suite.
