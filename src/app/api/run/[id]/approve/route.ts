import { NextResponse } from "next/server";
import { approveRun, getRun, completeRun, appendStep } from "@/lib/run-registry";
import { getPatient } from "@/lib/data";
import { buildSimSubmitPlan, coastyMode } from "@/lib/coasty";
import { resumeLiveRun, machineIdForRun, teardownMachine } from "@/lib/live-run";
import { resumeVpsRun } from "@/lib/vps-run";

export const dynamic = "force-dynamic";

// POST /api/run/[id]/approve
// Body: { approver: string }
// Records human approval. In live mode this RESUMES the paused Coasty run
// (POST /v1/runs/{id}/resume) so the agent clicks Submit for real. In sim
// mode it plays the submit plan and completes the run with a reference.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const approver = body.approver ?? "Clinical reviewer";
  const run = getRun(id);
  if (!run) {
    return NextResponse.json({ error: "Run not found" }, { status: 404 });
  }
  approveRun(id, approver);

  if (id.startsWith("vps-")) {
    try {
      await resumeVpsRun(id);
      appendStep(id, {
        actor: "human",
        phase: "submitting",
        action: "Human approval granted",
        result: `Approved by ${approver} — resuming the VPS browser-use agent`,
        detail: "POST /runs/{id}/resume sent to the self-hosted runner.",
      });
    } catch (e) {
      return NextResponse.json(
        { error: `Resume failed: ${e instanceof Error ? e.message : String(e)}` },
        { status: 502 },
      );
    }
    return NextResponse.json({ ok: true, approvedBy: approver, mode: "vps" });
  }

  if (id.startsWith("live-")) {
    try {
      await resumeLiveRun(
        id,
        `Human approval recorded by ${approver}. Submit the form now, then read the reference number from the confirmation page and include it in your final answer.`,
      );
      appendStep(id, {
        actor: "human",
        phase: "submitting",
        action: "Human approval granted",
        result: `Approved by ${approver} — resuming Coasty run`,
        detail: "POST /v1/runs/{id}/resume sent to Coasty.",
      });
    } catch (e) {
      return NextResponse.json(
        { error: `Resume failed: ${e instanceof Error ? e.message : String(e)}` },
        { status: 502 },
      );
    }
    return NextResponse.json({ ok: true, approvedBy: approver, mode: "live" });
  }

  if (coastyMode !== "sim" && id.startsWith("sim-")) {
    // A test-key run that fell back to a sim- id: still playable, nothing to bill.
    const patient = getPatient(run.patientId);
    if (patient) {
      const plan = buildSimSubmitPlan(patient);
      let elapsed = 0;
      for (const step of plan) {
        elapsed += step.delayMs;
        setTimeout(() => appendStep(id, {
          actor: step.actor,
          phase: step.phase,
          action: step.action,
          result: step.result,
          detail: step.detail,
        }), elapsed);
      }
      // complete after the final step
      const ref = `${patient.caseId.split("-").slice(1).join("-")}-${Math.floor(1000 + Math.random() * 900)}`;
      setTimeout(() => completeRun(id, ref), elapsed + 300);
    }
  }

  return NextResponse.json({ ok: true, approvedBy: approver, mode: "sim" });
}

// DELETE /api/run/[id]/approve is not a thing — but teardown lives beside it:
// POST /api/run/cancel handles cancellation + machine teardown.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (id.startsWith("live-")) {
    const machineId = await machineIdForRun(id);
    if (machineId) await teardownMachine(machineId);
  }
  return NextResponse.json({ ok: true });
}
