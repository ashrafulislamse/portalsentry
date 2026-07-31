import { NextResponse } from "next/server";
import { CHAOS_EVENTS } from "@/lib/data";
import type { ChaosEventType } from "@/lib/types";

export const dynamic = "force-dynamic";

// POST /api/portal/chaos
// Body: { type: ChaosEventType } or { all: true }
// Returns the chaos event metadata. (The portal page applies mutations
// client-side; this endpoint exists so an external orchestrator — e.g. a
// real Coasty run's chaos harness — can request the next event.)
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (body.all) {
    return NextResponse.json({ events: CHAOS_EVENTS });
  }
  const type = body.type as ChaosEventType | undefined;
  const event = CHAOS_EVENTS.find((e) => e.type === type);
  if (!event) {
    return NextResponse.json(
      { error: "Unknown chaos event type", validTypes: CHAOS_EVENTS.map((e) => e.type) },
      { status: 400 },
    );
  }
  return NextResponse.json({ event });
}
