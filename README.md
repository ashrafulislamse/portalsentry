<div align="center">

![PortalSentry — Prior Auth That Survives the Chaos](./assets/wordmark.svg)

# PortalSentry

**AI agent vs. the adversarial web. A computer-use agent fills prior-authorization forms on a payer portal that deliberately breaks automation — adapting to every chaos event, pausing for human approval before it submits, and leaving a full audit trail.**

[![Live demo](https://img.shields.io/badge/live%20demo-portalsentry.vercel.app-8b5cf6?style=flat-square)](https://portalsentry.vercel.app/mission)
[![MIT License](https://img.shields.io/badge/license-MIT-22c55e?style=flat-square)](./LICENSE)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=next.js)](https://nextjs.org/)
[![Coasty API](https://img.shields.io/badge/Coasty-v1.0-ff5470?style=flat-square)](https://coasty.ai/docs)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Synthetic data only](https://img.shields.io/badge/data-synthetic-22c55e?style=flat-square)](#data--synthetic-only)

[Live demo](https://portalsentry.vercel.app/mission) · [What it is](#what-it-is) · [The six chaos events](#the-six-chaos-events) · [How it works](#how-it-works) · [Quick start](#quick-start) · [Architecture](./docs/architecture.md) · [Tech stack](#tech-stack) · [Deploy](#deploy) · [Contributing](./CONTRIBUTING.md)

</div>

## What it is

PortalSentry demonstrates **computer-use agents that survive a deliberately adversarial UI**. It pairs:

- A **synthetic EHR** (`/patient/[id]`) — patient records with demographics, diagnoses, orders, notes, and a fully assembled prior-auth packet.
- An **adversarial payer portal** (`/portal`) — a deliberately ugly 2010-era UI straight out of 2014, wired to stage six UI mutations mid-task.
- A **live Coasty agent** — running on a Coasty-provisioned cloud desktop, reading the screen, navigating chaos, and clicking Submit only after a human signs off.

The product demo is **Mission Control** (`/mission`): click *Launch PortalSentry* and watch the agent work, recover, pause for approval, file the prior auth, and capture an `AC-…` reference number from the confirmation page.

![Demo flow](./assets/demo-flow.svg)

Run it end-to-end without any API key — a deterministic sim replays the same narrative with the same UI. Add `COASTY_API_KEY` once and the same screen shows real Coasty screenshots streaming in from a real cloud desktop. **Try it live: [portalsentry.vercel.app/mission](https://portalsentry.vercel.app/mission)**

## The pitch

> **RPA breaks the moment the portal moves a button. PortalSentry doesn't.**

There is no demo for "Coasty works on a smooth happy path" — that's not where Coasty's value lives. Coasty's pitch is **resilience under chaos**, and PortalSentry is built around that exact promise.

| What RPA dies on | What Coasty does instead |
|------------------|--------------------------|
| Hardcoded CSS selectors. | Re-locates the button by reading the visible label. |
| Index-based dropdown selection. | Selects by visible text. |
| Hidden-field shape assumptions. | Reads the expanded accordion section. |
| Stale value assumptions. | Reads the validation hint and reformats. |
| Modal unexpected overlay. | Identifies by text and clicks "Continue session". |

The dashboard also enumerates, on the **Audit Report**, every chaos recovery step. **Zero selectors rebuilt. Zero scripts broken. Full timestamped audit trail.**

Open **Mission Control**, click **Launch PortalSentry**, and watch Coasty:

1. Open a synthetic EHR patient record and read every demographic, insurance, diagnosis, and order detail.
2. Open the **Acme Insurance** payer portal — a deliberately ugly 2010-era UI straight out of 2014.
3. Fill every prior-auth field from the EHR.
4. Survive **six adversarial UI mutations** mid-task (button relocates, label changes, modal pops, field collapses, dropdown shuffles, validation rejects).
5. **Pause for human approval** before clicking Submit.
6. Click Submit, navigate to the confirmation page, and capture an `AC-…` reference number off the screen.

> **One-sentence pitch:** _RPA breaks when the portal moves a button. Coasty doesn't. The patient gets their surgery._

## The six chaos events

The full table — what each event looks like and why Coasty wins — is in [`docs/chaos-events.md`](./docs/chaos-events.md).

| # | Event | Why a script breaks |
|---|-------|---------------------|
| 1 | **Move submit button** | Hardcoded coordinates land on empty space. |
| 2 | **Change a label** | Label-based selectors miss the field. |
| 3 | **Modal interruption** | An occluding dialog blocks inputs. |
| 4 | **Hide a field** | The input is no longer in the DOM tree. |
| 5 | **Dropdown shuffle** | Index-based selection picks the wrong value. |
| 6 | **Validation surprise** | Stale values get rejected without context. |

The portal has an **automatic** mode (`?chaos=auto` fires the full sequence) and a manual "Fire event manually" panel so you can stage any single event in isolation.

## How it works

PortalSentry runs in **four modes with one contract** — the UI, the API routes, and the audit trail are identical in all of them:

| Mode | Trigger | Behavior | Cost |
|------|---------|----------|------|
| **sim** | nothing set — **or** fallback when a provider is unreachable | Deterministic choreographed run, zero dependencies | $0 |
| **vps** | `VPS_RUNNER_URL` + `VPS_RUNNER_KEY` | Real run on a **self-hosted browser-use runner** (your own VPS, OSS agent) | $0 + LLM tokens |
| **test** | `sk-coasty-test-*` key | Real API lifecycle against Coasty's sandbox — mocked VMs, deterministic runs, CI-safe | $0 |
| **live** | `sk-coasty-live-*` key | Real run on a managed Coasty cloud desktop | ~$0.05/step |

**The public deployment at [portalsentry.vercel.app](https://portalsentry.vercel.app) runs in vps mode** — it drives the self-hosted browser-use runner at [runner.ashrafulislam.dev](https://runner.ashrafulislam.dev) ($0 per run) and automatically degrades to the choreographed sim whenever the runner is unreachable, so the demo always completes. A self-hosted copy of the app lives at [portalsentry.ashrafulislam.dev](https://portalsentry.ashrafulislam.dev); the same app can also run against Coasty (test/live) or the sim with zero env vars — see [Self-hosted runner mode](#self-hosted-runner-mode-vps).

### Sim mode (no key set)

A deterministic choreographed plan replays the entire narrative on a timeline with no external dependencies. Mission Control streams the same agent-step events a real Coasty run would, including every chaos recovery. The browser view shows a real iframe of our own `/portal` page so the demo is visually honest — not a faked recording.

It is also the **safety net**: if a live/test start fails (API outage, network, wallet gate), `/api/run/start` falls back to sim and flags it honestly in the action stream — the demo never 502s in front of an audience.

### Test + Live mode

Mission Control talks to the **real Coasty REST API** (`https://coasty.ai/v1`, spec at `coasty.ai/.well-known/openapi.json`):

1. `POST /v1/machines` — provisions a managed Linux cloud desktop (TTL as a billing safety net).
2. `POST /v1/runs` — starts a durable agent run on it, with `on_awaiting_human: "pause"` so the human-approval gate is real. The run's task names the EHR + portal URLs and the full chaos-resilience protocol.
3. Mission Control polls `GET /api/run/[id]/status`, which proxies `GET /v1/runs/{id}`, `GET /v1/runs/{id}/log` (per-step reasoning + actions) and `GET /v1/runs/{id}/screenshots` (model-input frames) into the Zustand store — so you watch the same live browser the agent sees.
4. When the run enters `awaiting_human`, the approval gate unlocks. **Approve & Submit** calls `POST /v1/runs/{id}/resume`, the agent clicks Submit, reads the `AC-…` reference off the confirmation page, and the run completes.
5. Cancel/finish tears the machine down (`DELETE /v1/machines/{id}`); the TTL is the backstop.

Live cost: **$0.05/step** on the v5 engine (~30–50 steps ≈ **$1.50–2.50 per run**) plus pennies of machine runtime. Test keys never bill. Sign up at [coasty.ai/developers](https://coasty.ai/developers).

### Self-hosted runner mode (vps)

PortalSentry is not locked to one vendor. Set two env vars and the same Mission Control drives a **browser-use** agent (MIT-licensed OSS) on your own hardware:

```bash
VPS_RUNNER_URL=http://127.0.0.1:8787   # the runner's base URL
VPS_RUNNER_KEY=<same value as the runner's RUNNER_KEY>
```

The runner is a small FastAPI service that pairs [browser-use](https://github.com/browser-use/browser-use) with a headful Chromium under Xvfb and any LiteLLM-compatible model (we use Fireworks GLM Flash). It exposes a Coasty-shaped contract — `POST /runs`, `GET /runs/{id}`, `GET /runs/{id}/screenshot`, `POST /runs/{id}/resume`, `DELETE /runs/{id}` — so the status, approval-gate, screenshot-stream, and audit-mirror code paths are shared with the managed provider. The human-approval pause is enforced inside the runner's agent prompt: the agent must emit `await human approval` before Submit, and the run stalls until `/resume` is called.

Run ids are prefixed `vps-…` and the UI honestly relabels itself: the browser pane says **browser-use VPS browser**, the status pill reads **Runner self-hosted**, and the audit report credits steps to **browser-use** instead of Coasty.

This exact setup runs live: the production runner is at [runner.ashrafulislam.dev](https://runner.ashrafulislam.dev) and a self-hosted app instance at [portalsentry.ashrafulislam.dev](https://portalsentry.ashrafulislam.dev) — both fronted by a Cloudflare Worker → Traefik relay on the VPS (see `showcase-proxy/`), so the browser-use agent stays on private hardware while the URLs stay permanent.

## Quick start

```bash
# Clone
git clone https://github.com/ashrafulislamse/portalsentry.git
cd portalsentry

# Install
npm install

# Run dev server
npm run dev
# → http://localhost:3000
```

Open **Mission Control** at `http://localhost:3000/mission`, pick **John Doe**, click **Launch PortalSentry**, and watch the sim run. When the agent pauses for human approval, click **Approve & Submit**.

### Optional — live Coasty mode

```bash
# Copy and edit the env file
cp .env.example .env.local

# Add your Coasty API key (sign up at coasty.ai/developers)
# COASTY_API_KEY=sk-coasty-live-…   (or sk-coasty-test-… for the free sandbox)

npm run dev
```

Mission Control's status pill will switch from amber "Coasty sim mode" to green "Coasty sandbox" (test key) or "Coasty live" (live key).

## Project layout

```
portalsentry/                       ← this repo's root
├── README.md                        ← you are here
├── LICENSE
├── CONTRIBUTING.md
├── CHANGELOG.md
├── .gitignore
├── .github/                          ← issue + PR templates
├── assets/                           ← logo, wordmark, demo-flow diagram
├── docs/                             ← public-facing documentation
│   ├── architecture.md
│   ├── chaos-events.md
│   ├── DEMO.md                        ← interview/demo walkthrough
│   └── DEPLOY_URL_FIX.md              ← troubleshooting Vercel auth wall
├── public/                           ← static assets served by Next.js
├── src/                              ← all Next.js application code
│   ├── app/                          ← routes (mission, queue, portal, ...)
│   ├── components/                   ← Shell (sidebar + topbar), domain pills
│   └── lib/                          ← store, live-run, coasty-mode, data
├── package.json                      ← dependencies + scripts
├── next.config.ts
├── tsconfig.json
└── .env.example                      ← public template; copy to .env.local
```

## Architecture

A mermaid diagram and deeper component description live in [`docs/architecture.md`](./docs/architecture.md). The short version:

- **Next.js 16** (App Router, Turbopack) + React 19 + Tailwind v4 + framer-motion 12 + Zustand 5.
- **Mission Control**: client-side Zustand store fed by stateless polling of `/api/run/[id]/status` (sim registry for `sim-…` runs, self-hosted-runner proxy for `vps-…` runs, Coasty proxy for `live-…` runs) — no long-lived SSE, so it survives serverless invocation boundaries on Vercel.
- **Portal**: a `"use client"` page with deliberate chaos triggers exposed both as URL params and a manual panel.
- **Confirmation page** (`/portal/confirmation`): a real page (not a JS alert) where the agent reads back the captured reference number.
- **Audit**: full timestamped trail of every agent step, every chaos event, and every recovery — rendered at `/report/latest`.

## Environment variables

| Variable | Required | Default | Effect |
|----------|----------|---------|--------|
| `VPS_RUNNER_URL` | only for vps | — | Server-side. Base URL of your self-hosted browser-use runner (e.g. `http://127.0.0.1:8787`). Setting it + `VPS_RUNNER_KEY` switches the app to vps mode. |
| `VPS_RUNNER_KEY` | only for vps | — | Server-side. Shared secret; must match the runner's `RUNNER_KEY` env var. |
| `VPS_APP_URL` | no | public base URL | Optional override: app base URL as reachable *from the runner's* network (e.g. a docker bridge IP when both share a host). |
| `COASTY_API_KEY` | only for live/test | — | Server-side. Enables real Coasty Runs API (machines + durable runs). `sk-coasty-test-*` = sandbox ($0), `sk-coasty-live-*` = production. Sign up at <https://coasty.ai/developers>. |
| `COASTY_API_BASE_URL` | only for live/test |  `https://coasty.ai` | Override only if you proxy Coasty through your own gateway. |
| `NEXT_PUBLIC_COASTY_MODE` | no | derived from env | Client-visible mode badge (`vps` / `live` / `test` / `sim`). Auto-detected; set only to pin a banner for deploy previews. |
| `NEXT_PUBLIC_BASE_URL` | sometimes | — | Hard override for the base URL the Coasty agent visits. Highest priority in `publicBaseUrl()`. |
| `NEXT_PUBLIC_PRODUCTION_URL` | sometimes | — | Pinned production URL override. |
| `VERCEL_PROJECT_PRODUCTION_URL` | auto on Vercel | — | Vercel sets this automatically for production deployments. |
| `VERCEL_URL` | auto on Vercel | — | Set per deploy, may differ from production (preview deploys). |

The fallback chain in `src/lib/url.ts` ends with a hard-coded `https://portalsentry.vercel.app`. Every override is scheme-normalized (a Vercel env var set without `https://` can't break it), and the agent always resolves to a real, live URL on the deployed branch.

See [`docs/DEPLOY_URL_FIX.md`](./docs/DEPLOY_URL_FIX.md) for diagnosing "agent hit a Vercel login wall" scenarios.

## API surface

| Route | Method | Purpose |
|-------|--------|---------|
| `/api/patient/[id]` | GET | Synthetic patient JSON. |
| `/api/run/start` | POST | Launch a real run (`vps-…` self-hosted runner or `live-…` Coasty) or seed a sim run (`sim-…`); returns `runId` + master prompt. |
| `/api/run/[id]/status` | GET | Unified poll: sim registry state, or a live proxy of run status + new agent steps + new screenshots (cursor-based). |
| `/api/run/[id]/approve` | POST | Record human approval; live mode resumes the paused run (`POST /v1/runs/{id}/resume` on Coasty, `POST /runs/{id}/resume` on the self-hosted runner). |
| `/api/run/cancel` | POST | Cancel an active run (+ tear down its managed machine in live mode). |
| `/api/run/[id]/audit` | GET | Full audit trail for a run. |
| `/api/portal/chaos` | POST | Request a specific chaos event. |
| `/api/settings` | GET / PUT | Chaos config, payers, API status. |
| `/api/debug/env` | GET | Resolved base URL + contributing env vars. |
| `/api/debug/probe-portal` | GET | Server-side HTTP probe that detects the Vercel auth wall. |

## Deploy

Two things matter most for production:

1. **Vercel Authentication must be OFF** for the production deployment. Project → Settings → Protection → Authentication → off — otherwise the Coasty agent hits a login wall instead of your portal.
2. All sim-mode behavior works without any secret — the choreographed run completes end-to-end on a brand-new deploy.

The production deployment lives at **[portalsentry.vercel.app](https://portalsentry.vercel.app)** (vps mode — self-hosted runner, sim fallback). A self-hosted instance of the same app runs at **[portalsentry.ashrafulislam.dev](https://portalsentry.ashrafulislam.dev)**.

```sh
npx vercel --prod --yes
```

Diagnostic routes (after deploy, to confirm the URL chain is correct):

| Route | Returns |
|-------|---------|
| `GET /api/debug/env` | Resolved production base URL + every contributing env var. |
| `GET /api/debug/probe-portal` | Server-side HTTP probe. Reports `has_login_wall: true\|false`. |

## Tech stack

| Layer | Choice | Why |
|-------|--------|-----|
| Framework | **Next.js 16** (App Router, Turbopack) | Server-rendered mission control + per-request live-mode detection. |
| Language | **TypeScript** (strict) | Catch every API shape mismatch at build time. |
| UI | **Tailwind v4 + shadcn/ui (Base UI primitives)** | Design tokens per posture via CSS variables. |
| Motion | **framer-motion 12** | Agent timeline, approval gate pulse, success transition. |
| State | **Zustand 5** | Run store shared between sim and live paths. |
| Icons | **lucide-react** | Consistent stroke + size tokens across all pages. |
| External | **Coasty API** (only required for live mode) | The cloud-desktop computer-use agent. |

## Data — synthetic only

All patient data on the platform is **synthetic**. No real PHI, by design. Five seeded fake patients exist in `src/lib/data.ts`:

- **John Doe** (`PA-2026-0842` · CPT `27447` · knee replacement) — the hero case.
- **Maria Garcia**, **Robert Lee**, **Amelia Thompson**, **David Okonkwo** — each pinned to a different payer and prior-auth scenario.

The README footer of the Audit Report also states this prominently, in plain English.

## Responsibility modes

If you fork this:

- **DO** swap the URL list in `src/lib/coasty.ts` and `src/lib/live-run.ts` to point at your own app.
- **DO** dress up the chaos portal with your own adversarial mutations. Add as many as you want — the recovery logic in Coasty doesn't care.
- **DO NOT** point this at a real payer portal. PortalSentry is meant to be the demo's own portal, never an external system.
- **DO NOT** ingest real patient data. The data contract is synthetic by design.

## Background

PortalSentry was originally built for [Coasty's Computer-Use Workflow Challenge](https://coasty.ai/docs) — a public contest asking builders to ship the most creative, computer-use-driven workflow they could. The challenge gave it the seed motivation: **prove that an agent can survive a deliberately adversarial UI mid-task**. That motivation outlasted the event itself — the project has stayed useful as a reference for anyone building computer-use workflows of their own.

For a rehearsed, click-by-click interview/demo walkthrough, see [`docs/DEMO.md`](./docs/DEMO.md).

See [`docs/architecture.md`](./docs/architecture.md) for the deep dive.

## License

MIT — see [`LICENSE`](./LICENSE). **All patient data in this repository is synthetic — no real PHI.** Not affiliated with Coasty. Powered by [Coasty](https://coasty.ai/docs).
