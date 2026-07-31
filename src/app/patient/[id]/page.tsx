import Link from "next/link";
import { notFound } from "next/navigation";
import { getPatient, portalFieldsFor } from "@/lib/data";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { StatusPill, PriorityPill } from "@/components/domain";
import { Zap, FileText, ShieldCheck, ArrowLeft, Syringe, Activity } from "lucide-react";

export function generateStaticParams() {
  return [{ id: "john-doe" }, { id: "maria-garcia" }, { id: "robert-lee" }, { id: "amelia-thompson" }, { id: "david-okonkwo" }];
}

export default async function PatientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const patient = getPatient(id);
  if (!patient) notFound();

  const packet = portalFieldsFor(patient);

  return (
    <div className="posture-clinical min-h-screen bg-background text-foreground">
      {/* Clinical top bar (separate from ops shell — this is the EHR) */}
      <header className="sticky top-0 z-20 border-b border-border bg-card/90 px-6 py-3 backdrop-blur">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/queue"
              className="flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-4" strokeWidth={1.75} />
              Queue
            </Link>
            <span className="text-border">/</span>
            <span className="text-[13px] text-muted-foreground">EHR</span>
            <span className="text-border">/</span>
            <span className="text-[13px] font-medium text-foreground">
              {patient.firstName} {patient.lastName}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-[12px] text-muted-foreground">
              {patient.caseId}
            </span>
            <StatusPill status={patient.status} />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-6 py-6">
        {/* Main clinical column */}
        <div className="min-w-0 flex-1">
          {/* Patient header card */}
          <div className="mb-5 rounded-2xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="flex size-14 items-center justify-center rounded-full bg-accent text-[18px] font-semibold text-foreground">
                  {patient.firstName[0]}
                  {patient.lastName[0]}
                </div>
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-foreground">
                    {patient.firstName} {patient.lastName}
                  </h1>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
                    <span>DOB {patient.dob}</span>
                    <span>·</span>
                    <span>{patient.sex === "M" ? "Male" : "Female"}</span>
                    <span>·</span>
                    <span className="font-mono">MRN {patient.mrn}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-medium text-foreground">
                      {patient.payer}
                    </span>
                    <span className="text-[12px] text-muted-foreground">{patient.plan}</span>
                    <PriorityPill priority={patient.priority} className="ml-1" />
                  </div>
                </div>
              </div>
              <Link
                href="/mission"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-[14px] font-medium text-primary-foreground transition-all hover:opacity-90 active:translate-y-px"
              >
                <Zap className="size-4" strokeWidth={2} />
                Submit via Coasty
              </Link>
            </div>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="demographics" className="w-full">
            <TabsList className="bg-accent">
              <TabsTrigger value="demographics">Demographics</TabsTrigger>
              <TabsTrigger value="orders">Orders &amp; Diagnoses</TabsTrigger>
              <TabsTrigger value="notes">Clinical Notes</TabsTrigger>
              <TabsTrigger value="insurance">Insurance</TabsTrigger>
              <TabsTrigger value="documents">Documents</TabsTrigger>
            </TabsList>

            <TabsContent value="demographics" className="mt-4">
              <div className="rounded-2xl border border-border bg-card p-6">
                <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                  <Field label="Member ID" value={patient.memberIds[patient.payer] ?? "—"} mono />
                  <Field label="Address" value={`${patient.address.street}, ${patient.address.city}, ${patient.address.state} ${patient.address.zip}`} />
                  <Field label="Phone" value={patient.phone} />
                  <Field label="Emergency contact" value={`${patient.emergencyContact.name} (${patient.emergencyContact.relation}) · ${patient.emergencyContact.phone}`} />
                </dl>
              </div>
            </TabsContent>

            <TabsContent value="orders" className="mt-4 space-y-4">
              <div className="rounded-2xl border border-border bg-card p-6">
                <div className="mb-4 flex items-center gap-2 text-[13px] font-medium text-foreground">
                  <Syringe className="size-4 text-primary" strokeWidth={1.75} />
                  Order
                </div>
                <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                  <Field label="CPT" value={`${patient.order.cpt} — ${patient.order.cptDescription}`} />
                  <Field label="Laterality" value={patient.order.laterality || "—"} />
                  <Field label="Ordering provider" value={patient.order.orderingProvider} />
                  <Field label="NPI" value={patient.order.npi} mono />
                  <Field label="Facility" value={patient.order.facility} />
                  <Field label="Service date" value={patient.order.serviceDate} mono />
                </dl>
              </div>
              <div className="rounded-2xl border border-border bg-card p-6">
                <div className="mb-4 flex items-center gap-2 text-[13px] font-medium text-foreground">
                  <Activity className="size-4 text-primary" strokeWidth={1.75} />
                  Diagnosis
                </div>
                <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                  <Field label="ICD-10" value={`${patient.diagnosis.icd10} — ${patient.diagnosis.description}`} />
                </dl>
                <div className="mt-5 border-t border-border pt-4">
                  <div className="mb-2 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
                    Supporting evidence
                  </div>
                  <ul className="space-y-2">
                    {patient.supporting.map((s, i) => (
                      <li key={i} className="flex items-start gap-2 text-[13px] text-foreground">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary/60" />
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="notes" className="mt-4 space-y-3">
              {patient.notes.map((note, i) => (
                <div key={i} className="rounded-2xl border border-border bg-card p-6">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[13px] font-medium text-foreground">
                      <FileText className="size-4 text-primary" strokeWidth={1.75} />
                      {note.author}
                    </div>
                    <span className="font-mono text-[12px] text-muted-foreground">{note.date}</span>
                  </div>
                  <p className="text-[14px] leading-relaxed text-foreground">{note.body}</p>
                  <div className="mt-3 text-[11px] text-muted-foreground">
                    Source citation: EHR clinical note · {note.date}
                  </div>
                </div>
              ))}
            </TabsContent>

            <TabsContent value="insurance" className="mt-4">
              <div className="rounded-2xl border border-border bg-card p-6">
                <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                  <Field label="Payer" value={patient.payer} />
                  <Field label="Plan" value={patient.plan} />
                  <Field label="Member ID" value={patient.memberIds[patient.payer] ?? "—"} mono />
                  <Field label="Portal URL" value={patient.payerPortalUrl} mono />
                  <Field label="Prior auth requirement" value={`CPT ${patient.order.cpt} requires medical necessity documentation + supporting imaging/therapy records.`} />
                </dl>
              </div>
            </TabsContent>

            <TabsContent value="documents" className="mt-4">
              <div className="rounded-2xl border border-border bg-card p-6">
                <div className="space-y-2">
                  {[
                    "Right knee X-ray — AP/lateral (2026-06-02)",
                    "Physical therapy records — 6 weeks (Apr–May 2026)",
                    "Corticosteroid injection record (2026-06-20)",
                    "Operative note template — TKA right",
                  ].map((doc) => (
                    <div
                      key={doc}
                      className="flex items-center justify-between rounded-lg border border-border bg-accent px-4 py-3"
                    >
                      <div className="flex items-center gap-2 text-[13px] text-foreground">
                        <FileText className="size-4 text-muted-foreground" strokeWidth={1.75} />
                        {doc}
                      </div>
                      <span className="text-[11px] text-muted-foreground">Attached</span>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Sticky Prior Auth Packet */}
        <aside className="sticky top-24 hidden w-80 shrink-0 self-start xl:block">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="mb-1 flex items-center gap-2 text-[13px] font-semibold text-foreground">
              <ShieldCheck className="size-4 text-primary" strokeWidth={1.75} />
              Prior Auth Packet
            </div>
            <p className="mb-4 text-[12px] text-muted-foreground">
              Assembled data Coasty will use to fill the portal. Each field maps to a
              portal input.
            </p>
            <div className="space-y-2.5">
              {packet.map((f) => (
                <div key={f.key} className="border-b border-border pb-2.5 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
                      {f.label}
                    </span>
                    <span className="text-[10px] text-muted-foreground">{f.source}</span>
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[13px] text-foreground" title={f.value}>
                    {f.value || "—"}
                  </div>
                </div>
              ))}
            </div>
            <Link
              href="/mission"
              className="mt-5 flex h-10 w-full items-center justify-center gap-2 rounded-full bg-primary text-[14px] font-medium text-primary-foreground transition-all hover:opacity-90 active:translate-y-px"
            >
              <Zap className="size-4" strokeWidth={2} />
              Submit via Coasty
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className={`mt-1 text-[14px] text-foreground ${mono ? "font-mono" : ""}`}>
        {value}
      </dd>
    </div>
  );
}
