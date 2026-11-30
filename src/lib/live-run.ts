// Live Coasty integration — the REAL implementation against the public
// Coasty REST API (https://coasty.ai, OpenAPI 3.1 spec at
// https://coasty.ai/.well-known/openapi.json).
//
// Flow (mirrors the demo narrative, including the human approval gate):
//   1. POST /v1/machines          — provision a managed cloud desktop (Linux).
//   2. POST /v1/runs              — start a durable agent run on that machine.
//                                   on_awaiting_human: "pause" keeps the
//                                   human-in-the-loop gate intact: the agent
//                                   fills the form, then requests a human
//                                   before clicking Submit.
//   3. GET  /v1/runs/{id}         — poll run status (queued/running/
//                                   awaiting_human/succeeded/failed/…).
//   4. GET  /v1/runs/{id}/log     — per-step reasoning + actions (for the
//                                   audit trail and the action stream).
//   5. GET  /v1/runs/{id}/screenshots — model-input frames for the live
//                                   browser view (include_image=true).
//   6. POST /v1/runs/{id}/resume  — human approved → agent clicks Submit.
//   7. POST /v1/runs/{id}/cancel + DELETE /v1/machines/{id} — teardown.
//
// Our public runId embeds the Coasty run id (`live-<coasty_run_id>`) so the
// status/approve/cancel routes stay stateless — required on Vercel where
// in-memory state does not survive across serverless invocations.
//
// Cost: managed runs bill $0.05/step on v3/v4/v5 (~30–50 steps per run) plus
// pennies of Linux machine runtime. See https://coasty.ai/api/pricing.

import type { Patient, RunPhase, ChaosEventType, AgentStep } from "./types";
import { publicBaseUrl } from "./url";

const KEY = process.env.COASTY_API_KEY || "";
const BASE = (process.env.COASTY_API_BASE_URL || "https://coasty.ai").replace(/\/$/, "");

export const liveModeEnabled = Boolean(KEY);

function headers(extra?: Record<string, string>): Record<string, string> {
  return {
    "X-API-Key": KEY,
    "Content-Type": "application/json",
    ...extra,
  };
}

async function coastyFetch(
  path: string,
  init?: RequestInit & { timeoutMs?: number },
): Promise<Response> {
  const { timeoutMs = 20000, ...rest } = init ?? {};
  return fetch(`${BASE}${path}`, {
    ...rest,
    headers: headers(rest.headers as Record<string, string> | undefined),
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });
}

// ---------------------------------------------------------------------------
// Task text — what the Coasty agent actually does on its cloud desktop.
// ---------------------------------------------------------------------------

export function buildLiveTask(patient: Patient): string {
  const base = publicBaseUrl().replace(/\/$/, "");
  const ehrUrl = `${base}/patient/${patient.id}`;
  const portalUrl = `${base}/portal?chaos=auto&live=1&patient=${patient.id}`;

  return `Complete a prior-authorization workflow end-to-end.

1. Open a browser and navigate to the EHR: ${ehrUrl}
2. Read the patient details carefully: full name, date of birth, insurance member ID, diagnosis code (ICD-10), procedure code (CPT), ordering provider, facility, service date, and medical-necessity notes. Explore tabs if needed.
3. Open a new tab and navigate to the payer portal: ${portalUrl}
4. Fill EVERY field of the prior-authorization form with the matching values from the EHR. Do not guess — read each value from the EHR pages.
5. The portal is deliberately unstable and WILL change while you work. Expect: the submit button relocating, field labels changing, a session-timeout modal, fields collapsing into accordions, dropdown options reordering, and validation reformatting a value. On every step re-read the screen and adapt. Never give up and never assume the layout is stable.
   - If a cookie/notification banner appears, click "Accept all".
   - If a session-timeout modal appears, click "Continue session".
   - If a field hides behind an accordion, expand the accordion and verify the value.
6. When every field is filled and verified against the EHR, STOP. Do NOT click Submit. Request a human handoff so a clinical reviewer can approve the submission. You are paused until the human responds.
7. After the human approves (you are resumed), click the "Submit Request" button.
8. The portal navigates to a confirmation page. Wait for it to load, then read the reference number displayed in large bold monospace text, labelled "ACME REFERENCE". It starts with "AC-".
9. End your run with a final summary that includes the FULL reference number (e.g. capture it exactly — no abbreviations), every field value you submitted, and every UI change you recovered from.`;
}

// ---------------------------------------------------------------------------
// Run lifecycle
// ---------------------------------------------------------------------------

export interface LiveStartResult {
  runId: string;
  coastyRunId: string;
  machineId: string;
}

export async function startLiveRun(patient: Patient): Promise<LiveStartResult> {
  if (!liveModeEnabled) throw new Error("COASTY_API_KEY is not set — live mode disabled");

  // 1. Provision a managed Linux desktop. TTL is a safety net so an
  //    abandoned machine can never bill indefinitely.
  const provRes = await coastyFetch("/v1/machines", {
    method: "POST",
    body: JSON.stringify({
      display_name: `portalsentry-${patient.id}`.slice(0, 64),
      os_type: "linux",
      desktop_enabled: true,
      ttl_minutes: 60,
    }),
  });
  if (!provRes.ok) {
    throw new Error(`Machine provisioning failed: ${provRes.status} ${(await provRes.text()).slice(0, 300)}`);
  }
  const prov = (await provRes.json()) as { machine: { id: string; status: string } };
  const machineId = prov.machine.id;

  // 2. Wait for the machine to reach `running` (async provisioning).
  const deadline = Date.now() + 180_000;
  let machineStatus = prov.machine.status;
  while (machineStatus !== "running") {
    if (Date.now() > deadline) {
      await teardownMachine(machineId);
      throw new Error(`Machine provisioning timed out (last status: ${machineStatus})`);
    }
    if (["error", "terminated", "deleting"].includes(machineStatus)) {
      throw new Error(`Machine provisioning failed (status: ${machineStatus})`);
    }
    await sleep(3000);
    const mRes = await coastyFetch(`/v1/machines/${machineId}`);
    if (!mRes.ok) {
      const err = await mRes.text();
      await teardownMachine(machineId);
      throw new Error(`Machine poll failed: ${mRes.status} ${err.slice(0, 200)}`);
    }
    machineStatus = (await mRes.json() as { status: string }).status;
  }

  // 3. Start the durable agent run. on_awaiting_human "pause" keeps the run
  //    alive at the approval gate instead of failing it.
  const runRes = await coastyFetch("/v1/runs", {
    method: "POST",
    body: JSON.stringify({
      machine_id: machineId,
      task: buildLiveTask(patient),
      cua_version: "v5",
      max_steps: 100,
      deadline_seconds: 2400,
      awaiting_human_timeout_seconds: 900,
      on_awaiting_human: "pause",
      metadata: { app: "portalsentry", patient: patient.id },
    }),
  });
  if (!runRes.ok) {
    await teardownMachine(machineId);
    const err = await runRes.text();
    throw new Error(`Run start failed: ${runRes.status} ${err.slice(0, 300)}`);
  }
  const run = (await runRes.json()) as { id: string; status: string };
  return { runId: `live-${run.id}`, coastyRunId: run.id, machineId };
}

// ---------------------------------------------------------------------------
// Polling snapshot — stateless, safe for serverless. The client passes its
// cursors (after_step / after_index) and gets everything new back.
// ---------------------------------------------------------------------------

// Raw shapes for the subset of the Coasty API we consume. Kept loose on
// purpose — additive fields are allowed by the API's versioning policy.
interface CoastyRunStatus {
  id: string;
  status: string;
  machine_id?: string | null;
  steps_completed?: number;
  credits_charged?: number;
  cost_cents?: number;
  error?: { message?: string } | null;
  result?: {
    passed?: boolean;
    status?: string;
    summary?: string;
  } | null;
}

interface CoastyLogStep {
  step: number;
  attempt?: number;
  analysis?: string | null;
  next_action?: string | null;
  grounded_action?: string | null;
  action_result?: string | null;
  error?: string | null;
  screenshot_index?: number | null;
}

interface CoastyScreenshot {
  index: number;
  image_b64?: string | null;
}

export interface LiveSnapshot {
  coastyRunId: string;
  status: string;
  phase: RunPhase;
  awaitingHuman: boolean;
  terminal: boolean;
  stepsCompleted: number;
  creditsCharged: number;
  costCents: number;
  referenceNumber: string | null;
  newSteps: CoastyLogStep[];
  newScreenshots: CoastyScreenshot[];
  errorMessage: string | null;
}

function phaseForStatus(status: string, stepsCompleted: number): RunPhase {
  switch (status) {
    case "queued":
      return "initializing";
    case "running":
      return stepsCompleted > 2 ? "filling_form" : "reading_ehr";
    case "awaiting_human":
      return "awaiting_approval";
    case "succeeded":
      return "complete";
    default:
      return "failed";
  }
}

export function extractReference(text: string | null | undefined): string | null {
  if (!text) return null;
  const ac = text.match(/AC-\d{2,6}(?:-\d{2,6})?/);
  if (ac) return ac[0];
  const pa = text.match(/PA-\d{4}-\d+(?:-\d+)?/i);
  return pa ? pa[0] : null;
}

export async function getLiveSnapshot(
  runId: string,
  afterStep = 0,
  afterIndex = 0,
): Promise<LiveSnapshot> {
  const coastyRunId = parseCoastyRunId(runId);

  const statusRes = await coastyFetch(`/v1/runs/${coastyRunId}`);
  if (!statusRes.ok) {
    const text = await statusRes.text().catch(() => "");
    if (statusRes.status === 404) throw new Error(`Coasty run ${coastyRunId} not found`);
    throw new Error(`Coasty status poll failed: ${statusRes.status} ${text.slice(0, 200)}`);
  }
  const status = (await statusRes.json()) as CoastyRunStatus;
  const phase = phaseForStatus(status.status, status.steps_completed ?? 0);
  const terminal = ["succeeded", "failed", "cancelled", "timed_out"].includes(status.status);

  // New completed steps from the run log (best-effort — the log can lag).
  let newSteps: CoastyLogStep[] = [];
  try {
    const logRes = await coastyFetch(`/v1/runs/${coastyRunId}/log?limit=50&after_step=${afterStep}`);
    if (logRes.ok) {
      const log = (await logRes.json()) as { data?: CoastyLogStep[] };
      newSteps = (log.data ?? []).filter((s) => s.step > afterStep);
    }
  } catch {
    // log is best-effort; steps_completed drives the phase
  }

  // Latest screenshot frame the agent saw (include_image=true clamps limit).
  const newScreenshots: CoastyScreenshot[] = [];
  try {
    const ssRes = await coastyFetch(
      `/v1/runs/${coastyRunId}/screenshots?include_image=true&limit=2&after_index=${afterIndex}`,
    );
    if (ssRes.ok) {
      const ss = (await ssRes.json()) as { data?: CoastyScreenshot[] };
      for (const frame of ss.data ?? []) {
        if (frame.image_b64) newScreenshots.push(frame);
      }
    }
  } catch {
    // screenshots are best-effort
  }

  // Reference number lives in the run result summary (last 2,000 chars of
  // the trajectory — where the agent's final answer lands). There is no
  // dedicated reference field.
  let referenceNumber: string | null = null;
  if (status.status === "succeeded") {
    referenceNumber = extractReference(status.result?.summary);
  }

  return {
    coastyRunId,
    status: status.status,
    phase,
    awaitingHuman: status.status === "awaiting_human",
    terminal,
    stepsCompleted: status.steps_completed ?? 0,
    creditsCharged: status.credits_charged ?? 0,
    costCents: status.cost_cents ?? 0,
    referenceNumber,
    newSteps,
    newScreenshots,
    errorMessage:
      status.status === "failed" || status.status === "timed_out"
        ? status.error?.message ?? `Run ${status.status}`
        : null,
  };
}

// ---------------------------------------------------------------------------
// Approve / cancel / teardown
// ---------------------------------------------------------------------------

export async function resumeLiveRun(runId: string, note?: string): Promise<void> {
  const coastyRunId = parseCoastyRunId(runId);
  const res = await coastyFetch(`/v1/runs/${coastyRunId}/resume`, {
    method: "POST",
    body: JSON.stringify({
      note: (note ?? "Human approved. Submit the form and report the reference number.").slice(0, 2000),
    }),
  }).catch((e) => {
    throw new Error(`Resume request failed: ${String(e)}`);
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    // 409 = run not in awaiting_human (e.g. already resumed) — not fatal.
    if (res.status !== 409) {
      throw new Error(`Resume failed: ${res.status} ${text.slice(0, 200)}`);
    }
  }
}

export async function cancelLiveRun(runId: string): Promise<void> {
  const coastyRunId = parseCoastyRunId(runId);
  try {
    await coastyFetch(`/v1/runs/${coastyRunId}/cancel`, { method: "POST" });
  } catch {
    // best-effort
  }
}

export async function teardownMachine(machineId: string): Promise<void> {
  try {
    await coastyFetch(`/v1/machines/${machineId}`, { method: "DELETE", timeoutMs: 15000 });
  } catch {
    // best-effort; the 60-minute TTL is the backstop
  }
}

export async function machineIdForRun(runId: string): Promise<string | null> {
  const coastyRunId = parseCoastyRunId(runId);
  try {
    const res = await coastyFetch(`/v1/runs/${coastyRunId}`);
    if (!res.ok) return null;
    const status = (await res.json()) as CoastyRunStatus;
    return status.machine_id ?? null;
  } catch {
    return null;
  }
}

export function parseCoastyRunId(runId: string): string {
  if (!runId.startsWith("live-")) {
    throw new Error(`Not a live run id: ${runId}`);
  }
  return runId.slice("live-".length);
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

// ---------------------------------------------------------------------------
// Audit mirroring — push live Coasty progress into the in-memory run
// registry so /api/run/[id]/audit and /report/[runId] work for live runs.
// ---------------------------------------------------------------------------

export function mirrorSnapshotToRegistry(
  runId: string,
  patientId: string,
  snap: LiveSnapshot,
  registry: {
    createRun: (id: string, patientId: string) => unknown;
    getRun: (id: string) => { steps: AgentStep[] } | undefined;
    appendStep: (id: string, step: Omit<AgentStep, "id" | "ts">) => unknown;
    recordChaos: (id: string, type: ChaosEventType) => unknown;
    completeRun: (id: string, ref: string) => unknown;
  },
): void {
  if (!registry.getRun(runId)) registry.createRun(runId, patientId);
  for (const s of snap.newSteps) {
    const action = s.next_action ?? s.grounded_action ?? `Agent step ${s.step}`;
    const result = s.action_result ?? s.analysis ?? "";
    registry.appendStep(runId, {
      actor: "coasty",
      phase: snap.awaitingHuman ? "awaiting_approval" : snap.phase,
      action: action.slice(0, 240),
      result: result.slice(0, 240),
      detail: s.analysis ? s.analysis.slice(0, 400) : undefined,
    });
  }
  if (snap.awaitingHuman) {
    registry.appendStep(runId, {
      actor: "coasty",
      phase: "awaiting_approval",
      action: "Paused for human approval",
      result: "Submit held pending clinical review",
      detail: "Coasty requested a human before clicking Submit.",
    });
  }
  if (snap.status === "succeeded" && snap.referenceNumber) {
    registry.completeRun(runId, snap.referenceNumber);
  }
  if (snap.status === "failed" || snap.status === "timed_out") {
    registry.appendStep(runId, {
      actor: "coasty",
      phase: "failed",
      action: `Run ${snap.status}`,
      result: snap.errorMessage ?? "No error details",
    });
  }
}
