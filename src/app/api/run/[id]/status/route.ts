import { NextResponse } from "next/server";
import { getRun, latestRunId } from "@/lib/run-registry";

export const dynamic = "force-dynamic";

// GET /api/run/[id]/status — poll a run's current phase + step count.
// If id === "latest", resolve to the most recent run.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: rawId } = await params;
  const id = rawId === "latest" ? latestRunId() : rawId;
  if (!id) {
    return NextResponse.json({ error: "No runs exist yet" }, { status: 404 });
  }
  const run = getRun(id);
  if (!run) {
    return NextResponse.json({ error: "Run not found" }, { status: 404 });
  }
  return NextResponse.json({
    id: run.id,
    patientId: run.patientId,
    phase: run.phase,
    stepsUsed: run.stepsUsed,
    stepsBudget: run.stepsBudget,
    chaosEventsFired: run.chaosEventsFired,
    referenceNumber: run.referenceNumber,
    approvedBy: run.approvedBy,
    startedAt: run.startedAt,
    completedAt: run.completedAt,
    stepCount: run.steps.length,
  });
}
