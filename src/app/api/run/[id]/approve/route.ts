import { NextResponse } from "next/server";
import { approveRun, getRun, completeRun } from "@/lib/run-registry";
import { getPatient } from "@/lib/data";
import { buildSimSubmitPlan, coastyMode } from "@/lib/coasty";
import { appendStep } from "@/lib/run-registry";

export const dynamic = "force-dynamic";

// POST /api/run/[id]/approve
// Body: { approver: string }
// Records human approval, then (in sim mode) plays the submit plan and
// completes the run with a reference number.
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

  if (coastyMode === "sim") {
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

  return NextResponse.json({ ok: true, approvedBy: approver });
}
