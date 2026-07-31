"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getPatient } from "@/lib/data";
import { CheckCircle2, Printer, ArrowRight } from "lucide-react";

// Confirmation page the live Coasty agent sees after clicking Submit.
// Lives in the same legacy aesthetic as the /portal form so the agent
// treats it as a normal page (not a system dialog). Carries the
// reference number visibly in BOLD so the agent can read it
// confidently and report it back.

export default function ConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="posture-legacy flex min-h-screen items-center justify-center bg-white text-black">
          <span className="text-[13px]">Loading confirmation…</span>
        </div>
      }
    >
      <ConfirmationInner />
    </Suspense>
  );
}

function ConfirmationInner() {
  const searchParams = useSearchParams();
  const patientId = searchParams.get("patient") ?? "john-doe";
  const refParam = searchParams.get("ref") ?? null;

  const patient = getPatient(patientId) ?? getPatient("john-doe")!;

  // If the URL didn't carry a ref, derive a deterministic one from the
  // patient + timestamp so the agent always sees a stable number to grab.
  const ref = useMemo(() => {
    if (refParam) return refParam;
    // Use the patient case-ID + a 4-digit suffix.
    const base = patient.caseId.split("-").slice(2).join("-") || "REF";
    return `${base}-${Math.floor(1000 + Math.random() * 9000)}`;
  }, [refParam, patient.caseId]);

  // Slight delay before the page is "stable" — not strictly necessary but
  // mirrors what real payer portals do (loading spinner → confirmation).
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 300);
    return () => clearTimeout(t);
  }, []);

  if (!ready) {
    return (
      <div className="posture-legacy flex min-h-screen items-center justify-center bg-white text-black">
        <div className="text-center">
          <div className="mx-auto mb-2 size-8 animate-spin rounded-full border-2 border-[#0070f3] border-t-transparent" />
          <div className="text-[12px] text-[#555]">Submitting to payer…</div>
        </div>
      </div>
    );
  }

  return (
    <div className="posture-legacy min-h-screen bg-white text-[#000]">
      {/* Legacy payer-portal header — matches /portal styling so the
          agent sees a normal page transition, not a system dialog. */}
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

      <div className="mx-auto max-w-3xl px-5 py-6">
        {/* Success banner — obvious to the agent */}
        <div
          className="mb-5 flex items-start gap-4 border-2 bg-[#f0f9e8] px-5 py-4"
          style={{ borderColor: "#3a8a2a", borderRadius: "3px" }}
        >
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#3a8a2a]">
            <CheckCircle2 className="size-6 text-white" strokeWidth={3} />
          </div>
          <div>
            <div className="text-[18px] font-bold text-[#1a4d0e]">
              Prior Authorization Request Submitted
            </div>
            <div className="mt-1 text-[12px] text-[#3a5a2a]">
              Your request has been received and entered into our review queue.
              A confirmation email will be sent to{" "}
              <strong>auth-ops@memorial-hospital.org</strong> within 5 minutes.
            </div>
          </div>
        </div>

        {/* Reference number — the main artifact the agent must capture.
            It is rendered BOLD, in monospace, and labelled TWICE so the
            agent can read it confidently even on a low-resolution screenshot. */}
        <div className="mb-5 border-2 border-[#cccccc] bg-white p-4">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#666]">
            Confirmation Number
          </div>
          <div
            className="select-all font-mono text-[28px] font-extrabold leading-tight text-[#003a80]"
            style={{ fontFamily: "Consolas, Courier New, monospace", letterSpacing: "0.04em" }}
            data-testid="confirmation-ref"
          >
            AC-{ref}
          </div>
          <div className="mt-2 text-[11px] text-[#555]">
            (also styled below as <strong>ACME REFERENCE: AC-{ref}</strong>)
          </div>
        </div>

        {/* Summary */}
        <div className="mb-5 border-2 border-[#cccccc] bg-white p-4">
          <div className="mb-3 flex items-center justify-between border-b border-[#cccccc] pb-2">
            <div className="text-[14px] font-bold">Submission Summary</div>
            <div className="text-[11px] text-[#666]">
              Submitted: {new Date().toLocaleString()}
            </div>
          </div>
          <table className="w-full text-[12px]">
            <tbody>
              <tr>
                <td className="py-1 pr-3 text-[#666]">Patient</td>
                <td className="py-1">
                  {patient.firstName} {patient.lastName}
                </td>
              </tr>
              <tr>
                <td className="py-1 pr-3 text-[#666]">Date of Birth</td>
                <td className="py-1 font-mono">{patient.dob}</td>
              </tr>
              <tr>
                <td className="py-1 pr-3 text-[#666]">Member ID</td>
                <td className="py-1 font-mono">
                  {patient.memberIds[patient.payer]}
                </td>
              </tr>
              <tr>
                <td className="py-1 pr-3 text-[#666]">Payer</td>
                <td className="py-1">{patient.payer}</td>
              </tr>
              <tr>
                <td className="py-1 pr-3 text-[#666]">Procedure (CPT)</td>
                <td className="py-1 font-mono">{patient.order.cpt}</td>
              </tr>
              <tr>
                <td className="py-1 pr-3 text-[#666]">Diagnosis (ICD-10)</td>
                <td className="py-1 font-mono">{patient.diagnosis.icd10}</td>
              </tr>
              <tr>
                <td className="py-1 pr-3 text-[#666]">Status</td>
                <td className="py-1">
                  <span className="rounded bg-[#3a8a2a] px-2 py-0.5 text-[11px] font-bold text-white">
                    PENDING REVIEW
                  </span>
                </td>
              </tr>
              <tr>
                <td className="py-1 pr-3 text-[#666]">ACME REFERENCE:</td>
                <td className="py-1 font-mono text-[#003a80]">
                  AC-{ref}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Next steps */}
        <div className="mb-5 rounded border border-[#cccccc] bg-[#fffbe6] p-3 text-[11px] text-[#666]">
          What happens next: A clinical reviewer will evaluate this request
          within 1–2 business days. You can check status using the reference
          number above at <strong>acmeinsurance.example/track</strong>.
        </div>

        {/* Action buttons (visual stand-in) */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[12px] font-bold text-white"
            style={{
              background: "linear-gradient(#0070f3, #0058c4)",
              border: "1px solid #004fb0",
              borderRadius: "3px",
            }}
          >
            <Printer className="size-3.5" /> Print Confirmation
          </button>
          <a
            href={`/patient/${patient.id}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[12px] font-bold text-[#333]"
            style={{
              border: "1px solid #cccccc",
              borderRadius: "3px",
              background: "#f0f0f0",
            }}
          >
            Return to Patient <ArrowRight className="size-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
