import { NextRequest, NextResponse } from "next/server";
import { cancelLiveRun } from "@/lib/live-run";

export const dynamic = "force-dynamic";

// POST /api/run/cancel?runId=task-123
// Cancels an active Coasty Task run.
export async function POST(req: NextRequest) {
  const url = new URL(req.url);
  const runId = url.searchParams.get("runId");

  if (!runId) {
    return NextResponse.json(
      { error: "Missing runId parameter" },
      { status: 400 },
    );
  }

  await cancelLiveRun(runId);

  return NextResponse.json({ ok: true, runId, cancelled: true });
}
