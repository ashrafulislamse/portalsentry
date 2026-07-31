"use client";

import { create } from "zustand";
import type { AgentStep, RunPhase, RunState, ChaosEventType } from "@/lib/types";

// In-memory run store. Single active run at a time (the demo is single-patient).
// The backend API routes are the source of truth for a real Coasty run, but for
// the demo experience we keep a live client store so Mission Control streams
// without polling round-trips. The /api/run/* routes also mutate this store
// so the server-driven path and the sim path share one state.

interface RunStoreState {
  run: RunState | null;
  // transient UI flags
  launching: boolean;
  latestScreenshot: string | null;
  // actions
  reset: (patientId: string) => void;
  startRun: (runId: string, patientId: string) => void;
  pushStep: (step: Omit<AgentStep, "id" | "ts">) => void;
  setPhase: (phase: RunPhase) => void;
  recordChaos: (type: ChaosEventType) => void;
  incrementSteps: (by?: number) => void;
  setFormSnapshot: (snap: Record<string, string>) => void;
  setScreenshot: (dataUrl: string) => void;
  approve: (by: string) => void;
  complete: (referenceNumber: string) => void;
  fail: (reason: string) => void;
}

let stepCounter = 0;
function newStepId() {
  stepCounter += 1;
  return `step-${stepCounter}`;
}

export const useRunStore = create<RunStoreState>((set) => ({
  run: null,
  launching: false,
  latestScreenshot: null,

  reset: (patientId) =>
    set({
      run: {
        id: `pending-${Date.now()}`,
        patientId,
        phase: "idle",
        startedAt: null,
        completedAt: null,
        steps: [],
        chaosEventsFired: [],
        stepsUsed: 0,
        stepsBudget: 2000,
        referenceNumber: null,
        approvedBy: null,
        approvedAt: null,
        formSnapshot: null,
      },
      launching: false,
    }),

  startRun: (runId, patientId) =>
    set((s) => ({
      launching: false,
      run: {
        ...(s.run ?? {
          id: runId,
          patientId,
          phase: "idle",
          startedAt: null,
          completedAt: null,
          steps: [],
          chaosEventsFired: [],
          stepsUsed: 0,
          stepsBudget: 2000,
          referenceNumber: null,
          approvedBy: null,
          approvedAt: null,
          formSnapshot: null,
        }),
        id: runId,
        patientId,
        phase: "initializing",
        startedAt: new Date().toISOString(),
      },
    })),

  pushStep: (step) =>
    set((s) =>
      s.run
        ? {
            run: {
              ...s.run,
              phase: step.phase,
              stepsUsed: s.run.stepsUsed + 1,
              steps: [
                ...s.run.steps,
                { ...step, id: newStepId(), ts: new Date().toISOString() },
              ],
            },
          }
        : {},
    ),

  setPhase: (phase) =>
    set((s) => (s.run ? { run: { ...s.run, phase } } : {})),

  recordChaos: (type) =>
    set((s) =>
      s.run && !s.run.chaosEventsFired.includes(type)
        ? { run: { ...s.run, chaosEventsFired: [...s.run.chaosEventsFired, type] } }
        : {},
    ),

  incrementSteps: (by = 1) =>
    set((s) => (s.run ? { run: { ...s.run, stepsUsed: s.run.stepsUsed + by } } : {})),

  setFormSnapshot: (snap) =>
    set((s) => (s.run ? { run: { ...s.run, formSnapshot: snap } } : {})),

  setScreenshot: (dataUrl) =>
    set({ latestScreenshot: dataUrl }),

  approve: (by) =>
    set((s) =>
      s.run
        ? {
            run: {
              ...s.run,
              phase: "submitting",
              approvedBy: by,
              approvedAt: new Date().toISOString(),
            },
          }
        : {},
    ),

  complete: (referenceNumber) =>
    set((s) =>
      s.run
        ? {
            run: {
              ...s.run,
              phase: "complete",
              completedAt: new Date().toISOString(),
              referenceNumber,
            },
          }
        : {},
    ),

  fail: (reason) =>
    set((s) =>
      s.run
        ? {
            run: {
              ...s.run,
              phase: "failed",
              completedAt: new Date().toISOString(),
              steps: [
                ...s.run.steps,
                {
                  id: newStepId(),
                  ts: new Date().toISOString(),
                  actor: "coasty",
                  phase: "failed",
                  action: "Run failed",
                  result: reason,
                },
              ],
            },
          }
        : {},
    ),
}));
