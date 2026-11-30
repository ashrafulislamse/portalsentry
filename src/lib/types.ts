// Shared domain types for PortalSentry.
// All patient data is SYNTHETIC — no real PHI. See README.

export type Posture = "ops" | "clinical" | "legacy";

export type AuthStatus =
  | "pending" // In queue, not started
  | "in_review" // Coasty working
  | "awaiting_human" // Paused for approval
  | "approved" // Human approved, submitting
  | "submitted" // Submitted, ref captured
  | "denied"; // Payer denied

export type Priority = "urgent" | "high" | "standard" | "low";

export interface Patient {
  id: string; // slug: john-doe
  mrn: string; // medical record number
  caseId: string; // PA-2026-0842
  firstName: string;
  lastName: string;
  dob: string; // 1985-03-12
  sex: "M" | "F";
  memberIds: Record<string, string>; // payer -> member id
  payer: string;
  payerPortalUrl: string;
  address: {
    street: string;
    city: string;
    state: string;
    zip: string;
  };
  phone: string;
  emergencyContact: { name: string; relation: string; phone: string };
  plan: string;
  // Clinical
  order: {
    cpt: string;
    cptDescription: string;
    laterality: string;
    orderingProvider: string;
    npi: string;
    facility: string;
    serviceDate: string;
  };
  diagnosis: {
    icd10: string;
    description: string;
  };
  supporting: string[]; // conservative therapy, imaging, etc.
  notes: { author: string; date: string; body: string }[];
  status: AuthStatus;
  priority: Priority;
  submittedVia: "manual" | "rpa" | "coasty" | null;
  lastUpdated: string;
  referenceNumber?: string;
}

// ---- Portal form field definition (what Coasty must fill) ----
export interface PortalField {
  key: string;
  label: string;
  value: string;
  type: "text" | "date" | "textarea" | "select";
  options?: string[];
  // maps to a Patient field path for the audit/EHR-source view
  source: string;
}

// ---- Chaos events ----
export type ChaosEventType =
  | "move_submit"
  | "label_change"
  | "modal_interruption"
  | "hide_field"
  | "dropdown_shuffle"
  | "validation_surprise"
  | "cookie_banner"
  | "slow_loading";

export interface ChaosEvent {
  type: ChaosEventType;
  label: string;
  description: string;
  /** seconds after run start when it fires */
  triggerAt: number;
}

// ---- Run / agent state ----
export type RunPhase =
  | "idle"
  | "initializing"
  | "reading_ehr"
  | "opening_portal"
  | "filling_form"
  | "chaos_hit"
  | "adapting"
  | "awaiting_approval"
  | "submitting"
  | "complete"
  | "failed";

export interface AgentStep {
  id: string;
  ts: string; // ISO
  actor: "coasty" | "human" | "chaos" | "system";
  phase: RunPhase;
  action: string;
  result: string;
  detail?: string;
}

export interface RunState {
  id: string;
  patientId: string;
  phase: RunPhase;
  startedAt: string | null;
  completedAt: string | null;
  steps: AgentStep[];
  chaosEventsFired: ChaosEventType[];
  stepsUsed: number;
  stepsBudget: number;
  referenceNumber: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  formSnapshot: Record<string, string> | null; // fieldKey -> value at pause
}
