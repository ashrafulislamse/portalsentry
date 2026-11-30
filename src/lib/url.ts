// Resolve the public base URL of this app.
// Coasty's browser needs an absolute URL to visit our /portal and /patient
// pages. We need a deterministic answer on Vercel — do NOT rely on
// `VERCEL_URL` alone because it varies per deployment (preview deployments
// have dynamic URLs).
//
// Priority:
//   1. NEXT_PUBLIC_BASE_URL — explicit override (always wins).
//   2. NEXT_PUBLIC_PRODUCTION_URL — pinned production URL override.
//   3. VERCEL_PROJECT_PRODUCTION_URL — Vercel's auto-set prod URL.
//   4. Hard-coded production URL — final safety net for THE live deployment,
//      so that even if every env var above is misconfigured, Coasty still
//      reaches a real, reachable route.
//   5. VERCEL_URL — last-vercel fallback. May be a preview URL.
//   6. http://localhost:3000 — local dev only.
//
// Scheme safety: Vercel dashboard env vars are easy to set WITHOUT the
// `https://` prefix ("coasty-rescue.vercel.app"). A scheme-less value here
// silently breaks every consumer — iframes treat it as a relative path
// (404s), and the Coasty agent can't navigate to it. Every branch must
// return an absolute URL, so normalize centrally.
function withScheme(raw: string): string {
  const v = raw.trim().replace(/\/+$/, "");
  if (!v) return "";
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
}

export function publicBaseUrl(): string {
  const explicit = withScheme(process.env.NEXT_PUBLIC_BASE_URL ?? "");
  if (explicit) return explicit;

  const pinned = withScheme(process.env.NEXT_PUBLIC_PRODUCTION_URL ?? "");
  if (pinned) return pinned;

  const prod = withScheme(process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "");
  if (prod) return prod;

  // Hard-coded production URL — deliberately pinned. The Coasty agent
  // must always reach a working route from the live deployment.
  // Update this if the production hostname ever changes.
  const HARDCODED_PROD = "https://coasty-rescue.vercel.app";
  if (process.env.VERCEL) {
    return HARDCODED_PROD;
  }

  const vercel = process.env.VERCEL_URL?.replace(/\/+$/, "");
  if (vercel) return `https://${vercel}`;

  return "http://localhost:3000";
}
