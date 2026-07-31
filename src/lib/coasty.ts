import type { Patient, PortalField, RunPhase, AgentStep, ChaosEventType } from "./types";
import { portalFieldsFor, CHAOS_EVENTS } from "./data";
import { publicBaseUrl } from "./url";

// Server-side Coasty mode detection. This is the source of truth on the
// server. The client gets the matching value passed down as a prop or via
// the NEXT_PUBLIC_COASTY_MODE env var set during build.
//
// Two modes:
//   1. LIVE  — COASTY_API_KEY is set; calls the real Coasty API.
//   2. SIM   — choreographed simulation that replays the exact demo narrative.
//
// This is the demo's safety net: when COASTY_API_KEY is missing or the live
// API is unreachable, the sim produces the same stream of AgentSteps a real
// run would, including every chaos recovery.

const COASTY_BASE = process.env.COASTY_API_BASE_URL ?? "https://api.coasty.ai";
const COASTY_KEY = process.env.COASTY_API_KEY ?? "";

export const coastyMode: "live" | "sim" = COASTY_KEY ? "live" : "sim";

/**
 * Public variant of coastyMode for client code. We package the resolved
 * value into NEXT_PUBLIC_COASTY_MODE so client components importing this
 * file don't depend on `process.env.COASTY_API_KEY` (Next.js only ships
 * NEXT_PUBLIC_* vars to the browser bundle).
 */
export const coastyModePublic: "live" | "sim" =
  (process.env.NEXT_PUBLIC_COASTY_MODE as "live" | "sim" | undefined) ??
  (COASTY_KEY ? "live" : "sim");

// Public base URL helper — defined in lib/url.ts so it can stay in sync
// with the version used by live-run.ts. Re-export here for convenience so
// existing imports of `publicBaseUrl` from this module keep working.
export { publicBaseUrl };

// ---- Master prompt (verbatim from design.md) ----
export function buildMasterPrompt(patient: Patient): string {
  const base = publicBaseUrl().replace(/\/$/, "");
  return `You are an automation agent using Coasty. Complete the following prior-authorization workflow.

The two URLs you MUST visit (this is the public production deployment — do not try alternative hostnames):

  EHR (read patient details here): ${base}/patient/${patient.id}
  Payer Portal (fill the form here): ${base}/portal?patient=${patient.id}

Workflow steps:

1. Open the mock EHR URL above.
2. Read the patient details: name, DOB, member ID, diagnosis code (ICD-10), procedure code (CPT), provider, facility, service date, and medical necessity notes.
3. Open the payer Portal URL above.
4. Fill every field in the prior-authorization form with the correct values from the EHR.
5. The portal may change while you work: buttons may move, labels may change, pop-ups may appear, fields may hide, dropdowns may shuffle, validations may surprise. Read the screen on every step and adapt. Do not give up. Do not assume the layout is stable.
6. Before clicking Submit, STOP and report that you are ready for human approval. Do not click Submit until you receive approval.
7. After approval, click Submit and capture the reference number shown on the confirmation page.
8. Return: the reference number, a summary of every field you filled, every chaos event you recovered from, and the final status.`;
}

// ---- Live Coasty task launch ----
export async function launchCoastyTask(patient: Patient): Promise<{ runId: string }> {
  if (coastyMode === "sim") {
    return { runId: `sim-${Date.now()}` };
  }
  const res = await fetch(`${COASTY_BASE}/v1/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${COASTY_KEY}`,
    },
    body: JSON.stringify({
      prompt: buildMasterPrompt(patient),
      // Hint the URLs so Coasty opens them directly.
      urls: [`${publicBaseUrl()}/patient/${patient.id}`],
    }),
  });
  if (!res.ok) throw new Error(`Coasty launch failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return { runId: data.id ?? data.runId ?? `live-${Date.now()}` };
}

// ============================================================
// SIM MODE — choreographed agent step stream.
// Produces the exact demo narrative from project-plan.md:
//   open EHR → read record → open portal → fill fields,
//   chaos hits + recovery interleaved → pause for approval.
// After human approval, a follow-up stream handles submit + ref.
// ============================================================

export interface SimStep {
  phase: RunPhase;
  actor: AgentStep["actor"];
  action: string;
  result: string;
  detail?: string;
  /** delay (ms) before this step emits, relative to the previous step */
  delayMs: number;
  chaosType?: ChaosEventType;
}

export function buildSimPlan(patient: Patient): SimStep[] {
  const fields = portalFieldsFor(patient);
  const plan: SimStep[] = [];
  const t = (n: number) => n; // helper

  plan.push({
    phase: "initializing",
    actor: "coasty",
    action: "Initializing Coasty agent",
    result: "Agent session started",
    detail: "Loading browser environment + vision model.",
    delayMs: 600,
  });

  plan.push({
    phase: "reading_ehr",
    actor: "coasty",
    action: `Opened EHR at /patient/${patient.id}`,
    result: "Patient record loaded",
    detail: `Case ${patient.caseId} · ${patient.firstName} ${patient.lastName}`,
    delayMs: 1200,
  });

  plan.push({
    phase: "reading_ehr",
    actor: "coasty",
    action: "Read patient demographics + insurance",
    result: `Member ID captured: ${patient.memberIds[patient.payer]}`,
    detail: "Source: Demographics + Insurance tabs.",
    delayMs: 1000,
  });

  plan.push({
    phase: "reading_ehr",
    actor: "coasty",
    action: `Read order: CPT ${patient.order.cpt} (${patient.order.cptDescription})`,
    result: `Diagnosis ${patient.diagnosis.icd10} · Provider ${patient.order.orderingProvider}`,
    detail: "Source: Orders & Diagnoses tab.",
    delayMs: 1100,
  });

  plan.push({
    phase: "opening_portal",
    actor: "coasty",
    action: `Opened payer portal at /portal?patient=${patient.id}`,
    result: "Prior authorization form rendered",
    detail: `${patient.payer} — legacy portal UI detected.`,
    delayMs: 1400,
  });

  // Fill the first few fields before chaos starts.
  const fillOrder = fields.slice(0, 4); // firstName, lastName, dob, memberId
  fillOrder.forEach((f: PortalField, i: number) => {
    plan.push({
      phase: "filling_form",
      actor: "coasty",
      action: `Filling “${f.label}”`,
      result: `Value set: ${previewValue(f.value)}`,
      detail: `Source: ${f.source}`,
      delayMs: 700,
    });
    // The label_change chaos hits right after filling memberId (field index 3)
    if (i === 3) {
      plan.push({
        phase: "chaos_hit",
        actor: "chaos",
        action: "Chaos event: field label changed",
        result: "“Member ID” → “Subscriber Number”",
        detail: CHAOS_EVENTS[1].description,
        delayMs: 500,
        chaosType: "label_change",
      });
      plan.push({
        phase: "adapting",
        actor: "coasty",
        action: "Re-reading screen — label changed",
        result: "Confirmed field is still the member ID by position + context",
        detail: "No selector rebuild needed. Coasty reads the screen, not the DOM.",
        delayMs: 1100,
      });
    }
  });

  // Modal interruption (session timeout) — fires mid-fill
  plan.push({
    phase: "chaos_hit",
    actor: "chaos",
    action: "Chaos event: session timeout modal",
    result: "Modal blocked the form",
    detail: CHAOS_EVENTS[2].description,
    delayMs: 900,
    chaosType: "modal_interruption",
  });
  plan.push({
    phase: "adapting",
    actor: "coasty",
    action: "Dismissed session timeout modal",
    result: "Clicked “Continue session” — form restored",
    detail: "Identified modal by text, not by stale selector.",
    delayMs: 1000,
  });

  // Continue filling remaining fields
  const rest = fields.slice(4); // cpt, provider, facility, serviceDate, notes
  rest.forEach((f: PortalField, i: number) => {
    plan.push({
      phase: "filling_form",
      actor: "coasty",
      action: `Filling “${f.label}”`,
      result: `Value set: ${previewValue(f.value)}`,
      detail: `Source: ${f.source}`,
      delayMs: 700,
    });
    // Validation surprise hits after memberId is re-confirmed — simulate after cpt
    if (i === 1) {
      plan.push({
        phase: "chaos_hit",
        actor: "chaos",
        action: "Chaos event: validation surprise",
        result: "Member ID rejected — requires hyphenated format XXX-XXXXXXX",
        detail: CHAOS_EVENTS[5].description,
        delayMs: 600,
        chaosType: "validation_surprise",
      });
      plan.push({
        phase: "adapting",
        actor: "coasty",
        action: "Re-formatted Member ID to required pattern",
        result: "AC123456789 → AC-123456789",
        detail: "Read validation hint text, applied format, re-submitted value.",
        delayMs: 1000,
      });
    }
    // Dropdown shuffle on provider field (index 1 in rest = cpt, provider is index... )
  });

  // Move submit + hide field chaos near the end
  plan.push({
    phase: "chaos_hit",
    actor: "chaos",
    action: "Chaos event: service date collapsed",
    result: "“Service Date” hidden behind accordion",
    detail: CHAOS_EVENTS[3].description,
    delayMs: 500,
    chaosType: "hide_field",
  });
  plan.push({
    phase: "adapting",
    actor: "coasty",
    action: "Expanded accordion, re-confirmed service date value",
    result: "Field still populated correctly",
    detail: "Read collapsed section label, clicked to expand.",
    delayMs: 950,
  });

  plan.push({
    phase: "chaos_hit",
    actor: "chaos",
    action: "Chaos event: submit button relocated",
    result: "Submit button moved to the top-right corner",
    detail: CHAOS_EVENTS[0].description,
    delayMs: 500,
    chaosType: "move_submit",
  });
  plan.push({
    phase: "adapting",
    actor: "coasty",
    action: "Located moved submit button by text",
    result: "Submit button found at new position",
    detail: "Did not rely on coordinates — searched for button labeled “Submit”.",
    delayMs: 950,
  });

  plan.push({
    phase: "chaos_hit",
    actor: "chaos",
    action: "Chaos event: dropdown reordered",
    result: "Ordering Provider options shuffled",
    detail: CHAOS_EVENTS[4].description,
    delayMs: 450,
    chaosType: "dropdown_shuffle",
  });
  plan.push({
    phase: "adapting",
    actor: "coasty",
    action: "Re-read dropdown, selected correct provider by name",
    result: `Selected: ${patient.order.orderingProvider}`,
    detail: "Matched by text content, not by option index.",
    delayMs: 950,
  });

  // Pause for human approval
  plan.push({
    phase: "awaiting_approval",
    actor: "coasty",
    action: "All fields filled. Pausing for human approval.",
    result: "Submit held pending clinical review",
    detail: "Coasty will not click Submit until a human approves.",
    delayMs: 700,
  });

  return plan;
}

function previewValue(v: string): string {
  if (v.length <= 42) return v;
  return v.slice(0, 42) + "…";
}

// ---- Post-approval sim steps (submit + reference capture) ----
export function buildSimSubmitPlan(patient: Patient): SimStep[] {
  const ref = `${patient.caseId.split("-").slice(1).join("-")}-${Math.floor(
    1000 + Math.random() * 900,
  )}`;
  return [
    {
      phase: "submitting",
      actor: "coasty",
      action: "Human approval received. Clicking Submit.",
      result: "Form submitted to payer portal",
      detail: "Approved by clinical reviewer.",
      delayMs: 900,
    },
    {
      phase: "submitting",
      actor: "coasty",
      action: "Reading confirmation page",
      result: `Reference number captured: ${ref}`,
      detail: "Parsed confirmation text for the reference ID.",
      delayMs: 1100,
    },
    {
      phase: "complete",
      actor: "coasty",
      action: "Workflow complete",
      result: `Prior authorization submitted. Reference ${ref}.`,
      detail: "Full audit trail written. No selectors rebuilt. No script broken.",
      delayMs: 500,
    },
  ];
}

