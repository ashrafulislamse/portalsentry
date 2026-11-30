import { NextRequest, NextResponse } from "next/server";
import { getRun, latestRunId, createRun, appendStep, recordChaos, completeRun } from "@/lib/run-registry";
import { getLiveSnapshot, mirrorSnapshotToRegistry } from "@/lib/live-run";
import { getVpsSnapshot, mirrorVpsSnapshotToRegistry } from "@/lib/vps-run";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// GET /api/run/[id]/status
// Unified run-status poll for Mission Control.
//   - `sim-…` ids read the in-memory run registry (choreographed sim).
//   - `live-…` ids proxy the real Coasty run (status + new log steps + new
//     screenshot frames) and mirror progress into the registry for the audit
//     endpoints. The client passes its cursors so this handler stays
//     stateless — required on Vercel, where memory does not survive across
//     invocations.
// If id === "latest", resolve to the most recent run (sim registry only).
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: rawId } = await params;
  const id = rawId === "latest" ? latestRunId() : rawId;
  if (!id) {
    return NextResponse.json({ error: "No runs exist yet" }, { status: 404 });
  }

  // ---- VPS runner run: proxy the self-hosted runner and mirror to the registry ----
  if (id.startsWith("vps-")) {
    const url = new URL(req.url);
    const patientId = url.searchParams.get("patient") ?? "john-doe";
    const afterStep = Number(url.searchParams.get("after_step") ?? "0") || 0;
    const afterIndex = Number(url.searchParams.get("after_index") ?? "0") || 0;

    try {
      const snap = await getVpsSnapshot(id, afterStep, afterIndex);
      mirrorVpsSnapshotToRegistry(id, patientId, snap, { createRun, getRun, appendStep, recordChaos, completeRun });
      return NextResponse.json({
        id,
        mode: "vps",
        coastyRunId: snap.coastyRunId,
        status: snap.status,
        phase: snap.phase,
        awaitingHuman: snap.awaitingHuman,
        terminal: snap.terminal,
        stepsUsed: snap.stepsCompleted,
        stepsBudget: 200,
        creditsCharged: snap.creditsCharged,
        costCents: snap.costCents,
        referenceNumber: snap.referenceNumber,
        newSteps: snap.newSteps,
        newScreenshots: snap.newScreenshots,
        errorMessage: snap.errorMessage,
      });
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : String(e) },
        { status: 502 },
      );
    }
  }

  // ---- Live run: proxy Coasty and mirror to the registry ----
  if (id.startsWith("live-")) {
    const url = new URL(req.url);
    const patientId = url.searchParams.get("patient") ?? "john-doe";
    const afterStep = Number(url.searchParams.get("after_step") ?? "0") || 0;
    const afterIndex = Number(url.searchParams.get("after_index") ?? "0") || 0;

    try {
      const snap = await getLiveSnapshot(id, afterStep, afterIndex);
      mirrorSnapshotToRegistry(id, patientId, snap, { createRun, getRun, appendStep, recordChaos, completeRun });
      return NextResponse.json({
        id,
        mode: "live",
        coastyRunId: snap.coastyRunId,
        status: snap.status,
        phase: snap.phase,
        awaitingHuman: snap.awaitingHuman,
        terminal: snap.terminal,
        stepsUsed: snap.stepsCompleted,
        stepsBudget: 100,
        creditsCharged: snap.creditsCharged,
        costCents: snap.costCents,
        referenceNumber: snap.referenceNumber,
        newSteps: snap.newSteps,
        newScreenshots: snap.newScreenshots,
        errorMessage: snap.errorMessage,
      });
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : String(e) },
        { status: 502 },
      );
    }
  }

  // ---- Sim run: read the in-memory registry ----
  const run = getRun(id);
  if (!run) {
    return NextResponse.json({ error: "Run not found" }, { status: 404 });
  }
  // run.phase is advanced by every appended step, so it doubles as status.
  const simStatus = run.completedAt
    ? "complete"
    : run.phase === "awaiting_approval"
      ? "awaiting_approval"
      : run.phase === "failed"
        ? "failed"
        : run.steps.length > 0
          ? "running"
          : "idle";
  return NextResponse.json({
    id: run.id,
    mode: "sim" as const,
    status: simStatus,
    phase: run.phase,
    stepsUsed: run.stepsUsed,
    stepsBudget: run.stepsBudget,
    chaosEventsFired: run.chaosEventsFired,
    referenceNumber: run.referenceNumber,
    approvedBy: run.approvedBy,
    startedAt: run.startedAt,
    completedAt: run.completedAt,
    stepCount: run.steps.length,
    steps: run.steps,
  });
}
