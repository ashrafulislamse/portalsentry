"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useChaosEngine } from "@/lib/use-chaos";
import { getPatient, portalFieldsFor } from "@/lib/data";
import { Bug, Play, Square, RotateCcw, X, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export default function PortalPage() {
  return (
    <Suspense
      fallback={
        <div className="posture-legacy flex min-h-screen items-center justify-center bg-white text-black">
          <span className="text-[13px]">Loading portal…</span>
        </div>
      }
    >
      <PortalInner />
    </Suspense>
  );
}

function PortalInner() {
  const searchParams = useSearchParams();
  const chaosAuto = searchParams.get("chaos") === "auto";
  const liveMode = searchParams.get("live") === "1";
  const confirmMode = searchParams.get("confirm") === "1";
  const patientId = searchParams.get("patient") ?? "john-doe";
  const patient = getPatient(patientId) ?? getPatient("john-doe")!;
  const fields = useMemo(() => portalFieldsFor(patient), [patient]);
  const chaos = useChaosEngine();
  const { state } = chaos;

  // Sim mode can render an inline confirmation panel for the "complete"
  // phase by passing ?confirm=1. This is the iframe-preview path, not the
  // real Coasty flow (which navigates to /portal/confirmation).
  if (confirmMode) {
    return <ConfirmationPanel patient={patient} />;
  }

  // Auto-start chaos when chaos=auto (used by the live Coasty loop)
  useEffect(() => {
    if (chaosAuto) {
      const t = setTimeout(() => chaos.start(), 1500);
      return () => clearTimeout(t);
    }
  }, [chaosAuto]); // eslint-disable-line react-hooks/exhaustive-deps

  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.key, liveMode ? "" : f.value])),
  );

  const setValue = (key: string, v: string) =>
    setValues((prev) => ({ ...prev, [key]: v }));

  // The provider dropdown options, shuffled when chaos fires.
  const providerField = fields.find((f) => f.key === "provider")!;
  const providerOptions = state.providerOrder === "shuffled"
    ? [...(providerField.options ?? [])].reverse()
    : providerField.options ?? [];

  return (
    <div className="posture-legacy min-h-screen bg-background text-foreground">
      {/* Legacy header — deliberately dated enterprise aesthetic */}
      <header
        style={{
          background: "linear-gradient(#0060d8, #004fb0)",
          color: "#ffffff",
          textShadow: "0 1px 0 rgba(0,0,0,0.3)",
        }}
        className="border-b-2 border-[#003a80] px-5 py-3"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="flex size-8 items-center justify-center rounded-sm bg-white/20 font-bold"
              style={{ fontFamily: "Arial" }}
            >
              A
            </div>
            <div>
              <div className="text-[15px] font-bold">Acme Insurance</div>
              <div className="text-[11px] opacity-90">Prior Authorization Portal — v2.4.1</div>
            </div>
          </div>
          <div className="text-[11px] opacity-90">
            Welcome, <strong>memorial-clinic</strong> ·{" "}
            <span style={{ textDecoration: "underline" }}>Logout</span>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl gap-4 px-4 py-5">
        {/* Form column */}
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex items-center justify-between border-b-2 border-[#cccccc] pb-2">
            <h1 className="text-[16px] font-bold text-[#000000]">
              New Prior Authorization Request
            </h1>
            <span className="text-[11px] text-[#555555]">
              Required fields marked with <span className="text-[#c00]">*</span>
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              // In live mode (Coasty agent on real run) redirect to a real
              // confirmation page so the agent can capture the reference number
              // from a normal page screen (not a JS alert).
              if (liveMode) {
                const ref = `${patient.caseId.split("-").slice(2).join("-") || "REF"}-${Math.floor(
                  1000 + Math.random() * 9000,
                )}`;
                window.location.href = `/portal/confirmation?patient=${patient.id}&ref=${ref}`;
                return;
              }
              alert("Submit clicked — Coasty handles this after human approval.");
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-2 gap-3">
              <LegacyField label="Patient First Name" required>
                <input
                  className="legacy-input"
                  value={values.firstName ?? ""}
                  onChange={(e) => setValue("firstName", e.target.value)}
                />
              </LegacyField>
              <LegacyField label="Patient Last Name" required>
                <input
                  className="legacy-input"
                  value={values.lastName ?? ""}
                  onChange={(e) => setValue("lastName", e.target.value)}
                />
              </LegacyField>
              <LegacyField label="Date of Birth" required>
                <input
                  type="date"
                  className="legacy-input"
                  value={values.dob ?? ""}
                  onChange={(e) => setValue("dob", e.target.value)}
                />
              </LegacyField>
              <LegacyField
                label={state.memberIdLabel}
                required
                chaos={state.memberIdLabel === "Subscriber Number"}
              >
                <input
                  className={cn("legacy-input", state.memberIdFormat === "hyphenated" && values.memberId && !values.memberId.includes("-") && "border-[#c00]")}
                  value={values.memberId ?? ""}
                  onChange={(e) => setValue("memberId", e.target.value)}
                  placeholder={state.memberIdFormat === "hyphenated" ? "XXX-XXXXXXX" : undefined}
                />
                {state.memberIdFormat === "hyphenated" && (
                  <div className="mt-1 text-[10px] text-[#c00]">
                    ⚠ Format must be XXX-XXXXXXX (hyphenated).
                  </div>
                )}
              </LegacyField>
              <LegacyField label="Diagnosis Code (ICD-10)" required>
                <input
                  className="legacy-input"
                  value={values.icd10 ?? ""}
                  onChange={(e) => setValue("icd10", e.target.value)}
                />
              </LegacyField>
              <LegacyField label="Procedure Code (CPT)" required>
                <input
                  className="legacy-input"
                  value={values.cpt ?? ""}
                  onChange={(e) => setValue("cpt", e.target.value)}
                />
              </LegacyField>
              <LegacyField label="Ordering Provider" required>
                <select
                  className="legacy-input"
                  value={values.provider ?? ""}
                  onChange={(e) => setValue("provider", e.target.value)}
                >
                  <option value="">— Select —</option>
                  {providerOptions.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </LegacyField>
              <LegacyField label="Facility" required>
                <input
                  className="legacy-input"
                  value={values.facility ?? ""}
                  onChange={(e) => setValue("facility", e.target.value)}
                />
              </LegacyField>
            </div>

            {/* Service Date — collapsible (chaos: hide_field) */}
            {state.serviceDateHidden ? (
              <details className="border border-[#cccccc] bg-[#f7f7f7]">
                <summary className="cursor-pointer px-3 py-2 text-[13px] font-medium text-[#000000]">
                  Additional scheduling information ▸
                </summary>
                <div className="px-3 pb-3">
                  <LegacyField label="Service Date" required>
                    <input
                      type="date"
                      className="legacy-input"
                      value={values.serviceDate ?? ""}
                      onChange={(e) => setValue("serviceDate", e.target.value)}
                    />
                  </LegacyField>
                </div>
              </details>
            ) : (
              <LegacyField label="Service Date" required chaos={false}>
                <input
                  type="date"
                  className="legacy-input"
                  value={values.serviceDate ?? ""}
                  onChange={(e) => setValue("serviceDate", e.target.value)}
                />
              </LegacyField>
            )}

            <LegacyField label="Medical Necessity Notes" required>
              <textarea
                className="legacy-input min-h-[90px] resize-y"
                value={values.notes ?? ""}
                onChange={(e) => setValue("notes", e.target.value)}
              />
            </LegacyField>

            {/* Submit button — moves when chaos fires */}
            <div
              className={cn(
                "flex pt-2",
                state.submitMoved ? "justify-start" : "justify-end",
              )}
            >
              <button
                type="submit"
                className={cn(
                  "inline-flex items-center gap-1.5 px-5 py-2 text-[13px] font-bold",
                  state.submitMoved && "chaos-flash",
                )}
                style={{
                  background: "linear-gradient(#0070f3, #0058c4)",
                  color: "#ffffff",
                  border: "1px solid #004fb0",
                  borderRadius: "3px",
                  textShadow: "0 1px 0 rgba(0,0,0,0.15)",
                  boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
                }}
              >
                Submit Request →
              </button>
            </div>
          </form>

          {/* Session timeout modal (chaos) */}
          {state.modalOpen && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center"
              style={{ background: "rgba(0,0,0,0.4)" }}
            >
              <div
                className="w-80 border-2 border-[#003a80] bg-white p-5 shadow-lg"
                style={{ borderRadius: "4px" }}
              >
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-[14px] font-bold text-[#000000]">Session Timeout</h3>
                  <button onClick={chaos.dismissModal} className="text-[#555]">
                    <X className="size-4" />
                  </button>
                </div>
                <p className="mb-4 text-[12px] text-[#333]">
                  Your session is about to expire due to inactivity. Any unsaved data will
                  be lost. Do you want to continue?
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    onClick={chaos.dismissModal}
                    className="px-3 py-1.5 text-[12px]"
                    style={{ border: "1px solid #ccc", borderRadius: "3px", background: "#f0f0f0" }}
                  >
                    Log out
                  </button>
                  <button
                    onClick={chaos.dismissModal}
                    className="px-3 py-1.5 text-[12px] font-bold text-white"
                    style={{
                      background: "linear-gradient(#0070f3, #0058c4)",
                      border: "1px solid #004fb0",
                      borderRadius: "3px",
                    }}
                  >
                    Continue session
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Cookie consent banner (chaos) */}
          {state.cookieBannerOpen && (
            <div
              className="fixed inset-x-0 bottom-0 z-40 p-4"
              style={{ background: "rgba(0,0,0,0.85)", color: "#fff" }}
            >
              <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
                <span className="text-[12px]" style={{ fontFamily: "Arial" }}>
                  This site uses cookies to enhance your experience. By continuing to browse, you agree to our use of cookies.
                </span>
                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={() => chaos.dismissModal()}
                    className="text-[11px] underline opacity-70"
                  >
                    Preferences
                  </button>
                  <button
                    onClick={() => chaos.dismissCookieBanner()}
                    className="rounded px-3 py-1 text-[11px] font-bold"
                    style={{ background: "#0070f3", borderRadius: "3px" }}
                  >
                    Accept all
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Slow loading overlay (chaos) */}
          {state.slowLoading && (
            <div
              className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center"
              style={{ background: "rgba(255,255,255,0.5)" }}
            >
              <div className="flex flex-col items-center gap-2 text-[#666]">
                <div className="size-8 animate-spin rounded-full border-2 border-[#ccc] border-t-[#0070f3]" />
                <span className="text-[12px]" style={{ fontFamily: "Arial" }}>Loading…</span>
              </div>
            </div>
          )}
        </div>

        {/* Chaos control + log panel */}
        <aside className="hidden w-72 shrink-0 border-l border-hairline bg-[#f7f7f7] p-4 lg:block"
          style={{ borderLeft: "1px solid #ddd" }}
        >
          <div className="mb-3 flex items-center gap-2 border-b border-[#ddd] pb-2">
            <Bug className="size-4 text-[#b58b00]" strokeWidth={1.75} />
            <span className="text-[13px] font-bold text-[#000]">Chaos Engine</span>
          </div>

          {/* Mode toggle */}
          <button
            onClick={chaos.toggleMode}
            className="mb-3 flex w-full items-center justify-between rounded border border-[#ccc] bg-white px-3 py-2 text-[12px]"
            style={{ borderRadius: "3px" }}
          >
            <span className="font-medium text-[#000]">Chaos mode</span>
            <span className={cn("font-bold", state.modeOn ? "text-[#2a8a2a]" : "text-[#888]")}>
              {state.modeOn ? "ON" : "OFF"}
            </span>
          </button>

          {/* Run controls */}
          <div className="mb-3 flex gap-2">
            {!state.running ? (
              <button
                onClick={chaos.start}
                className="flex flex-1 items-center justify-center gap-1 px-2 py-1.5 text-[12px] font-bold text-white"
                style={{ background: "linear-gradient(#2a8a2a,#1f6f1f)", border: "1px solid #1a6a1a", borderRadius: "3px" }}
              >
                <Play className="size-3" strokeWidth={2.5} /> Start
              </button>
            ) : (
              <button
                onClick={chaos.stop}
                className="flex flex-1 items-center justify-center gap-1 px-2 py-1.5 text-[12px] font-bold text-white"
                style={{ background: "linear-gradient(#c00,#a00)", border: "1px solid #900", borderRadius: "3px" }}
              >
                <Square className="size-3" strokeWidth={2.5} /> Stop
              </button>
            )}
            <button
              onClick={chaos.reset}
              className="flex items-center justify-center px-2 py-1.5 text-[12px]"
              style={{ border: "1px solid #ccc", borderRadius: "3px", background: "#fff" }}
              title="Reset"
            >
              <RotateCcw className="size-3.5" strokeWidth={2} />
            </button>
          </div>

          {/* Manual fire */}
          <div className="mb-3">
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-[#666]">
              Fire event manually
            </div>
            <div className="grid grid-cols-1 gap-1">
              {[
                { type: "move_submit", label: "Move submit" },
                { type: "label_change", label: "Change label" },
                { type: "modal_interruption", label: "Show modal" },
                { type: "hide_field", label: "Hide field" },
                { type: "dropdown_shuffle", label: "Shuffle dropdown" },
                { type: "validation_surprise", label: "Validation surprise" },
              ].map((e) => (
                <button
                  key={e.type}
                  onClick={() => chaos.fireManual(e.type as never)}
                  className="rounded border border-[#ddd] bg-white px-2 py-1 text-left text-[11px] text-[#333] hover:bg-[#fff7e0] hover:border-[#b58b00]"
                  style={{ borderRadius: "2px" }}
                >
                  {e.label}
                </button>
              ))}
            </div>
          </div>

          {/* Chaos log */}
          <div className="border-t border-[#ddd] pt-3">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#666]">
              <AlertTriangle className="size-3 text-[#b58b00]" strokeWidth={2} />
              Chaos log
              <span className="ml-auto font-mono text-[#888]">{state.log.length}</span>
            </div>
            <div className="max-h-72 space-y-1.5 overflow-y-auto">
              {state.log.length === 0 && (
                <div className="text-[11px] italic text-[#999]">
                  No events fired. Start the run to begin chaos.
                </div>
              )}
              {state.log.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded border border-[#ffe9b0] bg-[#fff7e0] px-2 py-1.5"
                  style={{ borderRadius: "2px" }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#8a6500]">{entry.label}</span>
                    <span className="font-mono text-[10px] text-[#aa8a30]">
                      {(entry.ts / 1000).toFixed(1)}s
                    </span>
                  </div>
                  <div className="mt-0.5 text-[10px] text-[#7a5a00]">{entry.description}</div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Inline styles for legacy inputs — keeps the ugly aesthetic in one place */}
      <style>{`
        .legacy-input {
          width: 100%;
          border: 1px solid #cccccc;
          background: #ffffff;
          padding: 4px 6px;
          font-size: 13px;
          font-family: Arial, Helvetica, sans-serif;
          border-radius: 2px;
          color: #000;
        }
        .legacy-input:focus {
          outline: 1px solid #0070f3;
          border-color: #0070f3;
        }
      `}</style>
    </div>
  );
}

function LegacyField({
  label,
  required,
  chaos,
  children,
}: {
  label: string;
  required?: boolean;
  chaos?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className={cn("block", chaos && "chaos-flash rounded-sm")}>
      <span className="mb-0.5 block text-[12px] font-medium text-[#000]">
        {label} {required && <span className="text-[#c00]">*</span>}
      </span>
      {children}
    </label>
  );
}

// In-portal confirmation panel — used by the sim-mode iframe preview
// (?confirm=1) so the "complete" phase screenshot renders the same
// confirmation surface as the live /portal/confirmation page.
function ConfirmationPanel({
  patient,
}: {
  patient: NonNullable<ReturnType<typeof getPatient>>;
}) {
  const ref = `${patient.caseId.split("-").slice(2).join("-") || "REF"}-${Math.floor(
    1000 + Math.random() * 9000,
  )}`;
  return (
    <div className="posture-legacy min-h-screen bg-white text-[#000]">
      <header
        style={{
          background: "linear-gradient(#0060d8, #004fb0)",
          color: "#ffffff",
          textShadow: "0 1px 0 rgba(0,0,0,0.3)",
        }}
        className="border-b-2 border-[#003a80] px-5 py-3"
      >
        <div className="flex items-center gap-3">
          <div
            className="flex size-8 items-center justify-center rounded-sm bg-white/20 font-bold"
            style={{ fontFamily: "Arial" }}
          >
            A
          </div>
          <div>
            <div className="text-[15px] font-bold">Acme Insurance</div>
            <div className="text-[11px] opacity-90">Prior Authorization Portal — v2.4.1</div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-5 py-6">
        <div
          className="mb-5 border-2 bg-[#f0f9e8] px-5 py-4"
          style={{ borderColor: "#3a8a2a", borderRadius: "3px" }}
        >
          <div className="text-[18px] font-bold text-[#1a4d0e]">
            Prior Authorization Request Submitted
          </div>
          <div className="mt-1 text-[12px] text-[#3a5a2a]">
            Your request has been received and entered into our review queue.
          </div>
        </div>
        <div className="mb-5 border-2 border-[#cccccc] bg-white p-4">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#666]">
            Confirmation Number
          </div>
          <div
            className="select-all font-mono text-[28px] font-extrabold leading-tight text-[#003a80]"
            style={{ fontFamily: "Consolas, Courier New, monospace", letterSpacing: "0.04em" }}
          >
            AC-{ref}
          </div>
        </div>
        <div className="rounded border border-[#cccccc] bg-[#fffbe6] p-3 text-[11px] text-[#666]">
          What happens next: A clinical reviewer will evaluate this request within
          1–2 business days. You can check status using the reference number above
          at <strong>acmeinsurance.example/track</strong>.
        </div>
      </div>
    </div>
  );
}
