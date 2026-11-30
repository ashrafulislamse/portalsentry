// Self-hosted VPS runner integration — the OSS alternative provider.
//
// The runner is a small FastAPI service (browser-use 0.13.x + headful
// Chromium under Xvfb) that exposes the same Coasty-shaped lifecycle the
// live provider uses:
//
//   1. POST /runs                — start a prior-auth mission (mode: priorauth).
//   2. GET  /runs/{id}           — poll status + timeline (per-step reasoning).
//   3. GET  /runs/{id}/screenshot — latest base64 frame (index = steps).
//   4. POST /runs/{id}/resume    — human approval → agent clicks Submit.
//   5. DELETE /runs/{id}         — cancel + teardown.
//
// The human-approval gate is enforced inside the runner's agent prompt: the
// agent must emit the exact phrase "await human approval" before Submit, and
// the runner pauses the run until /resume is called.
//
// Our public runId embeds the runner run id (`vps-<runner_run_id>`) so the
// status/approve/cancel routes stay stateless — same trick as live runs.
//
// Cost: $0 per run on your own VPS — only the LLM tokens (Fireworks).

import type { Patient, RunPhase, ChaosEventType, AgentStep } from "./types";
import { publicBaseUrl } from "./url";
import { extractReference, type LiveSnapshot } from "./live-run";

const RUNNER_URL = (process.env.VPS_RUNNER_URL || "").replace(/\/$/, "");
const RUNNER_KEY = process.env.VPS_RUNNER_KEY || "";

export const vpsModeEnabled = Boolean(RUNNER_URL && RUNNER_KEY);

// Optional: app base URL as reachable FROM the runner's network. Only needed
// when the app and runner share a host and the public URL is not reachable
// from inside it. Unset → the public production URL is used.
const VPS_APP_URL = (process.env.VPS_APP_URL || "").replace(/\/$/, "");

function headers(): Record<string, string> {
  return { "X-Runner-Key": RUNNER_KEY, "Content-Type": "application/json" };
}

async function runnerFetch(
  path: string,
  init?: RequestInit & { timeoutMs?: number },
): Promise<Response> {
  const { timeoutMs = 20000, ...rest } = init ?? {};
  return fetch(`${RUNNER_URL}${path}`, {
    ...rest,
    headers: headers(),
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });
}

// ---------------------------------------------------------------------------
// Run lifecycle
// ---------------------------------------------------------------------------

export interface VpsStartResult {
  runId: string;
  runnerRunId: string;
}

export async function startVpsRun(patient: Patient): Promise<VpsStartResult> {
  if (!vpsModeEnabled) {
    throw new Error("VPS_RUNNER_URL/VPS_RUNNER_KEY are not set — vps mode disabled");
  }

  // When the runner and the app share a host, prefer the runner-reachable
  // address; the public URL remains the default (it is globally reachable).
  const base = (VPS_APP_URL || publicBaseUrl()).replace(/\/$/, "");

  const res = await runnerFetch("/runs", {
    method: "POST",
    body: JSON.stringify({
      mode: "priorauth",
      ehrUrl: `${base}/patient/${patient.id}`,
      portalUrl: `${base}/portal?chaos=auto&live=1&patient=${patient.id}`,
      patientName: `${patient.firstName} ${patient.lastName}`,
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    if (res.status === 429) {
      throw new Error("VPS runner is busy (MAX_CONCURRENT=1) — try again shortly");
    }
    throw new Error(`Runner start failed: ${res.status} ${text.slice(0, 300)}`);
  }
  const data = (await res.json()) as { runId: string; status?: string };
  return { runId: `vps-${data.runId}`, runnerRunId: data.runId };
}

// ---------------------------------------------------------------------------
// Polling snapshot — stateless; same LiveSnapshot contract as the live
// provider so the status route and audit mirroring stay uniform.
// ---------------------------------------------------------------------------

// Raw shapes for the subset of the runner API we consume.
interface RunnerTimelineEntry {
  step: number;
  label?: string;
  action?: string;
  reasoning?: string;
}

interface RunnerStatus {
  runId: string;
  status: string;
  mode?: string;
  stepsCompleted?: number;
  timeline?: RunnerTimelineEntry[];
  awaitingHuman?: boolean;
  awaitingHumanReason?: string | null;
  result?: { passed?: boolean; status?: string; summary?: string } | null;
  error?: string | null;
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

export function parseVpsRunId(runId: string): string {
  if (!runId.startsWith("vps-")) {
    throw new Error(`Not a vps run id: ${runId}`);
  }
  return runId.slice("vps-".length);
}

export async function getVpsSnapshot(
  runId: string,
  afterStep = 0,
  afterIndex = 0,
): Promise<LiveSnapshot> {
  const runnerRunId = parseVpsRunId(runId);

  const res = await runnerFetch(`/runs/${runnerRunId}`);
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    if (res.status === 404) {
      throw new Error(`Runner run ${runnerRunId} not found (runner restarted?)`);
    }
    throw new Error(`Runner status poll failed: ${res.status} ${text.slice(0, 200)}`);
  }
  const status = (await res.json()) as RunnerStatus;
  const phase = phaseForStatus(status.status, status.stepsCompleted ?? 0);
  const terminal = ["succeeded", "failed", "stopped"].includes(status.status);

  // New timeline entries since the client's cursor. The runner's entries are
  // {step, label, action, reasoning} — shaped here into the same
  // CoastyLogStep contract the UI already renders.
  const newSteps = (status.timeline ?? [])
    .filter((e) => e.step > afterStep)
    .map((e) => ({
      step: e.step,
      next_action: (e.action || e.label || `Agent step ${e.step}`).slice(0, 240),
      grounded_action: e.action ? e.action.slice(0, 240) : null,
      action_result: e.reasoning ? e.reasoning.slice(0, 400) : null,
      analysis: e.reasoning ? e.reasoning.slice(0, 400) : null,
    }));

  // Latest frame the agent saw. The runner returns the full data URL; the
  // index equals the step count, which doubles as the client cursor.
  const newScreenshots: { index: number; image_b64: string }[] = [];
  try {
    const ssRes = await runnerFetch(`/runs/${runnerRunId}/screenshot`);
    if (ssRes.ok) {
      const ss = (await ssRes.json()) as {
        screenshot?: { src?: string; index?: number } | null;
      };
      const frame = ss.screenshot;
      if (frame?.src && (frame.index ?? 0) > afterIndex) {
        newScreenshots.push({ index: frame.index ?? 0, image_b64: frame.src });
      }
    }
  } catch {
    // screenshots are best-effort
  }

  // The runner's agent prompt guarantees the final answer ends with
  // "Reference number captured: <ref>" — "NONE" means submission failed.
  let referenceNumber: string | null = null;
  if (status.status === "succeeded") {
    const summary = status.result?.summary ?? "";
    const m = summary.match(/Reference number captured:\s*(\S+)/i);
    const ref = m?.[1];
    if (ref && ref.toUpperCase() !== "NONE") {
      referenceNumber = ref;
    } else {
      referenceNumber = extractReference(summary);
    }
  }

  return {
    coastyRunId: runnerRunId,
    status: status.status,
    phase,
    awaitingHuman: Boolean(status.awaitingHuman),
    terminal,
    stepsCompleted: status.stepsCompleted ?? 0,
    creditsCharged: 0,
    costCents: 0,
    referenceNumber,
    newSteps,
    newScreenshots,
    errorMessage:
      status.status === "failed" || status.status === "stopped"
        ? status.error ?? status.result?.summary?.slice(0, 200) ?? `Run ${status.status}`
        : null,
  };
}

// ---------------------------------------------------------------------------
// Approve / cancel
// ---------------------------------------------------------------------------

export async function resumeVpsRun(runId: string): Promise<void> {
  const runnerRunId = parseVpsRunId(runId);
  const res = await runnerFetch(`/runs/${runnerRunId}/resume`, { method: "POST" }).catch((e) => {
    throw new Error(`Resume request failed: ${String(e)}`);
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Resume failed: ${res.status} ${text.slice(0, 200)}`);
  }
}

export async function cancelVpsRun(runId: string): Promise<void> {
  const runnerRunId = parseVpsRunId(runId);
  try {
    await runnerFetch(`/runs/${runnerRunId}`, { method: "DELETE", timeoutMs: 15000 });
  } catch {
    // best-effort — the runner's MAX_STEPS/deadline is the backstop
  }
}

// ---------------------------------------------------------------------------
// Audit mirroring — push runner progress into the in-memory run registry so
// /api/run/[id]/audit and /report/[runId] work for vps runs. Same contract as
// the live mirror, but deduped: polls fire every 3s while the run sits in one
// state (typically awaiting_human), and appendStep does not dedupe.
// ---------------------------------------------------------------------------

const PAUSE_STEP_ACTION = "Paused for human approval";

export function mirrorVpsSnapshotToRegistry(
  runId: string,
  patientId: string,
  snap: LiveSnapshot,
  registry: {
    createRun: (id: string, patientId: string) => unknown;
    getRun: (id: string) => { steps: AgentStep[]; phase: RunPhase; completedAt: string | null } | undefined;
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
  const current = registry.getRun(runId);
  const lastAction = current?.steps[current.steps.length - 1]?.action;
  if (snap.awaitingHuman && lastAction !== PAUSE_STEP_ACTION) {
    registry.appendStep(runId, {
      actor: "coasty",
      phase: "awaiting_approval",
      action: PAUSE_STEP_ACTION,
      result: "Submit held pending clinical review",
      detail: "The browser-use agent requested a human before clicking Submit.",
    });
  }
  if (snap.status === "succeeded" && snap.referenceNumber && !current?.completedAt) {
    registry.completeRun(runId, snap.referenceNumber);
  }
  if ((snap.status === "failed" || snap.status === "stopped") && current?.phase !== "failed") {
    registry.appendStep(runId, {
      actor: "coasty",
      phase: "failed",
      action: `Run ${snap.status}`,
      result: snap.errorMessage ?? "No error details",
    });
  }
}
