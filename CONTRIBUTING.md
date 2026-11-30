# Contributing

Thanks for your interest in PortalSentry! This is a personal portfolio project but the shape is friendly to anyone who wants to fork, remix, or push improvements upstream.

## Ground rules

- **Be respectful.** This is a kindness-first project.
- **Don't add paid third-party SaaS dependencies** without an issue thread first.
- **Don't point the agent at a real payer portal.** The portal route is meant to be **our** adversarial demo, not anyone's production system.
- **Keep patient data synthetic.** No real PHI, ever.

## Quick guide

1. **Find something to fix or add.** Open or read an issue.
2. **Fork + branch.** `git checkout -b fix/your-thing` (or `feat/your-thing`).
3. **Run it locally.**
   ```sh
   npm install
   npm run dev
   # → http://localhost:3000
   ```
4. **Test the workflow.** Open `http://localhost:3000/mission`, click **Launch PortalSentry**, verify the run completes end-to-end: agent steps stream, the approval gate pauses, approving captures an `AC-…` reference number.
5. **Open a PR.** Describe the problem, the fix, and include screenshots / a short repro for any UI changes.

## Project layout

The repo root **is** the Next.js app (no nested `web/` folder):

```
portalsentry/
├── README.md              ← top-level overview
├── LICENSE                ← MIT
├── CONTRIBUTING.md        ← this file
├── CHANGELOG.md           ← release history
├── assets/                ← logo.svg, wordmark.svg, logo-mark.svg, demo-flow.svg
├── docs/
│   ├── architecture.md    ← mermaid diagram + deep dive
│   ├── chaos-events.md    ← the 6 adversarial UI mutations
│   ├── DEMO.md            ← interview/demo walkthrough
│   └── DEPLOY_URL_FIX.md  ← troubleshooting the Vercel auth wall
├── public/                ← static assets
└── src/
    ├── app/               ← routes (mission, dashboard, queue, portal, patient, report, settings)
    │   └── api/           ← run/start, run/[id]/status·approve·audit, run/cancel, debug/*
    ├── components/        ← shell (sidebar + topbar), audit-shared
    └── lib/               ← store, live-run (Coasty client), coasty (modes + sim plans), data, url
```

## Coding style

- **TypeScript strict mode** is enforced. New files should be `.tsx` (with `"use client"` only when actually client) or `.ts`.
- **Tailwind v4** for styling. Design tokens live in `src/app/globals.css`. Use existing CSS variables — don't introduce raw colors.
- **Animations** go through framer-motion. Keep duration ≤ 0.6s for UI; ≤ 2s for ambient loops.
- **Comments** explain non-obvious decisions. Don't restate code.
- **No brand-bar active states** in nav. Active items get a tinted background and a small dot indicator.

## Manual test pass

There's no unit test suite; the workflow is manually testable end-to-end:

```sh
npm run dev
# Visit /mission, click Launch PortalSentry
# Verify: mode pill matches your env, action stream shows ~30 steps,
# approval gate appears, approving completes with reference number AC-…
```

The three modes let you test at three fidelity levels, all through the same UI:

| Mode | Setup | What you're testing |
|------|-------|---------------------|
| **sim** | no key | The choreographed narrative, UI, audit trail |
| **test** | `sk-coasty-test-*` key | The real Coasty run lifecycle — machines, durable runs, resume — at $0 |
| **live** | `sk-coasty-live-*` key | The real thing on a real cloud desktop (costs ~$1.50–3.00/run) |

For deployed-mode diagnostics:

```sh
curl -s https://<your-host>/api/debug/env | head -c 400
curl -s https://<your-host>/api/debug/probe-portal | head -c 400
```

You want `"has_login_wall": false` on the second one.

## Adding a chaos event

The coolest way to extend this project. Three places to touch:

1. `src/lib/types.ts` — add the new `ChaosEventType` literal.
2. `src/app/portal/page.tsx` — wire into the `useChaosEngine` state (`hide_field`, `dropdown_shuffle`, etc. are already there as patterns — copy the simplest one).
3. `src/lib/coasty.ts` — add a sentence to the master prompt describing the event so the agent knows how to recover.

Then update `docs/chaos-events.md` with the new entry.

## Questions?

Open an issue. Pings welcome.
