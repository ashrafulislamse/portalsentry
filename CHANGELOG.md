# Changelog

All notable changes to PortalSentry are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [2.3.0] — 2026-12-01

The permanent-infrastructure release: production URLs on the project's own domain, no more rotating tunnel addresses.

### Added
- **Permanent showcase domains** — `portalsentry.ashrafulislam.dev` (self-hosted app), `runner.ashrafulislam.dev` (browser-use runner, `GET /health` open), and `hackentry.ashrafulislam.dev` (HackEntry Pages site). 
- `showcase-proxy/` — a single Cloudflare Worker fronting all three hostnames. Worker custom domains auto-create the zone DNS; the worker tags each request with a secret `X-Showcase-Route` header and forwards to the VPS's Traefik (port 80), which routes on that header to the app or the runner. The runner never gets a public port; requests without the secret header die at Traefik with a 404.
- Origin addressing uses `157.245.154.46.nip.io` because Cloudflare Workers reject bare-IP port-80 fetches (error 1003), and the `Host` header must be stripped before the origin fetch (Workers route subrequests by it — first deploy looped back into the zone).
- Traefik dynamic config on the box (`/data/coolify/proxy/dynamic/showcase.toml`, file provider hot-reload) plus a scoped ufw rule allowing only the Docker bridge subnet to reach host port 3000.
- Vercel production env wired for vps mode (`VPS_RUNNER_URL=https://runner.ashrafulislam.dev` + `VPS_RUNNER_KEY`); the Pages project `RUNNER_URL` secret updated to match. Both verified live; an end-to-end run was executed through the proxy (`POST /runs` → `succeeded`).

### Changed
- The public demo at [portalsentry.vercel.app](https://portalsentry.vercel.app) switched from Coasty sandbox (test) mode to **vps mode** — it drives the self-hosted runner and keeps the sim as the fallback, so $0 per run with no third-party dependency.
- Retired the temporary `trycloudflare.com` quick tunnels (systemd `hackentry-tunnel` / `portalsentry-tunnel` on the VPS); the named tunnel connector `ashraful-showcase` stays healthy as a fallback path.
- hackentry runner code synced with the deployed container (priorauth mode, `reset_browser()` between runs, `AGENT_MAX_TOKENS` headroom) and committed to the repo.

## [2.2.0] — 2026-11-30

The self-hosted brain release: PortalSentry can now drive its own browser-use runner on a VPS — same app, same UI, same audit contract, $0 per run.

### Added
- **VPS runner mode (`vps`)** — when `VPS_RUNNER_URL` + `VPS_RUNNER_KEY` are set, the app drives a self-hosted browser-use runner (headful Chromium under Xvfb in Docker) instead of the Coasty cloud. `src/lib/vps-run.ts` starts the run (`POST /runs` with `mode: "priorauth"`), supervises it (runner timeline → log steps, screenshot frames as data URLs), resumes on approval, cancels on demand, and parses the reference from `Reference number captured: …` (a literal `NONE` is rejected).
- Mode detection order: runner env first, then the `COASTY_API_KEY` prefix, then sim; `NEXT_PUBLIC_COASTY_MODE` pins it. Documented in `.env.example`.
- Provider-aware UI: VPS badge and "browser-use VPS browser" caption in Mission Control, "Runner self-hosted" TopBar pill, provider-labelled actor chips in audit reports, and mode-aware Settings copy (run cost "$0.00 per run — LLM tokens only").
- `GET /api/debug/env` reports the `vps_runner` wiring (enabled / url_set / key_set / app_url_override).
- Runner-side fixes for reasoning LLMs: default `max_tokens` raised 4096 → 8192 (structured output was truncating into output-format retry loops) and `llm_timeout` raised 75s → 180s (GLM reasoning routinely exceeds the old default).
- End-to-end validated against the deployed runner: EHR read → all 10 fields filled → chaos survived → human pause honored → approved → submitted → `Reference number captured: AC-0842-1237`.

### Changed
- README mode table, architecture diagram, and demo script cover all four modes; deployment notes for the runner (Docker flags, allowlist, `X-Runner-Key` auth).

## [2.1.0] — 2026-11-30

The Coasty Rescue → PortalSentry release: real Coasty Runs API integration, three operating modes, and a production deployment that can't fail a demo.

### Added
- **Live mode rewritten against the real Coasty REST API** (`https://coasty.ai/v1`):
  - Provision a managed Linux desktop (`POST /v1/machines`), then start a durable agent run (`POST /v1/runs`) with `on_awaiting_human: "pause"` — the human-approval gate is now enforced by the API, not the UI.
  - Human approval resumes the paused run via `POST /v1/runs/{id}/resume`; cancel tears the run and machine down (`DELETE /v1/machines/{id}`), with a machine TTL as backstop.
  - The reference number is parsed from the run result `summary` (the trajectory tail) instead of non-existent `result.reference_number` fields — and no longer from the submitted task text, which contains an example ref and could report a wrong number.
  - Fixed the live client base URL (`api.coasty.ai` → `coasty.ai`) and removed the invalid `/v1/tasks` `{prompt, urls}` request shape.
- **Test (sandbox) mode** — `sk-coasty-test-*` keys run the real API lifecycle (machines, durable runs, resume) against Coasty's sandbox at $0. Mode is a 3-state value (`live` / `test` / `sim`) with an honest per-mode banner everywhere.
- **Sim fallback safety net** — if a live/test start fails (API outage, network, wallet gate), `/api/run/start` degrades to the choreographed sim, flags `fallback: true`, and records an honest `system` step in the stream. A demo never 502s in front of an audience.
- `docs/DEMO.md` — rehearsed interview walkthrough: pitch, click-path, engineering story, Q&A, fallbacks.

### Changed
- Renamed the product from **Coasty Rescue** to **PortalSentry** across README, docs, metadata, assets, and UI; repo renamed to `ashrafulislamse/portalsentry`.
- Mission Control polls a stateless `GET /api/run/[id]/status` (run status + new log steps + new screenshot frames via client-side cursors) instead of holding a 5-minute SSE stream open — required for Vercel serverless. The SSE route is gone.
- Production deployment moved to **[portalsentry.vercel.app](https://portalsentry.vercel.app)** (sandbox/test mode, $0).
- `publicBaseUrl()` now scheme-normalizes every override (`withScheme()`), so a Vercel env var set without `https://` can no longer produce relative-path 404s in the sim preview or break the agent prompt. Hard-coded fallback updated to the current domain.
- Base-URL resolution and the agent master prompt share one helper (`src/lib/url.ts`), so the sim preview, prompt, and probe can never disagree.

## [2.0.0] — 2026-08

Public repo release — same product, now with a public face. (Paths below refer to the old `web/` subfolder layout; the repo root became the app root in 2.1.0.)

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
