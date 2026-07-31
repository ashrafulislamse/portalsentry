"use client";

import { useRunStore } from "@/lib/store";
import type { RunPhase, ChaosEventType } from "@/lib/types";
import { useSimRunner } from "@/lib/use-sim-runner";
import { coastyModePublic } from "@/lib/coasty";

// Window augmentation for live stream handles
declare global {
  interface Window {
    __liveES?: EventSource;
    __liveRunId?: string;
  }
}

interface LiveEvent {
  type: string;
  phase?: RunPhase;
  step?: Parameters<ReturnType<typeof useRunStore.getState>["pushStep"]>[0] & { id?: string; ts?: string };
  dataUrl?: string;
  action?: string;
  result?: string;
  reasoning?: string;
  chaosType?: ChaosEventType;
  label?: string;
  referenceNumber?: string;
  message?: string;
}

// Connects to the live Coasty Task SSE stream and populates the Zustand store.
// Falls back to sim mode when no COASTY_API_KEY is configured.
export function useLiveStream() {
  const store = useRunStore();
  const sim = useSimRunner();

  function startLive(patientId: string) {
    if (coastyModePublic === "sim") {
      sim.launch(patientId);
      return;
    }

    store.reset(patientId);
    store.startRun(`task-${Date.now()}`, patientId);

    const es = new EventSource(`/api/run/live-stream?patient=${patientId}`);

    es.onmessage = (ev) => {
      try {
        handleEvent(JSON.parse(ev.data) as LiveEvent);
      } catch {}
    };

    es.onerror = () => {
      es.close();
    };

    window.__liveES = es;
    window.__liveRunId = `task-${Date.now()}`;
  }

  function handleEvent(event: LiveEvent) {
    switch (event.type) {
      case "phase":
        store.setPhase(event.phase as RunPhase);
        break;
      case "step":
        store.pushStep(event.step as never);
        break;
      case "screenshot":
        store.setScreenshot(event.dataUrl as string);
        break;
      case "coasty":
        store.pushStep({
          actor: "coasty",
          phase: useRunStore.getState().run?.phase ?? "filling_form",
          action: event.action as string,
          result: event.result as string,
          detail: event.reasoning,
        });
        break;
      case "chaos":
        store.recordChaos(event.chaosType as ChaosEventType);
        store.pushStep({
          actor: "chaos",
          phase: "chaos_hit",
          action: `Chaos event: ${event.label}`,
          result: event.label as string,
        });
        break;
      case "complete":
        store.complete(event.referenceNumber ?? "PA-LIVE-REF");
        break;
      case "error":
        store.fail(event.message as string);
        break;
    }
  }

  function approveLive(approver: string) {
    if (coastyModePublic === "sim") {
      const run = useRunStore.getState().run;
      if (run) sim.approve(run.patientId, approver);
      return;
    }
    // Task API runs autonomously — no approval needed.
    // But we record the approval for the audit trail.
    store.approve(approver);
  }

  function stopLive() {
    if (coastyModePublic === "sim") {
      sim.reset();
      return;
    }

    window.__liveES?.close();

    // Cancel the server-side run
    const runId = window.__liveRunId;
    if (runId) {
      fetch(`/api/run/cancel?runId=${runId}`, { method: "POST" }).catch(() => {});
    }

    store.fail("Run cancelled by operator");
  }

  return { startLive, approveLive, stopLive, cancelLive: stopLive };
}
