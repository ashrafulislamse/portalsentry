import { NextResponse } from "next/server";
import { CHAOS_EVENTS } from "@/lib/data";
import { coastyMode } from "@/lib/coasty";

export const dynamic = "force-dynamic";

// GET/PUT /api/settings — chaos event config, payers, API status.
// Minimal: returns the current config. A PUT would persist overrides.

const config = {
  chaosEvents: CHAOS_EVENTS.map((e) => ({ ...e, enabled: true })),
  coastyMode,
  creditBalance: 100.0,
  requireHumanApproval: true,
  captureScreenshots: true,
  retryPolicy: { maxRetries: 3 },
};

export async function GET() {
  return NextResponse.json(config);
}

export async function PUT(req: Request) {
  const body = await req.json().catch(() => ({}));
  // For the demo we just echo back the merged config without persisting.
  return NextResponse.json({ ...config, ...body, updated: true });
}
