import { NextResponse } from "next/server";
import { publicBaseUrl } from "@/lib/url";
import { coastyMode } from "@/lib/coasty";
import { vpsModeEnabled } from "@/lib/vps-run";

export const dynamic = "force-dynamic";

// GET /api/debug/env
// Returns the resolved public base URL + the env vars that contribute to it.
// This is the source of truth for "which URL is Coasty actually given?".
// Verifies the Vercel-deployment URL contract without exposing secrets.
export async function GET() {
  const resolved = publicBaseUrl();
  const portalUrl = `${resolved}/portal?chaos=auto&live=1&patient=john-doe`;
  const ehrUrl = `${resolved}/patient/john-doe`;

  return NextResponse.json({
    resolved_base_url: resolved,
    portal_url_coasty_will_visit: portalUrl,
    ehr_url_coasty_will_visit: ehrUrl,
    sources: {
      NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL ?? null,
      NEXT_PUBLIC_PRODUCTION_URL: process.env.NEXT_PUBLIC_PRODUCTION_URL ?? null,
      VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL ?? null,
      VERCEL_URL: process.env.VERCEL_URL ?? null,
      VERCEL_ENV: process.env.VERCEL_ENV ?? null,
      NODE_ENV: process.env.NODE_ENV ?? null,
    },
    coasty_mode: {
      server: coastyMode,
      key_kind: process.env.COASTY_API_KEY?.startsWith("sk-coasty-test-")
        ? "test"
        : process.env.COASTY_API_KEY
          ? "live"
          : null,
      public: process.env.NEXT_PUBLIC_COASTY_MODE ?? null,
      base_url: process.env.COASTY_API_BASE_URL ?? "https://coasty.ai",
    },
    vps_runner: {
      enabled: vpsModeEnabled,
      url_set: Boolean(process.env.VPS_RUNNER_URL),
      key_set: Boolean(process.env.VPS_RUNNER_KEY),
      app_url_override: process.env.VPS_APP_URL ?? null,
    },
  });
}
