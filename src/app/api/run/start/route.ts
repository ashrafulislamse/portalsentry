import { NextResponse } from "next/server";
import { getPatient, portalFieldsFor } from "@/lib/data";
import { buildMasterPrompt, coastyMode, buildSimPlan } from "@/lib/coasty";
import { startLiveRun } from "@/lib/live-run";
import { startVpsRun } from "@/lib/vps-run";
import { createRun, appendStep, recordChaos } from "@/lib/run-registry";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// POST /api/run/start
// Body: { patientId: string }
// Launches a real Coasty run (live) or seeds a sim run. Returns { runId, mode }.
// In live mode this blocks while the managed desktop provisions (~30–90s),
// then returns the durable run id (`live-<coasty_run_id>`).
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const patientId = body.patientId ?? "john-doe";
  const patient = getPatient(patientId);
  if (!patient) {
    return NextResponse.json({ error: "Patient not found" }, { status: 404 });
  }

  // "vps" (self-hosted browser-use runner), "live" (real key) and "test"
  // (sk-coasty-test-* sandbox key) all take the real-API path — a real agent
  // drives the run; the runner is just OSS on your own hardware.
  if (coastyMode !== "sim") {
    try {
      if (coastyMode === "vps") {
        const vps = await startVpsRun(patient);
        createRun(vps.runId, patientId);
        appendStep(vps.runId, {
          actor: "coasty",
          phase: "initializing",
          action: "VPS runner engaged — browser-use agent starting",
          result: `Runner run ${vps.runnerRunId} accepted (mode: priorauth)`,
          detail: "Self-hosted browser-use + Chromium on the runner; Fireworks LLM.",
        });
        return NextResponse.json({
          runId: vps.runId,
          mode: coastyMode,
          coastyRunId: vps.runnerRunId,
          prompt: buildMasterPrompt(patient),
          portalUrl: `/portal?patient=${patientId}`,
          ehrUrl: `/patient/${patientId}`,
          formFields: portalFieldsFor(patient).map((f) => ({ key: f.key, label: f.label, value: f.value })),
        });
      }
      const live = await startLiveRun(patient);
      createRun(live.runId, patientId);
      appendStep(live.runId, {
        actor: "coasty",
        phase: "initializing",
        action: coastyMode === "test" ? "Coasty sandbox run started" : "Coasty live run started",
        result: `Run ${live.coastyRunId} on machine ${live.machineId}`,
        detail: coastyMode === "test"
          ? "Sandbox machine provisioned (mocked VM, $0); durable agent run submitted."
          : "Managed cloud desktop provisioned; durable agent run submitted.",
      });
      return NextResponse.json({
        runId: live.runId,
        mode: coastyMode,
        coastyRunId: live.coastyRunId,
        machineId: live.machineId,
        prompt: buildMasterPrompt(patient),
        portalUrl: `/portal?patient=${patientId}`,
        ehrUrl: `/patient/${patientId}`,
        formFields: portalFieldsFor(patient).map((f) => ({ key: f.key, label: f.label, value: f.value })),
      });
    } catch (e) {
      // Safety net: if the Coasty API is unreachable (outage, network, wallet
      // gate), degrade to the sim narrative instead of failing the demo. The
      // response flags the fallback so the UI can say so honestly.
      const reason = e instanceof Error ? e.message : String(e);
      console.error(`Live run start failed, falling back to sim: ${reason}`);
      const runId = `sim-${Date.now()}`;
      createRun(runId, patientId);
      appendStep(runId, {
        actor: "system",
        phase: "initializing",
        action: "Live API unavailable — switched to sim mode",
        result: reason.slice(0, 200),
        detail: "Demo continuity fallback: choreographed narrative engaged.",
      });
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
      return NextResponse.json({
        runId,
        mode: "sim",
        fallback: true,
        fallbackReason: reason.slice(0, 200),
        prompt: buildMasterPrompt(patient),
        portalUrl: `/portal?patient=${patientId}`,
        ehrUrl: `/patient/${patientId}`,
        formFields: portalFieldsFor(patient).map((f) => ({ key: f.key, label: f.label, value: f.value })),
      });
    }
  }

  // Sim mode — seed the run registry and play the choreographed plan
  // server-side so /api/run/[id]/status + /audit reflect it too.
  const runId = `sim-${Date.now()}`;
  createRun(runId, patientId);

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

  return NextResponse.json({
    runId,
    mode: "sim",
    prompt: buildMasterPrompt(patient),
    portalUrl: `/portal?patient=${patientId}`,
    ehrUrl: `/patient/${patientId}`,
    formFields: portalFieldsFor(patient).map((f) => ({ key: f.key, label: f.label, value: f.value })),
  });
}
