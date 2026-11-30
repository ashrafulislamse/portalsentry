# Changelog

All notable changes to PortalSentry are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Changed
- Renamed the product from **Coasty Rescue** to **PortalSentry** across README, docs, metadata, assets, and UI.
- **Live mode rewritten against the real Coasty REST API** (`https://coasty.ai/v1`):
  - Provision a managed Linux desktop (`POST /v1/machines`), then start a durable agent run (`POST /v1/runs`) with `on_awaiting_human: "pause"` — the human-approval gate is now enforced by the API, not the UI.
  - Human approval resumes the paused run via `POST /v1/runs/{id}/resume`; cancel tears the run and machine down (`DELETE /v1/machines/{id}`), with a 60-minute machine TTL as backstop.
  - Mission Control polls a stateless `GET /api/run/[id]/status` (run status + new log steps + new screenshot frames via client-side cursors) instead of holding a 5-minute SSE stream open — required for Vercel serverless.
  - The reference number is parsed from the run result `summary` (the trajectory tail) instead of non-existent `result.reference_number` fields — and no longer from the submitted task text, which contains an example ref and could report a wrong number.
  - Fixed the live client base URL (`api.coasty.ai` → `coasty.ai`) and removed the invalid `/v1/tasks` `{prompt, urls}` request shape.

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
