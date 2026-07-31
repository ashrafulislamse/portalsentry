"use client";

import { useCallback, useEffect, useRef } from "react";
import { useRunStore } from "@/lib/store";
import { buildSimPlan, buildSimSubmitPlan, launchCoastyTask } from "@/lib/coasty";
import { getPatient, portalFieldsFor } from "@/lib/data";
import type { SimStep } from "@/lib/coasty";
import type { RunPhase } from "@/lib/types";
import { publicBaseUrl } from "@/lib/coasty";

// Plays a sim plan into the Zustand run store on the choreographed timeline.
// Each step has a delayMs relative to the previous step.
// In sim mode, we also generate mock "screenshots" per phase so the live
// browser view shows something meaningful instead of just a spinner.

function mockScreenshotUrl(phase: RunPhase, patientId: string): string {
  // In sim mode, we show the actual app pages as the "browser view"
  // via an iframe. This gives the viewer a real visual of what
  // Coasty would be seeing at each phase of the workflow.
  const baseUrl = publicBaseUrl();
  
  switch (phase) {
    case "initializing":
      return `${baseUrl}/patient/${patientId}`;
    case "reading_ehr":
      return `${baseUrl}/patient/${patientId}`;
    case "opening_portal":
    case "filling_form":
    case "chaos_hit":
    case "adapting":
    case "awaiting_approval":
    case "submitting":
      return `${baseUrl}/portal?patient=${patientId}&chaos=auto&live=1`;
    case "complete":
      return `${baseUrl}/portal?patient=${patientId}&chaos=auto&live=1&confirm=1`;
    default:
      return `${baseUrl}/patient/${patientId}`;
  }
}

export function useSimRunner() {
  const store = useRunStore();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const running = useRef(false);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const playPlan = useCallback(
    (plan: SimStep[], patientId: string, onDone?: () => void) => {
      let elapsed = 0;
      for (const step of plan) {
        elapsed += step.delayMs;
        const t = setTimeout(() => {
          store.pushStep({
            actor: step.actor,
            phase: step.phase,
            action: step.action,
            result: step.result,
            detail: step.detail,
          });
          if (step.chaosType) store.recordChaos(step.chaosType);
          
          // Update the mock screenshot based on the phase
          const screenshotUrl = mockScreenshotUrl(step.phase, patientId);
          store.setScreenshot(screenshotUrl);
        }, elapsed);
        timers.current.push(t);
      }
      // onDone callback after the last step
      if (onDone) {
        const doneT = setTimeout(onDone, elapsed + 200);
        timers.current.push(doneT);
      }
    },
    [store],
  );

  const launch = useCallback(
    async (patientId: string) => {
      const patient = getPatient(patientId);
      if (!patient || running.current) return;
      running.current = true;
      clearTimers();
      store.reset(patientId);
      store.startRun(`sim-${Date.now()}`, patientId);

      // Set initial screenshot to the EHR page
      const baseUrl = publicBaseUrl();
      store.setScreenshot(`${baseUrl}/patient/${patientId}`);

      // snapshot the form so the approval gate can show it
      const fields = portalFieldsFor(patient);
      store.setFormSnapshot(Object.fromEntries(fields.map((f) => [f.key, f.value])));

      try {
        await launchCoastyTask(patient); // no-op in sim mode, real call in live mode
      } catch {
        // fall back to sim even if live launch fails
      }

      const plan = buildSimPlan(patient);
      playPlan(plan, patientId);
    },
    [clearTimers, playPlan, store],
  );

  const approve = useCallback(
    (patientId: string, approver: string) => {
      const patient = getPatient(patientId);
      if (!patient) return;
      store.approve(approver);
      const submitPlan = buildSimSubmitPlan(patient);
      // capture reference from the last step's result
      playPlan(submitPlan, patientId, () => {
        const ref = extractRef(submitPlan);
        if (ref) store.complete(ref);
        running.current = false;
      });
    },
    [playPlan, store],
  );

  const reset = useCallback(() => {
    clearTimers();
    running.current = false;
    useRunStore.setState((s) => ({
      run: s.run ? { ...s.run, phase: "idle" } : null,
      latestScreenshot: null,
    }));
  }, [clearTimers]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  return { launch, approve, reset, playPlan };
}

function extractRef(plan: SimStep[]): string | null {
  for (const step of plan) {
    const m = step.result.match(/Reference number captured:\s*(\S+)/);
    if (m) return m[1];
  }
  return null;
}
