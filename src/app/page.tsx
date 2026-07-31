// Re-evaluate per request so the env-derived bits stay current.
export const dynamic = "force-dynamic";
export const revalidate = 0;

import Link from "next/link";
import {
  ArrowRight,
  Bug,
  ShieldCheck,
  ScanLine,
  HandFist,
  FileCheck2,
  Sparkles,
  Zap,
  Code2,
  Check,
  X,
  AlertTriangle,
  Clock,
  User,
  Activity,
} from "lucide-react";
import { CHAOS_EVENTS, heroPatient, portalFieldsFor } from "@/lib/data";

// Standalone marketing landing — NO ops shell.
// This is the public page a visitor (or X demo viewer) lands on.
// The ops shell lives only on /queue, /mission, /report, /settings.

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Marketing top nav — minimal, NOT the ops chrome */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded-md bg-brand text-white">
              <Zap className="size-4" strokeWidth={2.25} />
            </div>
            <span className="text-[14px] font-semibold tracking-tight">Coasty Rescue</span>
          </Link>
          <nav className="flex items-center gap-1 text-[13px] text-muted-foreground">
            <Link href="/dashboard" className="rounded-md px-3 py-1.5 transition-colors hover:bg-accent hover:text-foreground">
              Dashboard
            </Link>
            <Link href="/queue" className="rounded-md px-3 py-1.5 transition-colors hover:bg-accent hover:text-foreground">
              Auth Queue
            </Link>
            <Link href="/portal" className="rounded-md px-3 py-1.5 transition-colors hover:bg-accent hover:text-foreground">
              Chaos Portal
            </Link>
            <Link href="/report/latest" className="rounded-md px-3 py-1.5 transition-colors hover:bg-accent hover:text-foreground">
              Audit
            </Link>
            <Link
              href="/mission"
              className="ml-2 inline-flex h-8 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-[13px] font-medium text-white transition-all hover:opacity-90 active:translate-y-px"
            >
              Open Mission Control
              <ArrowRight className="size-3.5" strokeWidth={2} />
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero — marketing layout: centered, large, generous whitespace */}
      <section className="relative overflow-hidden border-b border-border">
        <div
          className="pointer-events-none absolute -right-32 -top-40 size-[28rem] rounded-full opacity-[0.18] blur-3xl"
          style={{ background: "radial-gradient(circle, #5e6ad2, transparent 70%)" }}
        />
        <div className="relative mx-auto max-w-4xl px-6 py-24 text-center sm:py-32">
          <div className="mb-6 inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-[12px] text-muted-foreground">
            <Sparkles className="size-3.5 text-brand" strokeWidth={2} />
            Coasty Workflow Challenge · 48h build
          </div>
          <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-6xl">
            RPA breaks when the portal
            <br />
            moves a button. <span className="text-brand">Coasty doesn&apos;t.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-[16px] leading-relaxed text-muted-foreground sm:text-[17px]">
            A healthcare payer portal designed to break every automation tool — and a
            prior-auth workflow that reads the screen, adapts to six staged UI changes,
            and asks a human before submitting.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/mission"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand px-6 text-[14px] font-medium text-white transition-all hover:opacity-90 active:translate-y-px"
            >
              <Zap className="size-4" strokeWidth={2} />
              Watch the live demo
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-6 text-[14px] font-medium text-foreground transition-all hover:bg-accent active:translate-y-px"
            >
              Open the dashboard
              <ArrowRight className="size-4" strokeWidth={2} />
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-[11px] text-muted-foreground">
            {["Next.js 16", "Tailwind v4", "Coasty API", "TypeScript"].map((t) => (
              <span key={t} className="rounded-md border border-border bg-card px-2 py-0.5 font-mono">
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* The problem in 30 seconds */}
      <section className="mx-auto max-w-5xl px-6 py-20">
        <div className="mb-10 text-center">
          <h2 className="text-[12px] font-medium uppercase tracking-[0.1em] text-brand">
            The problem, in 30 seconds
          </h2>
          <p className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Prior auth shouldn&apos;t take a human hours.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              n: "01",
              title: "The patient waits",
              body: "A prior auth for a knee replacement sits in a queue. Every hour of delay risks the surgery date.",
            },
            {
              n: "02",
              title: "Staff re-key data",
              body: "Clinicians copy from the EHR into a payer portal by hand. Ten fields, every case, every day.",
            },
            {
              n: "03",
              title: "RPA breaks on every release",
              body: "Old automation relies on fixed selectors. The portal redesigns overnight — the script clicks empty air.",
            },
          ].map((c) => (
            <div key={c.n} className="rounded-xl border border-border bg-card p-6">
              <div className="mb-3 font-mono text-[11px] text-muted-foreground">{c.n}</div>
              <h3 className="text-[15px] font-medium text-foreground">{c.title}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{c.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* The scenario — the real case this demo runs on */}
      <section className="mx-auto max-w-5xl px-6 py-20">
        <div className="mb-10 text-center">
          <h2 className="text-[12px] font-medium uppercase tracking-[0.1em] text-brand">
            The scenario
          </h2>
          <p className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            One patient. One stuck prior auth. A surgery in 48 hours.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {/* Patient card */}
          <div className="rounded-xl border border-border bg-card p-6 md:col-span-1">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-accent text-[14px] font-semibold text-foreground">
                {heroPatient.firstName[0]}{heroPatient.lastName[0]}
              </div>
              <div>
                <div className="text-[14px] font-medium text-foreground">{heroPatient.firstName} {heroPatient.lastName}</div>
                <div className="font-mono text-[11px] text-muted-foreground">{heroPatient.caseId}</div>
              </div>
            </div>
            <dl className="space-y-2.5 text-[13px]">
              <div className="flex justify-between"><dt className="text-muted-foreground">DOB</dt><dd className="font-mono text-foreground">{heroPatient.dob}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Payer</dt><dd className="text-foreground">{heroPatient.payer}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Member ID</dt><dd className="font-mono text-foreground">{heroPatient.memberIds[heroPatient.payer]}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Priority</dt><dd className="font-medium text-danger uppercase text-[11px]">Urgent</dd></div>
            </dl>
          </div>
          {/* Procedure + diagnosis */}
          <div className="rounded-xl border border-border bg-card p-6 md:col-span-2">
            <div className="mb-3 flex items-center gap-2 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
              <Activity className="size-3.5" strokeWidth={1.75} /> The procedure
            </div>
            <div className="text-[15px] font-medium text-foreground">{heroPatient.order.cptDescription}</div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-surface-3 px-3 py-2.5">
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">CPT code</div>
                <div className="font-mono text-[15px] font-medium text-foreground">{heroPatient.order.cpt}</div>
              </div>
              <div className="rounded-lg border border-border bg-surface-3 px-3 py-2.5">
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">ICD-10 diagnosis</div>
                <div className="font-mono text-[15px] font-medium text-foreground">{heroPatient.diagnosis.icd10}</div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">{heroPatient.diagnosis.description}</div>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2.5">
              <AlertTriangle className="size-4 shrink-0 text-danger" strokeWidth={1.75} />
              <span className="text-[12px] text-foreground">Surgery scheduled in <strong>48 hours</strong>. If prior auth isn&apos;t submitted today, the date slips.</span>
            </div>
          </div>
        </div>
      </section>

      {/* How it works — with the real field mapping */}
      <section className="border-y border-border bg-surface-3">
        <div className="mx-auto max-w-5xl px-6 py-20">
          <div className="mb-10 text-center">
            <h2 className="text-[12px] font-medium uppercase tracking-[0.1em] text-brand">
              How it works
            </h2>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Coasty reads the EHR, then fills the portal. Field by field.
            </p>
          </div>

          {/* The 5 steps */}
          <div className="mb-8 grid gap-3 md:grid-cols-5">
            {[
              { n: "1", label: "Queue", desc: "Prior auth lands in the worklist", icon: Bug, href: "/queue" },
              { n: "2", label: "Read EHR", desc: "Coasty opens the patient record", icon: ScanLine, href: "/patient/john-doe" },
              { n: "3", label: "Fill portal", desc: "Coasty types each field from the EHR", icon: Zap, href: "/portal" },
              { n: "4", label: "Approve", desc: "A human reviews before submit", icon: HandFist, href: "/mission" },
              { n: "5", label: "Audit", desc: "Every step + recovery logged", icon: FileCheck2, href: "/report/latest" },
            ].map((s) => (
              <Link
                key={s.n}
                href={s.href}
                className="group rounded-xl border border-border bg-card p-4 transition-all hover:border-brand/40 hover:shadow-sm"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-[11px] text-muted-foreground">{s.n}</span>
                  <s.icon className="size-4 text-brand transition-transform group-hover:scale-110" strokeWidth={1.75} />
                </div>
                <div className="text-[13px] font-medium text-foreground">{s.label}</div>
                <div className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{s.desc}</div>
              </Link>
            ))}
          </div>

          {/* The real field mapping */}
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-[13px] font-medium text-foreground">
                <ScanLine className="size-4 text-brand" strokeWidth={1.75} />
                The data Coasty moves — EHR → Portal
              </div>
              <span className="font-mono text-[11px] text-muted-foreground">{portalFieldsFor(heroPatient).length} fields</span>
            </div>
            <div className="overflow-hidden rounded-lg border border-border">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-border bg-surface-3 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                    <th className="px-3 py-2 font-medium">EHR field</th>
                    <th className="px-3 py-2 font-medium">Value Coasty reads</th>
                    <th className="px-3 py-2 font-medium">Portal field it fills</th>
                  </tr>
                </thead>
                <tbody>
                  {portalFieldsFor(heroPatient).slice(0, 6).map((f) => (
                    <tr key={f.key} className="border-b border-border last:border-0">
                      <td className="px-3 py-2.5 text-muted-foreground">{f.source}</td>
                      <td className="px-3 py-2.5 font-mono text-[12px] text-foreground">{f.value.length > 28 ? f.value.slice(0, 28) + "…" : f.value}</td>
                      <td className="px-3 py-2.5 font-medium text-foreground">{f.label}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground">
              Each value is read from the EHR screen and typed into the matching portal
              field — no copy-paste, no fixed selectors. When the portal changes a label or
              moves a field, Coasty re-reads the screen and finds it anyway.
            </p>
          </div>
        </div>
      </section>

      {/* The chaos portal */}
      <section className="mx-auto max-w-5xl px-6 py-20">
        <div className="rounded-2xl border border-border bg-card p-8 sm:p-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-start">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-warning/10">
              <Bug className="size-6 text-warning" strokeWidth={1.75} />
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">The Chaos Portal</h2>
              <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
                A deliberately adversarial payer portal with six staged UI changes that
                kill traditional RPA. Coasty reads the screen and recovers from every one —
                no selectors rebuilt, no scripts broken.
              </p>
              <div className="mt-6 grid gap-2 md:grid-cols-2">
                {CHAOS_EVENTS.map((e, i) => (
                  <div
                    key={e.type}
                    className="flex items-start gap-3 rounded-lg border border-border bg-surface-3 px-3 py-2.5"
                  >
                    <span className="mt-0.5 font-mono text-[11px] text-warning">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <div className="text-[13px] font-medium text-foreground">{e.label}</div>
                      <div className="text-[11px] text-muted-foreground">{e.description}</div>
                    </div>
                  </div>
                ))}
              </div>
              <Link
                href="/portal"
                className="mt-6 inline-flex items-center gap-1.5 text-[13px] font-medium text-brand hover:underline"
              >
                Try the Chaos Portal <ArrowRight className="size-3.5" strokeWidth={2} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* RPA vs Coasty — the before/after that sells it */}
      <section className="mx-auto max-w-5xl px-6 py-20">
        <div className="mb-10 text-center">
          <h2 className="text-[12px] font-medium uppercase tracking-[0.1em] text-brand">
            The difference
          </h2>
          <p className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Same task. Same chaos. Opposite outcomes.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {/* RPA — fails */}
          <div className="rounded-xl border border-danger/30 bg-danger/5 p-6">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-full bg-danger/15">
                <X className="size-5 text-danger" strokeWidth={2} />
              </div>
              <div>
                <div className="text-[15px] font-semibold text-foreground">Traditional RPA</div>
                <div className="text-[12px] text-muted-foreground">Fixed selectors · brittle</div>
              </div>
            </div>
            <ul className="space-y-2.5 text-[13px]">
              {[
                "Portal redesigns overnight — button moves",
                "Script clicks where the button used to be",
                "Clicks empty air → run crashes",
                "0 of 6 chaos events survived",
                "Engineer must rebuild selectors by hand",
                "Down for hours every time the UI ships",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2 text-foreground">
                  <X className="mt-0.5 size-3.5 shrink-0 text-danger" strokeWidth={2.5} />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          {/* Coasty — survives */}
          <div className="rounded-xl border border-success/30 bg-success/5 p-6">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-full bg-success/15">
                <Check className="size-5 text-success" strokeWidth={2} />
              </div>
              <div>
                <div className="text-[15px] font-semibold text-foreground">Coasty computer-use</div>
                <div className="text-[12px] text-muted-foreground">Reads the screen · adapts</div>
              </div>
            </div>
            <ul className="space-y-2.5 text-[13px]">
              {[
                "Portal moves the button — Coasty finds it by text",
                "Label changes — Coasty re-reads and matches by position",
                "Popup appears — Coasty dismisses it and continues",
                "6 of 6 chaos events survived",
                "No selectors to rebuild — ever",
                "Pauses for a human before submit, then completes in ~2m 14s",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2 text-foreground">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-success" strokeWidth={2.5} />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Outcome band */}
      <section className="border-y border-border bg-surface-3">
        <div className="mx-auto max-w-4xl px-6 py-20 text-center">
          <ShieldCheck className="mx-auto mb-4 size-10 text-success" strokeWidth={1.5} />
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Submitted. Reference captured. Patient gets their surgery.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
            Every step logged. Every recovery proven. A human approves the final click.
            No selectors rebuilt. No scripts broken.
          </p>
          <div className="mx-auto mt-8 grid max-w-2xl gap-3 sm:grid-cols-3">
            {[
              { v: "6 of 6", l: "Chaos events survived" },
              { v: "0", l: "Selectors rebuilt" },
              { v: "~22s", l: "End-to-end run" },
            ].map((s) => (
              <div key={s.l} className="rounded-xl border border-border bg-card p-5">
                <div className="font-mono text-2xl font-semibold tracking-tight text-foreground">{s.v}</div>
                <div className="mt-1 text-[12px] text-muted-foreground">{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-4xl px-6 py-24 text-center">
        <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          See it survive the chaos.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-[15px] text-muted-foreground">
          Launch the live demo. Watch Coasty read the screen, adapt, and submit — with a
          human approving the final click.
        </p>
        <Link
          href="/mission"
          className="mt-8 inline-flex h-11 items-center gap-2 rounded-lg bg-brand px-6 text-[14px] font-medium text-white transition-all hover:opacity-90 active:translate-y-px"
        >
          <Zap className="size-4" strokeWidth={2} />
          Open Mission Control
          <ArrowRight className="size-4" strokeWidth={2} />
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-[12px] text-muted-foreground sm:flex-row">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-3.5 text-success" strokeWidth={1.75} />
            Synthetic patient data — no real PHI.
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <Check className="size-3.5 text-success" strokeWidth={2} />
              Built in 48h for the Coasty Workflow Challenge
            </span>
            <Link
              href="https://github.com/coasty-ai/open-cowork"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <Code2 className="size-3.5" strokeWidth={1.75} />
              Repo
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
