# Changelog

All notable changes to Coasty Rescue are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [2.0.0] — 2026-08

Public repo release — same product, now with a public face.

### Added
- Project logo (`assets/logo.svg`) and wordmark (`assets/wordmark.svg`) in brand lavender + clinical-red heartbeat accent.
- Top-level `README.md` with hero, screenshots, the six-chaos-events primer, and quick-start.
- `LICENSE` (MIT).
- `CONTRIBUTING.md` for forks.
- `docs/architecture.md` mermaid diagram and deep dive.
- `docs/chaos-events.md` table of the six adversarial UI mutations.
- Auto-generated favicon (`web/src/app/icon.svg`) and Apple touch icon (`web/src/app/apple-icon.svg`).
- Auto-generated OpenGraph image (`web/src/app/opengraph-image.tsx`) for X/Twitter social previews.
- Diagnostic routes:
  - `GET /api/debug/env` — resolved public base URL + contributing env vars.
  - `GET /api/debug/probe-portal` — server-side HTTP probe that auto-detects the Vercel auth wall.
- Dedicated confirmation page (`/portal/confirmation`) so the live Coasty agent reads back the captured reference number from a real page rather than a JS `alert()`.
- Single `publicBaseUrl()` helper with a hard-coded production URL safety net (`web/src/lib/url.ts`).

### Changed
- Sidebar uses a tinted background + small dot indicator instead of the previous accent bar.
- Mission Control action stream no longer force-scrolls: only auto-scrolls if the user is already at the bottom; otherwise shows a "↓ Jump to latest" affordance.
- Mission Control has a TopBar "Full screen" toggle that hides the sidebar for distraction-free viewing (works on every shell-wrapped page).
- Live Coasty task prompt lists the two URLs as a labeled block (EHR + Portal) so the agent never ambiguates which to visit.
- Live Coasty extractRef regex now matches `AC-…` and `PA-…` patterns.

## [1.0.0] — 2026-07

Initial private build for the **Coasty Computer-Use Workflow Challenge**. The 7-screen Next.js app demonstrating end-to-end prior-authorization automation against a deliberately adversarial payer portal.
