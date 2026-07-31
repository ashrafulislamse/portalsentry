import { NextResponse } from "next/server";
import { getPatient, portalFieldsFor } from "@/lib/data";
import { launchCoastyTask, buildMasterPrompt, coastyMode, buildSimPlan } from "@/lib/coasty";
import { createRun, appendStep, recordChaos } from "@/lib/run-registry";

export const dynamic = "force-dynamic";

// POST /api/run/start
// Body: { patientId: string }
// Launches a Coasty task (live) or seeds a sim run. Returns { runId, mode }.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const patientId = body.patientId ?? "john-doe";
  const patient = getPatient(patientId);
  if (!patient) {
    return NextResponse.json({ error: "Patient not found" }, { status: 404 });
  }

  const { runId } = await launchCoastyTask(patient);
  createRun(runId, patientId);

  // In sim mode, kick off the choreographed plan server-side too, so the
  // /api/run/[id]/status + /audit endpoints reflect a real run even if a
  // caller never opens Mission Control. In live mode, the Coasty webhook
  // (or polling Coasty's status) would drive appendStep instead.
  if (coastyMode === "sim") {
    const plan = buildSimPlan(patient);
    let elapsed = 0;
    for (const step of plan) {
      elapsed += step.delayMs;
      setTimeout(() => {
        appendStep(runId, {
          actor: step.actor,
          phase: step.phase,
          action: step.action,
          result: step.result,
          detail: step.detail,
        });
        if (step.chaosType) recordChaos(runId, step.chaosType);
      }, elapsed);
    }
  }

  return NextResponse.json({
    runId,
    mode: coastyMode,
    prompt: buildMasterPrompt(patient),
    portalUrl: `/portal?patient=${patientId}`,
    ehrUrl: `/patient/${patientId}`,
    formFields: portalFieldsFor(patient).map((f) => ({ key: f.key, label: f.label, value: f.value })),
  });
}
