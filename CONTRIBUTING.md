# Contributing

Thanks for your interest in Coasty Rescue! This is a personal hackathon project but the shape is friendly to anyone who wants to fork, remix, or push improvements upstream.

## Ground rules

- **Be respectful.** This is a kindness-first project.
- **Don't add paid third-party SaaS dependencies** without an issue thread first.
- **Don't point the agent at a real payer portal.** The portal route is meant to be **our** adversarial demo, not anyone's production system.
- **Keep patient data synthetic.** No real PHI, ever.

## Quick guide

1. **Find something to fix or add.** Open or read an issue. The README's "About this project" section describes what's currently in scope.
2. **Fork + branch.** `git checkout -b fix/your-thing` (or `feat/your-thing`).
3. **Run it locally.**
   ```sh
   cd web && npm install && npm run dev
   ```
4. **Test the workflow.** Open `http://localhost:3000/mission`, click Launch Coasty Rescue, verify the sim completes end-to-end without errors.
5. **Open a PR.** Describe the problem, the fix, and include screenshots / a short repro for any UI changes.

## Project layout

```
coasty-rescue/
├── README.md              ← top-level overview
├── LICENSE
├── CONTRIBUTING.md        ← this file
├── assets/                ← logo.svg, wordmark.svg, mark.svg
├── docs/
│   ├── architecture.md    ← mermaid diagram + deep dive
│   └── chaos-events.md    ← the 6 adversarial UI mutations
└── web/                   ← Next.js app
    ├── README.md          ← local dev guide
    ├── DEPLOY_URL_FIX.md  ← troubleshooting Vercel auth wall
    ├── package.json
    └── src/
        ├── app/           ← routes (mission, queue, portal, etc.)
        ├── components/    ← shell, domain pills, audit-shared
        └── lib/           ← store, live-run, coasty, data
```

## Coding style

- **TypeScript strict mode** is enforced. New files should be `.tsx` (with `"use client"` only when actually client) or `.ts`.
- **Tailwind v4** for styling. Tokens live in `web/src/app/globals.css`. Use existing CSS variables, don't introduce raw colors.
- **Animations** go through framer-motion. Keep duration ≤ 0.6s for UI; ≤ 2s for ambient loops.
- **Comments** explain non-obvious decisions. Don't restate code.
- **No brand-bar active states** in nav. Active items get a tinted background and a small dot indicator. (See the user request that birthed the project.)

## Running tests

We don't have a unit test suite (this is a 2-day sprint), but the workflow is manual-testable end-to-end:

```sh
cd web && npm run dev
# Visit /mission, click Launch Coasty Rescue
# Verify: status pill changes to LIVE, action stream shows ~30 steps,
# confirmation modal appears with reference number AC-…
```

For live mode diagnostic checks after deploy:

```sh
curl -s https://<your-host>/api/debug/env | head -c 400
curl -s https://<your-host>/api/debug/probe-portal | head -c 400
```

You want `"has_login_wall": false` on the second one.

## Adding a chaos event

The coolest way to extend this project. Two places to touch:

1. `web/src/lib/types.ts` — add the new `ChaosEventType` literal.
2. `web/src/app/portal/page.tsx` — wire into the `useChaosEngine` state (`hide_field`, `dropdown_shuffle`, etc. are already there as patterns — copy the simplest one).
3. `web/src/lib/live-run.ts` — add a sentence to the prompt describing the event so Coasty knows how to recover.

Then update `docs/chaos-events.md` with the new entry.

## Questions?

Open an issue. Pings welcome.
