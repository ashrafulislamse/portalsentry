import type { RunState, AgentStep, RunPhase, ChaosEventType } from "./types";

// Server-side in-memory run registry.
// For the demo this is a single-process store (fine for local dev + a single
// Vercel instance). A real deployment would use Redis or a DB.
// The client-side sim path (Mission Control) is the primary demo driver;
// these routes exist to support the live Coasty API mode and to make the
// platform look like a real product.

type RunMap = Map<string, RunState>;

const globalForRuns = globalThis as unknown as { __coastyRuns?: RunMap };
const runs: RunMap = globalForRuns.__coastyRuns ?? new Map();
if (!globalForRuns.__coastyRuns) globalForRuns.__coastyRuns = runs;

export function getRun(id: string): RunState | undefined {
  return runs.get(id);
}

export function createRun(id: string, patientId: string): RunState {
  const run: RunState = {
    id,
    patientId,
    phase: "initializing",
    startedAt: new Date().toISOString(),
    completedAt: null,
    steps: [],
    chaosEventsFired: [],
    stepsUsed: 0,
    stepsBudget: 2000,
    referenceNumber: null,
    approvedBy: null,
    approvedAt: null,
    formSnapshot: null,
  };
  runs.set(id, run);
  return run;
}

export function appendStep(
  id: string,
  step: Omit<AgentStep, "id" | "ts">,
): RunState | undefined {
  const run = runs.get(id);
  if (!run) return;
  const next: RunState = {
    ...run,
    phase: step.phase,
    stepsUsed: run.stepsUsed + 1,
    steps: [
      ...run.steps,
      { ...step, id: `s-${run.steps.length + 1}`, ts: new Date().toISOString() },
    ],
  };
  runs.set(id, next);
  return next;
}

export function setPhase(id: string, phase: RunPhase): RunState | undefined {
  const run = runs.get(id);
  if (!run) return;
  const next = { ...run, phase };
  runs.set(id, next);
  return next;
}

export function recordChaos(id: string, type: ChaosEventType): RunState | undefined {
  const run = runs.get(id);
  if (!run) return;
  if (run.chaosEventsFired.includes(type)) return run;
  const next = { ...run, chaosEventsFired: [...run.chaosEventsFired, type] };
  runs.set(id, next);
  return next;
}

export function approveRun(id: string, by: string): RunState | undefined {
  const run = runs.get(id);
  if (!run) return;
  const next: RunState = {
    ...run,
    phase: "submitting",
    approvedBy: by,
    approvedAt: new Date().toISOString(),
  };
  runs.set(id, next);
  return next;
}

export function completeRun(id: string, ref: string): RunState | undefined {
  const run = runs.get(id);
  if (!run) return;
  const next: RunState = {
    ...run,
    phase: "complete",
    completedAt: new Date().toISOString(),
    referenceNumber: ref,
  };
  runs.set(id, next);
  return next;
}

export function latestRunId(): string | undefined {
  let latest: { id: string; ts: string } | null = null;
  for (const [id, run] of runs) {
    const ts = run.startedAt ?? "";
    if (!latest || ts > latest.ts) latest = { id, ts };
  }
  return latest?.id;
}
