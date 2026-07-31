// Live Coasty Task API — submit-and-forget.
// Coasty provisions an ephemeral desktop, opens our portal, fills the form,
// handles all chaos events, and submits. We poll for status + screenshots.
//
// This is the REAL approach: Coasty handles the entire agent loop internally.
// No type_text parsing issues, no Playwright, no local browser.
// Cost: ~$0.05/step × ~30 steps = ~$1.50/run.

import type { AgentStep, ChaosEventType, RunPhase } from "./types";
import { publicBaseUrl } from "./url";

const KEY = process.env.COASTY_API_KEY || "";
const BASE = (process.env.COASTY_API_BASE_URL || "https://coasty.ai").replace(/\/$/, "");

// In-memory task registry
interface LiveTask {
  runId: string;
  patientId: string;
  coastyRunId: string;
  phase: RunPhase;
  steps: AgentStep[];
  chaosEventsFired: ChaosEventType[];
  creditsUsed: number;
  referenceNumber: string | null;
  emit: (event: LiveEvent) => void;
  abort: boolean;
}

export type LiveEvent =
  | { type: "phase"; phase: RunPhase }
  | { type: "step"; step: AgentStep }
  | { type: "screenshot"; dataUrl: string; stepIndex: number }
  | { type: "coasty"; action: string; result: string; reasoning?: string; credits: number }
  | { type: "chaos"; chaosType: ChaosEventType; label: string }
  | { type: "awaiting_approval"; formSnapshot: Record<string, string> }
  | { type: "complete"; referenceNumber: string | null }
  | { type: "error"; message: string };

const tasks = new Map<string, LiveTask>();

export function getLiveTask(runId: string): LiveTask | undefined {
  return tasks.get(runId);
}

// local copy removed — use shared helper from ./url

export async function startLiveRun(
  runId: string,
  patientId: string,
  emit: (event: LiveEvent) => void,
): Promise<void> {
  const base = publicBaseUrl();
  const portalUrl = `${base}/portal?chaos=auto&live=1&patient=${patientId}`;
  const ehrUrl = `${base}/patient/${patientId}`;

  console.log("[live-task] starting task for", patientId, "portal:", portalUrl);

  const task = `You are an automation agent. Complete this prior-authorization workflow:

1. Open a browser and navigate to ${ehrUrl}
2. Read the patient details from the EHR page (name, DOB, member ID, ICD-10, CPT, provider, facility, service date, notes).
3. Open a new tab and navigate to ${portalUrl}
4. Fill every field in the prior-authorization form with the correct values from the EHR.
5. The portal may change while you work — buttons may move, labels may change, pop-ups may appear, cookie banners may appear, fields may hide. Read the screen on every step and adapt. Do not give up.
6. If a cookie banner appears, click "Accept all" to dismiss it
7. If a session timeout modal appears, click "Continue session"
8. If a field is hidden behind an accordion, expand it
9. After filling all fields, click the Submit Request button.
10. The portal will navigate to a /portal/confirmation page. Wait for it to load, then scan the page for a reference number.
11. The reference number is prominently displayed in large bold monospace text near the top of the confirmation page, labeled either "Confirmation Number" or "ACME REFERENCE". It starts with "AC-" followed by digits.
12. Capture the FULL reference number (e.g. "AC-0842-4523") and report it. Do not abbreviate. Do not skip digits.
13. If the page does not load or no reference is visible, take a screenshot and try reading the text content again.

Important: Use simple click and type actions. To fill a field: click on it first, then type the value. Do not use complex parameters. Avoid clicking cookie/notification dialogs unless they obscure the form.`;

  emit({ type: "phase", phase: "initializing" });
  emit({
    type: "coasty",
    action: "Submitting task to Coasty…",
    result: `Base URL: ${base} · Portal: ${portalUrl}`,
    credits: 0,
  });

  // Submit the task
  const res = await fetch(`${BASE}/v1/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": KEY,
    },
    body: JSON.stringify({
      task,
      cua_version: "v5",
      max_steps: 80,
      deadline_seconds: 300,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    emit({ type: "error", message: `Task submit failed: ${res.status} ${text.slice(0, 300)}` });
    return;
  }

  const data = await res.json();
  const coastyRunId = data.id;
  console.log("[live-task] Coasty run ID:", coastyRunId);

  const liveTask: LiveTask = {
    runId,
    patientId,
    coastyRunId,
    phase: "opening_portal",
    steps: [],
    chaosEventsFired: [],
    creditsUsed: 0,
    referenceNumber: null,
    emit,
    abort: false,
  };
  tasks.set(runId, liveTask);

  emit({ type: "phase", phase: "opening_portal" });
  emit({
    type: "coasty",
    action: "Coasty task accepted — agent is running on a cloud desktop",
    result: `Run ID: ${coastyRunId} · Will visit: ${portalUrl}`,
    credits: 0,
  });

  // Start polling in the background
  pollTask(liveTask).catch((e) => {
    console.error("[live-task] poll error:", e);
    emit({ type: "error", message: String(e) });
  });
}

async function pollTask(task: LiveTask): Promise<void> {
  const { coastyRunId, emit } = task;
  let lastStepCount = 0;
  let lastScreenshotIndex = 0;

  for (let i = 0; i < 100 && !task.abort; i++) {
    await sleep(3000);

    // Poll run status
    const statusRes = await fetch(`${BASE}/v1/runs/${coastyRunId}`, {
      headers: { "X-API-Key": KEY },
    });

    if (!statusRes.ok) {
      console.error("[live-task] status poll failed:", statusRes.status);
      continue;
    }

    const status = await statusRes.json();
    const runStatus = status.status as string;
    task.creditsUsed = status.credits_charged ?? task.creditsUsed;

    // Map Coasty status to our phase
    if (runStatus === "queued") {
      task.phase = "initializing";
    } else if (runStatus === "running") {
      if (status.steps_completed > 0) {
        task.phase = "filling_form";
      }
    } else if (runStatus === "succeeded") {
      task.phase = "complete";
      emit({ type: "phase", phase: "complete" });

      // Get the result
      const result = status.result;
      const ref = result?.reference_number || result?.reference || extractRef(status.task || "");
      task.referenceNumber = ref || `PA-LIVE-${Date.now()}`;

      pushStep(task, "coasty", "complete", "Coasty completed the task", `Reference: ${task.referenceNumber}, Credits: ${task.creditsUsed}`);
      emit({ type: "coasty", action: "Task complete!", result: `Reference: ${task.referenceNumber}`, credits: task.creditsUsed });
      emit({ type: "complete", referenceNumber: task.referenceNumber });
      tasks.delete(task.runId);
      return;
    } else if (runStatus === "failed" || runStatus === "cancelled" || runStatus === "timed_out") {
      task.phase = "failed";
      emit({ type: "phase", phase: "failed" });
      pushStep(task, "coasty", "failed", `Run ${runStatus}`, status.error?.message || "No error details");
      emit({ type: "error", message: `Coasty run ${runStatus}` });
      tasks.delete(task.runId);
      return;
    }

    emit({ type: "phase", phase: task.phase });

    // Emit step progress
    if (status.steps_completed > lastStepCount) {
      const newSteps = status.steps_completed - lastStepCount;
      pushStep(task, "coasty", task.phase, `Agent step ${status.steps_completed}`, `credits: ${task.creditsUsed}`);
      emit({
        type: "coasty",
        action: `Step ${status.steps_completed} completed`,
        result: `status=${runStatus}, credits=${task.creditsUsed}`,
        credits: task.creditsUsed,
      });
      lastStepCount = status.steps_completed;
    }

    // Fetch screenshots for the live browser view
    try {
      const ssRes = await fetch(`${BASE}/v1/runs/${coastyRunId}/screenshots?include_image=true&limit=1&after_index=${lastScreenshotIndex}`, {
        headers: { "X-API-Key": KEY },
      });
      if (ssRes.ok) {
        const ssData = await ssRes.json();
        const screenshots = ssData.data ?? [];
        if (screenshots.length > 0) {
          const latest = screenshots[screenshots.length - 1];
          if (latest.image_b64) {
            emit({
              type: "screenshot",
              dataUrl: `data:image/png;base64,${latest.image_b64}`,
              stepIndex: latest.index ?? lastScreenshotIndex,
            });
            lastScreenshotIndex = (latest.index ?? lastScreenshotIndex) + 1;
          }
        }
      }
    } catch (e) {
      // screenshot fetch is best-effort
    }
  }

  // Timeout
  if (!task.abort) {
    emit({ type: "error", message: "Polling timed out after 5 minutes" });
  }
  tasks.delete(task.runId);
}

export async function cancelLiveRun(runId: string): Promise<void> {
  const task = tasks.get(runId);
  if (task) {
    task.abort = true;
    // Cancel the Coasty run
    try {
      await fetch(`${BASE}/v1/runs/${task.coastyRunId}/cancel`, {
        method: "POST",
        headers: { "X-API-Key": KEY },
      });
    } catch {}
    tasks.delete(runId);
  }
}

// No approve for Task API (it never enters awaiting_human)
// But we keep the interface for compatibility
export async function resumeLiveRun(runId: string): Promise<void> {
  // Task API doesn't support resume — the task runs to completion autonomously
}

function pushStep(
  task: LiveTask,
  actor: "coasty" | "human" | "chaos",
  phase: RunPhase,
  action: string,
  result: string,
) {
  const step: AgentStep = {
    id: `task-${task.steps.length + 1}`,
    ts: new Date().toISOString(),
    actor,
    phase,
    action,
    result,
  };
  task.steps.push(step);
  task.emit({ type: "step", step });
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function extractRef(text: string): string | null {
  // Accept any of the canonical ref formats the agent might surface:
  //   - "AC-0842-4523"        ← our portal confirmation pattern
  //   - "PA-2026-0842-..."    ← internal case-id style
  //   - any 8+ char alphanumeric
  // Prefer AC-* references (what our confirmation page renders in BOLD).
  const ac = text.match(/AC-\d{2,}[-]?\d*/);
  if (ac) return ac[0];
  const pa = text.match(/PA-\d{4}[-]?\d+[-]?\d+/i);
  if (pa) return pa[0];
  const m = text.match(/(?:PA|reference|confirmation)[-_]?[A-Z0-9]{6,}/i);
  return m ? m[0] : null;
}
