"use client";

import { useRunStore } from "@/lib/store";
import type { RunPhase } from "@/lib/types";
import { useSimRunner } from "@/lib/use-sim-runner";
import { coastyModePublic } from "@/lib/coasty";
import { getPatient, portalFieldsFor } from "@/lib/data";

// Window augmentation for poll handles
declare global {
  interface Window {
    __livePoll?: ReturnType<typeof setInterval>;
    __liveRunId?: string;
  }
}

// Snapshot returned by GET /api/run/[id]/status for live runs.
interface LiveStatusSnapshot {
  id: string;
  mode: "vps" | "live" | "test" | "sim";
  coastyRunId?: string;
  status?: string;
  phase?: RunPhase;
  awaitingHuman?: boolean;
  terminal?: boolean;
  stepsUsed?: number;
  stepsBudget?: number;
  creditsCharged?: number;
  costCents?: number;
  referenceNumber?: string | null;
  newSteps?: CoastyLogStep[];
  newScreenshots?: { index: number; image_b64: string }[];
  errorMessage?: string | null;
  error?: string;
}

interface CoastyLogStep {
  step: number;
  analysis?: string | null;
  next_action?: string | null;
  grounded_action?: string | null;
  action_result?: string | null;
}

// Drives a run from Mission Control. In sim mode the choreographed plan plays
// client-side (use-sim-runner). In live mode we:
//   1. POST /api/run/start → provisions the Coasty desktop + starts the run.
//   2. Poll GET /api/run/[id]/status every 3s with client-side cursors
//      (after_step / after_index) — stateless, works on Vercel.
//   3. Approval: POST /api/run/[id]/approve → resumes the paused Coasty run.
export function useLiveStream() {
  const store = useRunStore();
  const sim = useSimRunner();

  function stopPolling() {
    if (window.__livePoll) {
      clearInterval(window.__livePoll);
      window.__livePoll = undefined;
    }
  }

  async function startLive(patientId: string) {
    if (coastyModePublic === "sim") {
      sim.launch(patientId);
      return;
    }

    stopPolling();
    store.reset(patientId);

    // Seed the form snapshot from the EHR so the approval gate has data to
    // show before the agent's own screenshot arrives.
    const patient = getPatient(patientId);
    if (patient) {
      store.setFormSnapshot(
        Object.fromEntries(portalFieldsFor(patient).map((f) => [f.key, f.value])),
      );
    }

    store.startRun(`live-launching`, patientId);
    store.setPhase("initializing");
    store.pushStep({
      actor: "coasty",
      phase: "initializing",
      action: coastyModePublic === "vps"
        ? "Connecting to self-hosted VPS runner…"
        : "Provisioning Coasty cloud desktop…",
      result: coastyModePublic === "vps"
        ? "Dispatching the prior-auth mission to the browser-use agent"
        : "Requesting a managed Linux VM from the Coasty API",
      detail: coastyModePublic === "vps"
        ? "POST /runs (mode: priorauth) → browser-use + Chromium under Xvfb."
        : "POST /v1/machines → poll until running → POST /v1/runs.",
    });

    let runId: string;
    try {
      const res = await fetch("/api/run/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `Start failed: ${res.status}`);
      runId = data.runId as string;

      // Server couldn't reach the provider and fell back to the choreographed
      // sim so the demo keeps working. Say so, honestly, in the stream.
      if (data.fallback) {
        store.pushStep({
          actor: "system",
          phase: "initializing",
          action: "Agent runner unavailable — running sim fallback",
          result: (data.fallbackReason ?? "Live start failed").slice(0, 200),
          detail: "Same UI, same contract; will retry the real runner next launch.",
        });
      }
    } catch (e) {
      store.fail(e instanceof Error ? e.message : "Live run failed to start");
      return;
    }

    // Sim fallback: the choreographed plan plays server-side on the same
    // registry — hand over to a poller that mirrors registry steps into the
    // store, instead of the live cursor loop.
    if (runId.startsWith("sim-")) {
      window.__liveRunId = runId;
      store.startRun(runId, patientId);
      let seenSteps = 0;
      const finish = setInterval(() => {
        void (async () => {
          try {
            const res = await fetch(`/api/run/${runId}/status`);
            const snap = await res.json();
            if (!res.ok) return;
            for (const s of (snap.steps ?? []).slice(seenSteps)) {
              store.pushStep({
                actor: s.actor,
                phase: s.phase,
                action: s.action,
                result: s.result ?? "Done",
                detail: s.detail,
              });
            }
            seenSteps = (snap.steps ?? []).length;
            if (snap.status === "awaiting_approval") store.setPhase("awaiting_approval");
            if (snap.status === "complete") {
              clearInterval(finish);
              store.complete(snap.referenceNumber ?? "AC-UNKNOWN");
            }
            if (snap.status === "failed") {
              clearInterval(finish);
              store.fail(snap.errorMessage ?? "Run failed");
            }
          } catch {
            /* keep polling */
          }
        })();
      }, 1000);
      window.__livePoll = finish;
      return;
    }

    window.__liveRunId = runId;
    store.startRun(runId, patientId);

    let lastStep = 0;
    let lastFrameIndex = 0;

    const poll = async () => {
      try {
        const res = await fetch(
          `/api/run/${runId}/status?patient=${patientId}&after_step=${lastStep}&after_index=${lastFrameIndex}`,
        );
        const snap = (await res.json()) as LiveStatusSnapshot;
        if (!res.ok) throw new Error(snap.error ?? `Status failed: ${res.status}`);

        // New agent steps → action stream + audit trail
        for (const s of snap.newSteps ?? []) {
          lastStep = Math.max(lastStep, s.step);
          const action = s.next_action ?? s.grounded_action ?? `Agent step ${s.step}`;
          store.pushStep({
            actor: "coasty",
            phase: snap.awaitingHuman ? "awaiting_approval" : snap.phase ?? "filling_form",
            action: action.slice(0, 240),
            result: (s.action_result ?? s.analysis ?? "").slice(0, 240) || "Done",
            detail: s.analysis ? s.analysis.slice(0, 400) : undefined,
          });
        }

        // Latest screenshot frame → live browser view. Coasty ships raw
        // base64 (PNG); the VPS runner ships a full data: URL (JPEG).
        for (const frame of snap.newScreenshots ?? []) {
          lastFrameIndex = Math.max(lastFrameIndex, frame.index);
          store.setScreenshot(
            frame.image_b64.startsWith("data:")
              ? frame.image_b64
              : `data:image/png;base64,${frame.image_b64}`,
          );
        }

        if (snap.awaitingHuman) {
          store.setPhase("awaiting_approval");
        } else if (snap.phase) {
          store.setPhase(snap.phase);
        }

        if (snap.terminal) {
          stopPolling();
          if (snap.status === "succeeded") {
            store.complete(snap.referenceNumber ?? "AC-UNKNOWN");
          } else {
            store.fail(snap.errorMessage ?? `Run ${snap.status}`);
          }
        }
      } catch {
        // transient network/serverless hiccup — keep polling; the run has a
        // hard deadline server-side and the UI stays consistent.
      }
    };

    void poll();
    window.__livePoll = setInterval(poll, 3000);
  }

  function approveLive(approver: string) {
    if (coastyModePublic === "sim") {
      const run = useRunStore.getState().run;
      if (run) sim.approve(run.patientId, approver);
      return;
    }
    store.approve(approver);
    const runId = window.__liveRunId;
    if (runId) {
      fetch(`/api/run/${runId}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approver }),
      }).catch(() => {});
    }
  }

  function stopLive() {
    if (coastyModePublic === "sim") {
      sim.reset();
      return;
    }

    stopPolling();

    // Cancel the server-side Coasty run + tear down the machine
    const runId = window.__liveRunId;
    if (runId) {
      fetch(`/api/run/cancel?runId=${runId}`, { method: "POST" }).catch(() => {});
    }

    store.fail("Run cancelled by operator");
  }

  return { startLive, approveLive, stopLive, cancelLive: stopLive };
}
