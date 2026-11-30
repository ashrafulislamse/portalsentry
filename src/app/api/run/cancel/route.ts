import { NextRequest, NextResponse } from "next/server";
import { cancelLiveRun, machineIdForRun, teardownMachine, parseCoastyRunId } from "@/lib/live-run";
import { cancelVpsRun } from "@/lib/vps-run";

export const dynamic = "force-dynamic";

// POST /api/run/cancel?runId=live-…|sim-…
// Cancels an active run. For live runs this also tears the managed
// desktop down so runtime metering stops immediately.
export async function POST(req: NextRequest) {
  const url = new URL(req.url);
  const runId = url.searchParams.get("runId");

  if (!runId) {
    return NextResponse.json(
      { error: "Missing runId parameter" },
      { status: 400 },
    );
  }

  if (runId.startsWith("vps-")) {
    await cancelVpsRun(runId);
    return NextResponse.json({ ok: true, runId, cancelled: true });
  }

  if (runId.startsWith("live-")) {
    await cancelLiveRun(runId);
    const machineId = await machineIdForRun(runId);
    if (machineId) await teardownMachine(machineId);
    return NextResponse.json({ ok: true, runId, coastyRunId: parseCoastyRunId(runId), cancelled: true });
  }

  return NextResponse.json({ ok: true, runId, cancelled: true });
}
