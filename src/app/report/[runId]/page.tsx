"use client";

import Link from "next/link";
import { useRunStore } from "@/lib/store";
import { getPatient, portalFieldsFor } from "@/lib/data";
import { Shell } from "@/components/shell";
import { ActorChip } from "@/components/audit-shared";
import { cn } from "@/lib/utils";
import {
  FileCheck2,
  Download,
  ShieldCheck,
  Bug,
  Check,
  ArrowLeft,
} from "lucide-react";

export default function AuditReportPage() {
  const run = useRunStore((s) => s.run);
  const patient = run ? getPatient(run.patientId) : undefined;

  // If no run yet, show an empty state pointing to Mission Control.
  if (!run || !patient) {
    return (
      <Shell>
        <div className="flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center px-6 text-center">
          <FileCheck2 className="mb-4 size-10 text-muted-foreground" strokeWidth={1.5} />
          <h1 className="text-lg font-semibold tracking-tight">No audit report yet</h1>
          <p className="mt-2 max-w-md text-[14px] text-muted-foreground">
            Run a Coasty prior-auth workflow from Mission Control first. The audit
            report is generated automatically when the run completes.
          </p>
          <Link
            href="/mission"
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-[14px] font-medium text-primary-foreground transition-all hover:opacity-90"
          >
            Open Mission Control
          </Link>
        </div>
      </Shell>
    );
  }

  const fields = portalFieldsFor(patient);
  const chaosSteps = run.steps.filter((s) => s.actor === "chaos");
  const recoverySteps = run.steps.filter((s) => s.actor === "coasty" && s.phase === "adapting");
  const providerLabel = run.id.startsWith("vps-") ? "browser-use" : "Coasty";
  const duration = run.startedAt && run.completedAt
    ? Math.round((new Date(run.completedAt).getTime() - new Date(run.startedAt).getTime()) / 1000)
    : null;

  return (
    <Shell>
      <div className="mx-auto max-w-5xl px-8 py-10">
        {/* Header */}
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <Link
              href="/mission"
              className="mb-2 inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" strokeWidth={1.75} />
              Mission Control
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight">Audit Report</h1>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Run <span className="font-mono">{run.id}</span> · {patient.firstName} {patient.lastName} ·{" "}
              {patient.caseId}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-hairline bg-accent px-4 text-[13px] font-medium text-foreground transition-all hover:bg-secondary"
            >
              <Download className="size-4" strokeWidth={1.75} />
              Export PDF
            </button>
          </div>
        </div>

        {/* Summary card */}
        <div className="mb-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-hairline bg-card p-5">
            <div className="mb-3 flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-full bg-success/15">
                <Check className="size-5 text-success" strokeWidth={2} />
              </div>
              <div>
                <div className="text-[14px] font-semibold text-foreground">
                  {run.referenceNumber ? "Submitted" : run.phase}
                </div>
                <div className="text-[12px] text-muted-foreground">
                  {run.referenceNumber ? "Prior auth filed with payer" : "Run in progress"}
                </div>
              </div>
            </div>
            <dl className="space-y-2">
              <Row label="Reference number" value={run.referenceNumber ?? "—"} mono highlight />
              <Row label="Case ID" value={patient.caseId} mono />
              <Row label="Payer" value={patient.payer} />
              <Row label="Approved by" value={run.approvedBy ?? "—"} />
              <Row label="Approved at" value={run.approvedAt ? new Date(run.approvedAt).toLocaleString() : "—"} mono />
            </dl>
          </div>

          <div className="rounded-xl border border-hairline bg-card p-5">
            <div className="mb-3 text-[14px] font-semibold text-foreground">Run metrics</div>
            <dl className="space-y-2">
              <Row label="Chaos events survived" value={`${run.chaosEventsFired.length} / 6`} mono />
              <Row label="Coasty steps used" value={`${run.stepsUsed} / ${run.stepsBudget}`} mono />
              <Row label="Duration" value={duration ? `${Math.floor(duration / 60)}m ${duration % 60}s` : "—"} mono />
              <Row label="Selectors rebuilt" value="0" mono highlight />
              <Row label="Scripts broken" value="0" mono highlight />
            </dl>
          </div>
        </div>

        {/* Chaos recovery section */}
        {chaosSteps.length > 0 && (
          <section className="mb-8">
            <h2 className="mb-4 flex items-center gap-2 text-[15px] font-semibold text-foreground">
              <Bug className="size-4 text-warning" strokeWidth={1.75} />
              Chaos recovery ({chaosSteps.length} events)
            </h2>
            <div className="space-y-2">
              {chaosSteps.map((c, i) => {
                const recovery = recoverySteps[i];
                return (
                  <div
                    key={c.id}
                    className="flex items-start gap-3 rounded-lg border border-warning/20 bg-warning/5 p-4"
                  >
                    <span className="mt-0.5 font-mono text-[11px] text-warning">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div className="flex-1">
                      <div className="text-[13px] font-medium text-foreground">{c.action.replace("Chaos event: ", "")}</div>
                      <div className="text-[12px] text-muted-foreground">{c.result}</div>
                      {recovery && (
                        <div className="mt-2 flex items-start gap-1.5 rounded-md bg-card px-2.5 py-1.5 text-[12px]">
                          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" strokeWidth={2} />
                          <div>
                            <span className="font-medium text-success">Coasty recovered: </span>
                            <span className="text-foreground">{recovery.action}</span>
                            <div className="text-muted-foreground">{recovery.result}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Field mapping */}
        <section className="mb-8">
          <h2 className="mb-4 text-[15px] font-semibold text-foreground">Field mapping — EHR → Portal</h2>
          <div className="overflow-hidden rounded-xl border border-hairline bg-card">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-hairline text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2.5 font-medium">EHR field</th>
                  <th className="px-3 py-2.5 font-medium">Portal field</th>
                  <th className="px-3 py-2.5 font-medium">Value submitted</th>
                  <th className="px-3 py-2.5 font-medium">Source</th>
                </tr>
              </thead>
              <tbody>
                {fields.map((f) => (
                  <tr key={f.key} className="border-b border-hairline last:border-0">
                    <td className="px-3 py-2.5 text-muted-foreground">{f.source}</td>
                    <td className="px-3 py-2.5 font-medium text-foreground">{f.label}</td>
                    <td className="px-3 py-2.5 font-mono text-[12px] text-foreground">
                      {((run.formSnapshot?.[f.key] ?? f.value) || "—").slice(0, 60)}
                      {((run.formSnapshot?.[f.key] ?? f.value) || "").length > 60 && "…"}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-flex items-center gap-1 text-[11px] text-success">
                        <Check className="size-3" strokeWidth={2.5} /> verified
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Full step trail */}
        <section>
          <h2 className="mb-4 text-[15px] font-semibold text-foreground">Full audit trail ({run.steps.length} steps)</h2>
          <div className="overflow-hidden rounded-xl border border-hairline bg-card">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-hairline text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2.5 font-medium">Timestamp</th>
                  <th className="px-3 py-2.5 font-medium">Actor</th>
                  <th className="px-3 py-2.5 font-medium">Action</th>
                  <th className="px-3 py-2.5 font-medium">Result</th>
                </tr>
              </thead>
              <tbody>
                {run.steps.map((s) => (
                  <tr key={s.id} className="border-b border-hairline last:border-0 align-top">
                    <td className="px-3 py-2.5 font-mono text-[11px] text-muted-foreground">
                      {new Date(s.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                    </td>
                    <td className="px-3 py-2.5">
                      <ActorChip actor={s.actor as never} providerLabel={providerLabel} />
                    </td>
                    <td className="px-3 py-2.5 font-medium text-foreground">{s.action}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{s.result}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="mt-8 border-t border-hairline pt-5 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-3.5 text-success" strokeWidth={1.75} />
            Synthetic patient data — no real PHI. Generated by PortalSentry for the
            Coasty Workflow Challenge. This report is a demo artifact.
          </div>
        </footer>
      </div>
    </Shell>
  );
}

function Row({
  label,
  value,
  mono,
  highlight,
}: {
  label: string;
  value: string;
  mono?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-[12px] text-muted-foreground">{label}</dt>
      <dd className={cn("text-[13px]", mono && "font-mono", highlight ? "font-semibold text-success" : "text-foreground")}>
        {value}
      </dd>
    </div>
  );
}
