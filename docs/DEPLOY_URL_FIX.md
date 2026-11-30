# Deploy URL Fix — Troubleshooting

## Symptom

Coasty's browser screenshots show `https://vercel.com/login?next=...`
instead of our `/portal` page — or the sim browser preview shows a 404
inside the iframe.

## Diagnosis (after deploy)

1. **Confirm resolved URL.** Hit
   `https://<your-host>/api/debug/env`. The response shows
   `resolved_base_url` plus every env var that contributed to it.

2. **Probe the actual response.** Hit
   `https://<your-host>/api/debug/probe-portal`. This does a server-side
   HTTP GET against the resolved URL and reports:
   - `status` — HTTP code
   - `final_url` — final URL after redirects
   - `title` — page title
   - `has_login_wall` — whether the page contains a Vercel auth wall
   - `looks_like_portal` — whether the page is our portal
   - `head` — first 500 chars of the response

## Known failure modes

### 1. Vercel Authentication wall (redirects to vercel.com/login)

Vercel project-level **Protection** (Authentication) is enabled for the
production deployment. When on, every request that lacks a valid
authentication cookie gets redirected to `https://vercel.com/login`.

**Fix:** Vercel dashboard → project **portalsentry** → Settings →
Protection → disable **Vercel Authentication** for the production
deployment → redeploy (`npx vercel --prod --yes`).

### 2. Scheme-less base URL (404s inside the sim iframe)

If `NEXT_PUBLIC_BASE_URL` is set in the Vercel dashboard **without the
`https://` prefix** (e.g. `portalsentry.vercel.app`), older versions of
`publicBaseUrl()` returned it raw. Browsers then resolved the iframe src
as a *relative path* → `/mission/portalsentry.vercel.app/patient/…` →
404. The same value leaked into the Coasty master prompt, breaking real
runs too.

**Fix (already in code):** every override now passes through
`withScheme()` in `src/lib/url.ts`, which prepends `https://` when
missing. Deployed env vars may be scheme-less; the app no longer cares.
Setting the var with its scheme is still tidier.

## The base-URL fallback chain (`src/lib/url.ts`)

Single `publicBaseUrl()` helper with explicit, deterministic priority —
every value is scheme-normalized:

1. `NEXT_PUBLIC_BASE_URL` — explicit override wins.
2. `NEXT_PUBLIC_PRODUCTION_URL` — pinned prod URL override.
3. `VERCEL_PROJECT_PRODUCTION_URL` — Vercel's auto-set prod URL.
4. **Hard-coded `https://portalsentry.vercel.app`** — final safety net
   so the agent always has a deterministic URL when running on Vercel.
   Update this string if the production hostname ever changes.
5. `VERCEL_URL` — preview-deployment fallback.
6. `http://localhost:3000` — local dev only.

Both `src/lib/coasty.ts` (master prompt) and `src/lib/live-run.ts` (API
client) import this shared helper, so the sim preview, the prompt and
the probe can never disagree about the base URL.

## Debug endpoints

- `/api/debug/env` — resolved URL + environmental context.
- `/api/debug/probe-portal` — in-Vercel HTTP probe that detects the
  auth wall automatically.

These two routes are safe and lightweight. They reveal no secrets.
