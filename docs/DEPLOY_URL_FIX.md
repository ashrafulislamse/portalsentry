# Deploy URL Fix — Troubleshooting

## Symptom

Coasty's browser screenshots show `https://www.vercel.com/login?next=...`
instead of our `/portal` page.

## Diagnosis (after deploy)

1. **Confirm resolved URL.** Hit
   `https://web-two-rouge-80.vercel.app/api/debug/env`. The response
   shows `resolved_base_url` plus every env var that contributed to it.

2. **Probe the actual response.** Hit
   `https://web-two-rouge-80.vercel.app/api/debug/probe-portal`. This
   does a server-side HTTP GET against the resolved URL and reports:
   - `status` — HTTP code
   - `final_url` — final URL after redirects
   - `title` — page title
   - `has_login_wall` — whether the page contains a Vercel auth wall
   - `looks_like_portal` — whether the page is our portal
   - `head` — first 500 chars of the response

## Most likely cause

Vercel project-level **Protection** (Authentication) is enabled for the
production deployment. When on, every request that lacks a valid
authentication cookie or password gets redirected to
`https://vercel.com/login`.

## Fix

### Option A — Disable Vercel Authentication (recommended)

1. Open the Vercel dashboard
2. Project **web** (id `prj_lPJismgf5xTroxpOzeJtKVfqxATU`)
3. **Settings → Protection**
4. Disable **Vercel Authentication** for the production deployment
5. Redeploy (`npx vercel --prod --yes`)
6. Re-launch a Coasty run — the screenshot should now show the
   `/portal` page

### Option B — Use a tunnel (if you can't disable Protection)

Set `NEXT_PUBLIC_BASE_URL` to a non-Vercel URL that proxies back to
the deployment. The agent will hit the tunnel, which has its own access
policy. e.g. a Cloudflare Tunnel with auth disabled on the tunnel side.

## What changed in the codebase

### `src/lib/url.ts` (new)

Single `publicBaseUrl()` helper with explicit, deterministic priority:

1. `NEXT_PUBLIC_BASE_URL` — explicit override wins.
2. `NEXT_PUBLIC_PRODUCTION_URL` — pinned prod URL override.
3. `VERCEL_PROJECT_PRODUCTION_URL` — Vercel's auto-set prod URL.
4. **Hard-coded `https://web-two-rouge-80.vercel.app`** — final safety
   net so the agent always has a deterministic URL when running on
   Vercel. Update this string if the production hostname ever changes.
5. `VERCEL_URL` — preview-deployment fallback.
6. `http://localhost:3000` — local dev only.

### `src/lib/coasty.ts` and `src/lib/live-run.ts`

Both now import the shared helper. The duplicate `publicBaseUrl()` is
gone, so the two live paths can never disagree.

### `src/lib/live-run.ts` — task prompt and emits

- The Coasty task prompt now lists the two URLs as a labeled BLOCK at
  the top:
  ```
  EHR (read patient details here): ${base}/patient/${patientId}
  Payer Portal (fill the form here): ${base}/portal?patient=${patientId}
  ```
  This way if the agent ever disambiguates, it knows exactly which
  URLs to visit.

- The first action-stream emit (`Submitting task to Coasty…`) now
  includes `Base URL: ${base} · Portal: ${portalUrl}` so the operator
  can see in mission control which URL is actually being sent.

- The second emit (`Coasty task accepted…`) now includes
  `Run ID: ..., Will visit: ${portalUrl}`.

### Two new debug endpoints

- `/api/debug/env` — resolved URL + environmental context.
- `/api/debug/probe-portal` — in-Vercel HTTP probe that detects the
  auth wall automatically.

These two routes are safe and lightweight. They reveal no secrets.
