"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Shell } from "@/components/shell";
import { PhaseBadge, phaseLabel } from "@/components/domain";
import { useRunStore } from "@/lib/store";
import { useLiveStream } from "@/lib/use-live-stream";
import { getPatient, portalFieldsFor, patients } from "@/lib/data";
import { cn } from "@/lib/utils";
import { coastyModePublic, type CoastyMode } from "@/lib/coasty";
import type { RunPhase } from "@/lib/types";
import {
  Zap,
  Square,
  RotateCcw,
  Check,
  X,
  Loader2,
  ShieldCheck,
  Bug,
  FileCheck2,
  Monitor,
  Activity,
  Eye,
  Sparkles,
  PartyPopper,
  CheckCircle2,
} from "lucide-react";

export default function MissionControlPage() {
  const [patientId, setPatientId] = useState("john-doe");
  const run = useRunStore((s) => s.run);
  const latestScreenshot = useRunStore((s) => s.latestScreenshot);
  const live = useLiveStream();
  const patient = getPatient(patientId)!;

  const phase = run?.phase ?? "idle";
  const isAwaiting = phase === "awaiting_approval";
  const isComplete = phase === "complete";
  const isFailed = phase === "failed";
  const isRunning = phase !== "idle" && phase !== "complete" && phase !== "failed";

  return (
    <Shell>
      <div className="flex flex-col">
        {/* Top action bar */}
        <div className="sticky top-14 z-10 flex items-center justify-between border-b border-hairline bg-linear-to-r from-card/80 to-background/80 px-6 py-3.5 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="flex size-8 items-center justify-center rounded-lg bg-brand/10">
              <Activity className="size-4 text-brand" strokeWidth={2} />
            </div>
            <div>
              <h1 className="text-[15px] font-semibold tracking-tight">Mission Control</h1>
              <p className="text-[12px] text-muted-foreground">
                Launch, supervise, and approve the Coasty prior-auth run
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            {/* Patient selector */}
            <div className="flex items-center gap-2 rounded-lg border border-hairline bg-card px-2.5 py-1">
              <span className="text-[11px] font-medium text-muted-foreground">Patient</span>
              <select
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                disabled={isRunning}
                className="h-7 bg-transparent text-[12px] text-foreground outline-none disabled:opacity-50"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.firstName} {p.lastName} — {p.caseId}
                  </option>
                ))}
              </select>
            </div>

            {/* Action buttons */}
            {phase === "idle" || isComplete || isFailed ? (
              <button
                onClick={() => live.startLive(patientId)}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand px-4 text-[13px] font-medium text-white shadow-sm transition-all hover:bg-brand-hover active:translate-y-px"
              >
                <Zap className="size-4" strokeWidth={2} />
                {isComplete || isFailed ? "Run Again" : "Launch PortalSentry"}
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => live.stopLive()}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-danger/30 bg-danger/5 px-3.5 text-[13px] font-medium text-danger transition-all hover:bg-danger/10 active:translate-y-px"
                >
                  <Square className="size-3.5" strokeWidth={2.5} fill="currentColor" />
                  Stop
                </button>
                <button
                  onClick={() => live.stopLive()}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-hairline bg-accent px-3 text-[13px] font-medium text-foreground transition-all hover:bg-secondary"
                  title="Reset run"
                >
                  <RotateCcw className="size-3.5" strokeWidth={1.75} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Workflow stepper */}
        <WorkflowStepper phase={phase} />

        {/* Completion banner — appears when complete */}
        <AnimatePresence>
          {isComplete && run?.referenceNumber && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mx-6 mt-4 flex items-center justify-between gap-4 rounded-xl border border-success/30 bg-linear-to-r from-success/10 via-success/5 to-transparent px-5 py-3"
            >
              <div className="flex items-center gap-3">
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 300 }}
                  className="flex size-9 items-center justify-center rounded-full bg-success shadow-sm"
                >
                  <PartyPopper className="size-5 text-white" strokeWidth={2} />
                </motion.div>
                <div>
                  <div className="text-[13px] font-semibold text-foreground">
                    Prior authorization submitted
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Reference{" "}
                    <span className="font-mono text-success">{run.referenceNumber}</span>{" "}
                    captured from the payer portal
                  </div>
                </div>
              </div>
              <Link
                href="/report/latest"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-card border border-hairline px-3 text-[12px] font-medium text-foreground transition-all hover:bg-accent"
              >
                <FileCheck2 className="size-3.5" strokeWidth={1.75} />
                View audit report
              </Link>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main three-panel layout */}
        <div className="grid grid-cols-12 gap-0 px-6 py-4">
          {/* LEFT — run controls + timeline */}
          <div className="col-span-12 space-y-4 border-r border-hairline pr-4 lg:col-span-3">
            {/* Run status card */}
            <div className="rounded-xl border border-hairline bg-card p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                  Run status
                </span>
                {isRunning && (
                  <span className="flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success">
                    <span className="size-1.5 rounded-full bg-success live-pulse" />
                    LIVE
                  </span>
                )}
                {isComplete && (
                  <span className="flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success">
                    <CheckCircle2 className="size-2.5" strokeWidth={3} />
                    DONE
                  </span>
                )}
                {isFailed && (
                  <span className="flex items-center gap-1 rounded-full bg-danger/10 px-2 py-0.5 text-[10px] font-medium text-danger">
                    <X className="size-2.5" strokeWidth={3} />
                    FAILED
                  </span>
                )}
              </div>
              <PhaseBadge phase={phase} className="text-[12px]" />
            </div>

            {/* Timeline */}
            <div className="rounded-xl border border-hairline bg-card p-3">
              <div className="mb-2.5 text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                Timeline
              </div>
              <SimpleTimeline current={phase} />
            </div>

            {/* Cost meter */}
            <CostMeter used={run?.stepsUsed ?? 0} budget={run?.stepsBudget ?? 2000} />

            {/* Mode note */}
            <div className="flex items-start gap-2 rounded-lg border border-hairline bg-accent/40 px-3 py-2 text-[10px] text-muted-foreground">
              <Eye className="mt-0.5 size-3 shrink-0" strokeWidth={1.75} />
              {coastyModePublic === "vps"
                ? "VPS mode — self-hosted browser-use agent on your own runner. $0 + LLM tokens."
                : coastyModePublic === "live"
                  ? "Live Coasty API — real computer-use run on a cloud desktop."
                  : coastyModePublic === "test"
                    ? "Coasty sandbox — real run lifecycle, mocked VM, $0 billing."
                    : "Sim mode — choreographed demo. Set COASTY_API_KEY for live runs."}
            </div>
          </div>

          {/* CENTER — live browser view + workflow canvas + action stream */}
          <div className="col-span-12 space-y-4 lg:col-span-6">
            <LiveBrowserView screenshot={latestScreenshot} phase={phase} mode={coastyModePublic} />
            <ActionStream steps={run?.steps ?? []} />
          </div>

          {/* RIGHT — approval gate */}
          <div className="col-span-12 border-l border-hairline pl-4 lg:col-span-3">
            <ApprovalGate
              patient={patient}
              isAwaiting={isAwaiting}
              isComplete={isComplete}
              formSnapshot={run?.formSnapshot}
              approvedBy={run?.approvedBy}
              referenceNumber={run?.referenceNumber}
              onApprove={() => live.approveLive("Dr. Sarah Chen, MD")}
            />
          </div>
        </div>

        {/* Bottom — chaos feed */}
        <ChaosFeed steps={run?.steps ?? []} />
      </div>
    </Shell>
  );
}

// ---- Dynamic horizontal workflow stepper ----
const STEPPER_NODES: { phase: RunPhase; label: string; sub: string }[] = [
  { phase: "reading_ehr", label: "EHR", sub: "Read patient" },
  { phase: "opening_portal", label: "Portal", sub: "Open form" },
  { phase: "filling_form", label: "Fill", sub: "Map fields" },
  { phase: "awaiting_approval", label: "Approve", sub: "Human review" },
  { phase: "submitting", label: "Submit", sub: "File with payer" },
];

const STEPPER_ORDER: RunPhase[] = [
  "idle",
  "initializing",
  "reading_ehr",
  "opening_portal",
  "filling_form",
  "chaos_hit",
  "adapting",
  "awaiting_approval",
  "submitting",
  "complete",
];

function WorkflowStepper({ phase }: { phase: RunPhase }) {
  const currentIdx = STEPPER_ORDER.indexOf(phase);
  const isFinalComplete = phase === "complete";

  // Calculate fill progress for the connecting lines
  const fillProgress = isFinalComplete
    ? 1
    : Math.max(0, Math.min(1, (currentIdx - 1) / (STEPPER_NODES.length - 1)));

  return (
    <div className="border-b border-hairline bg-card/40 px-6 py-4">
      <div className="mx-auto max-w-4xl">
        <div className="relative flex items-center justify-between">
          {/* Background connector line */}
          <div className="absolute left-4 right-4 top-1/2 h-0.5 -translate-y-1/2 bg-border" />
          {/* Progress fill — animated */}
          <motion.div
            className="absolute left-4 top-1/2 h-0.5 -translate-y-1/2 bg-linear-to-r from-brand to-success"
            initial={{ width: 0 }}
            animate={{ width: `${fillProgress * 100}%`, maxWidth: "calc(100% - 32px)" }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
            style={{ right: "auto" }}
          />

          {STEPPER_NODES.map((node, i) => {
            const nodeIdx = STEPPER_ORDER.indexOf(node.phase);
            const done = currentIdx > nodeIdx || isFinalComplete;
            const active =
              phase === node.phase ||
              (node.phase === "filling_form" && (phase === "chaos_hit" || phase === "adapting"));
            const upcoming = !done && !active;

            return (
              <div key={node.phase} className="relative z-10 flex flex-col items-center">
                <motion.div
                  initial={false}
                  animate={{
                    scale: active ? 1.1 : 1,
                  }}
                  transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  className={cn(
                    "relative flex size-8 items-center justify-center rounded-full border-2 transition-colors",
                    done && "border-success bg-success shadow-sm",
                    active && "border-brand bg-card shadow-md ring-4 ring-brand/15",
                    upcoming && "border-border bg-card",
                  )}
                >
                  {done ? (
                    <Check className="size-4 text-white" strokeWidth={3} />
                  ) : active ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                      className="size-3 rounded-full border-2 border-brand border-t-transparent"
                    />
                  ) : (
                    <span className="font-mono text-[10px] font-medium text-muted-foreground">{i + 1}</span>
                  )}

                  {/* Pulse ring for active */}
                  {active && (
                    <motion.div
                      className="absolute inset-0 rounded-full border-2 border-brand"
                      animate={{ scale: [1, 1.6, 1], opacity: [0.5, 0, 0.5] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                    />
                  )}
                </motion.div>
                <div className="mt-2 text-center">
                  <div
                    className={cn(
                      "text-[11px] font-semibold",
                      done ? "text-success" : active ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {node.label}
                  </div>
                  <div className="text-[9px] text-muted-foreground">{node.sub}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---- Simple vertical timeline ----
function SimpleTimeline({
  current,
}: {
  current: RunPhase;
}) {
  const phases: RunPhase[] = ["initializing", "reading_ehr", "opening_portal", "filling_form", "chaos_hit", "awaiting_approval", "submitting", "complete"];
  const currentIdx = phases.indexOf(current);
  // A phase is "done" only if it's strictly before the current phase, so the
  // currently active one shows as "running" not "done".
  const isDone = (p: RunPhase) => {
    const pIdx = phases.indexOf(p);
    return pIdx < currentIdx || current === "complete";
  };

  return (
    <div className="relative space-y-1">
      {phases.map((p) => {
        const done = isDone(p);
        const active = p === current;
        return (
          <div key={p} className="flex items-center gap-2 py-0.5">
            <div className="relative flex size-4 shrink-0 items-center justify-center">
              {done ? (
                <div className="flex size-4 items-center justify-center rounded-full bg-success/15">
                  <Check className="size-2.5 text-success" strokeWidth={3} />
                </div>
              ) : active ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                  className="size-3 rounded-full border-2 border-brand border-t-transparent"
                />
              ) : (
                <div className="size-1.5 rounded-full bg-muted-foreground/30" />
              )}
            </div>
            <span
              className={cn(
                "text-[11px]",
                active ? "font-medium text-foreground" : done ? "text-muted-foreground" : "text-muted-foreground/50",
              )}
            >
              {phaseLabel(p)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ---- Cost meter ----
function CostMeter({ used, budget }: { used: number; budget: number }) {
  const pct = Math.min(100, (used / budget) * 100);
  return (
    <div className="rounded-xl border border-hairline bg-card p-3">
      <div className="mb-1.5 flex items-center justify-between text-[11px]">
        <span className="text-muted-foreground">Steps used</span>
        <span className="font-mono tnum text-foreground">
          {used} <span className="text-muted-foreground">/ {budget}</span>
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-accent">
        <motion.div
          className="h-full rounded-full bg-linear-to-r from-brand to-brand-hover"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.4 }}
        />
      </div>
      <div className="mt-1.5 flex items-center gap-1 text-[10px] text-muted-foreground">
        <Zap className="size-2.5" strokeWidth={2} />
        ~${((used / budget) * 100).toFixed(2)} of $100 credits
      </div>
    </div>
  );
}

// ---- Live browser view ----
// In live mode this is the REAL Coasty browser screenshot (base64 PNG from
// GET /v1/runs/{id}/screenshots). In sim mode there's no real agent to show,
// so we render an explicit "SIM mode" placeholder instead of an iframe.
function LiveBrowserView({
  screenshot,
  phase,
  mode,
}: {
  screenshot: string | null;
  phase: RunPhase;
  mode: CoastyMode;
}) {
  const isLive = phase !== "idle";
  const isSubmitting = phase === "submitting";
  const isComplete = phase === "complete";
  const isFailed = phase === "failed";
  const agentName = mode === "vps" ? "The browser-use agent" : "Coasty";

  // Phase-specific loading messages
  const loadingMessages: Record<string, { title: string; sub: string }> = {
    initializing: {
      title: mode === "vps" ? "Connecting to the VPS runner…" : "Spinning up cloud desktop…",
      sub: mode === "vps"
        ? "Starting browser-use + Chromium on your self-hosted runner"
        : "Coasty is provisioning a browser environment",
    },
    reading_ehr: { title: "Reading patient record…", sub: "Extracting demographics, diagnosis, and order details" },
    opening_portal: { title: "Opening payer portal…", sub: "Navigating to the prior authorization form" },
    filling_form: { title: "Filling form fields…", sub: "Clicking and typing each field from the EHR record" },
    chaos_hit: { title: "Chaos event detected!", sub: `The portal changed — ${agentName} is adapting` },
    adapting: { title: "Adapting to change…", sub: "Re-reading the screen to find the new layout" },
    awaiting_approval: { title: "Paused for human review", sub: "All fields filled — waiting for clinical approval" },
    submitting: { title: "Submitting to payer…", sub: "Clicking submit and reading the confirmation page" },
    failed: { title: "Run failed", sub: "Check the action stream for details" },
  };

  const msg = loadingMessages[phase] ?? { title: "Working…", sub: "" };

  return (
    <div className="rounded-xl border border-hairline bg-card p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          <Monitor className="size-3.5" strokeWidth={1.75} />
          {mode === "vps"
            ? "browser-use VPS browser"
            : mode === "live"
              ? "Coasty live browser"
              : mode === "test"
                ? "Coasty sandbox browser"
                : "Sim browser preview"}
        </span>
        <div className="flex items-center gap-1.5">
          {mode === "vps" ? (
            <span className="flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success">
              <span className="size-1.5 rounded-full bg-success live-pulse" />
              VPS
            </span>
          ) : mode === "live" ? (
            <span className="flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success">
              <span className="size-1.5 rounded-full bg-success live-pulse" />
              LIVE
            </span>
          ) : mode === "test" ? (
            <span className="flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-medium text-brand">
              <span className="size-1.5 rounded-full bg-brand" />
              TEST
            </span>
          ) : (
            <span className="flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-medium text-warning">
              <span className="size-1.5 rounded-full bg-warning" />
              SIM
            </span>
          )}
          {isLive && !isComplete && !isFailed && mode !== "sim" && (
            <span className="flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-medium text-brand">
              <span className="size-1.5 rounded-full bg-brand live-pulse" />
              {mode === "vps" ? "Agent is seeing this" : "Coasty is seeing this"}
            </span>
          )}
          {isComplete && (
            <span className="flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success">
              <CheckCircle2 className="size-3" strokeWidth={2.5} />
              Submitted
            </span>
          )}
        </div>
      </div>
      <div
        className={cn(
          "relative overflow-hidden rounded-xl border bg-canvas-deep",
          isComplete ? "border-success/30" : isFailed ? "border-danger/30" : "border-hairline",
        )}
        style={{ height: "420px" }}
      >
        {screenshot ? (
          // data: = REAL Coasty base64 screenshot (live mode only)
          screenshot.startsWith("data:") ? (
            <img
              src={screenshot}
              alt="Coasty's current screen"
              className="size-full"
              style={{ objectFit: "contain" }}
            />
          ) : // http(s) URL = sim-mode preview (the local portal/EHR pages for visual context)
          mode === "sim" ? (
            <SimPreview screenshot={screenshot} />
          ) : (
            // Live mode but somehow got a URL (shouldn't happen, but show safely)
            <InvalidScreenshot />
          )
        ) : mode === "sim" && isLive ? (
          // Sim mode without a preview (e.g. early initializing phase)
          <SimPlaceholder phase={phase} />
        ) : mode !== "sim" && isLive && !screenshot ? (
          // Live mode but no screenshot yet — Coasty is still provisioning
          <LivePlaceholder phase={phase} />
        ) : isComplete ? (
          // Success state — full celebration screen
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex h-full flex-col items-center justify-center gap-4 bg-linear-to-br from-success/10 via-success/5 to-transparent"
          >
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 200, delay: 0.1 }}
              className="flex size-20 items-center justify-center rounded-full bg-success shadow-lg"
            >
              <Check className="size-10 text-white" strokeWidth={3} />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-center"
            >
              <div className="text-[18px] font-semibold text-foreground">Prior auth submitted</div>
              <div className="mt-1 text-[13px] text-muted-foreground">
                Confirmation captured from the payer portal
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <Link
                href="/report/latest"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-foreground px-4 text-[13px] font-medium text-background transition-all hover:opacity-90"
              >
                <FileCheck2 className="size-4" strokeWidth={1.75} />
                View full audit report
              </Link>
            </motion.div>
          </motion.div>
        ) : isFailed ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 bg-danger/5">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex size-16 items-center justify-center rounded-full bg-danger/15"
            >
              <X className="size-8 text-danger" strokeWidth={2.5} />
            </motion.div>
            <div className="text-center">
              <div className="text-[14px] font-semibold text-foreground">Run failed</div>
              <div className="text-[12px] text-muted-foreground">Check the action stream for details</div>
            </div>
          </div>
        ) : isLive ? (
          // Loading state — phase-specific message with animated skeleton
          <div className="flex h-full flex-col items-center justify-center gap-4 bg-canvas-deep">
            {/* Animated spinner ring */}
            <div className="relative flex size-16 items-center justify-center">
              <div className="absolute inset-0 rounded-full border-2 border-brand/10" />
              <motion.div
                className="absolute inset-0 rounded-full border-2 border-brand border-t-transparent"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              />
              <div className="flex size-8 items-center justify-center rounded-full bg-brand/10">
                {phase === "awaiting_approval" ? (
                  <ShieldCheck className="size-4 text-brand" strokeWidth={2} />
                ) : isSubmitting ? (
                  <Check className="size-4 text-brand" strokeWidth={2.5} />
                ) : (
                  <Eye className="size-4 text-brand" strokeWidth={2} />
                )}
              </div>
            </div>
            <div className="text-center">
              <motion.div
                key={phase}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-[13px] font-semibold text-foreground"
              >
                {msg.title}
              </motion.div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">{msg.sub}</div>
            </div>

            {/* Progress dots for submitting state */}
            {isSubmitting && (
              <div className="flex items-center gap-1">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    className="size-1.5 rounded-full bg-brand"
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          // Idle state
          <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground/50">
            <Monitor className="size-8" strokeWidth={1} />
            <span className="text-[12px]">Launch a run to see the live browser view</span>
          </div>
        )}

        {/* Crosshair overlay when Coasty is actively working */}
        {isLive && screenshot && phase !== "complete" && phase !== "awaiting_approval" && phase !== "failed" && (
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-1/2 top-1/2 size-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-brand/40" />
            <motion.div
              className="absolute left-1/2 top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border border-brand/60"
              animate={{ scale: [1, 1.5, 1], opacity: [0.8, 0, 0.8] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
            />
          </div>
        )}

        {/* Submitting overlay on screenshot */}
        {isSubmitting && screenshot && (
          <div className="pointer-events-none absolute inset-0 bg-brand/5 backdrop-blur-[1px]">
            <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-lg bg-card/95 px-3 py-1.5 shadow-lg">
              <Loader2 className="size-3.5 animate-spin text-brand" strokeWidth={2.5} />
              <span className="text-[11px] font-medium text-foreground">Submitting to payer…</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ---- Action stream (live agent log) ----
function ActionStream({ steps }: { steps: { id: string; actor: string; action: string; result: string; detail?: string; phase: RunPhase; ts: string }[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  // Track whether the user has scrolled up within the stream. If so, do
  // NOT yank them back down on every new step — respect their position and
  // only show a "jump to latest" affordance instead.
  const stickToBottom = useRef(true);
  const [showJumpButton, setShowJumpButton] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onScroll = () => {
      // Within 64px of the bottom → "follow mode". Otherwise the user has
      // scrolled up — let them read history.
      const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 64;
      stickToBottom.current = atBottom;
      setShowJumpButton(!atBottom && steps.length > 0);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [steps.length]);

  useEffect(() => {
    if (stickToBottom.current) {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [steps.length]);

  return (
    <div className="rounded-xl border border-hairline bg-card p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          <Activity className="size-3" strokeWidth={1.75} />
          Agent action stream
        </span>
        <span className="font-mono text-[10px] text-muted-foreground">
          {steps.length} steps
        </span>
      </div>
      <div
        ref={containerRef}
        className="dark-scroll relative max-h-96 space-y-1 overflow-y-auto rounded-lg border border-hairline bg-background/50 p-2.5"
      >
        {steps.length === 0 && (
          <div className="flex h-full items-center justify-center py-12 text-center text-[12px] text-muted-foreground">
            <div className="flex flex-col items-center gap-2">
              <Sparkles className="size-5 text-muted-foreground/30" strokeWidth={1.5} />
              Click &ldquo;Launch PortalSentry&rdquo; to begin
            </div>
          </div>
        )}
        <AnimatePresence initial={false}>
          {steps.map((s) => (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={cn(
                "rounded-lg px-2.5 py-1.5 transition-colors",
                s.actor === "chaos" && "bg-warning/5",
              )}
            >
              <div className="flex items-start gap-2">
                <ActorChip actor={s.actor as never} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-medium text-foreground">
                      {s.action}
                    </span>
                    <span className="ml-auto shrink-0 font-mono text-[9px] text-muted-foreground">
                      {new Date(s.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">{s.result}</div>
                  {s.detail && (
                    <div className="mt-0.5 border-l-2 border-border pl-1.5 text-[10px] italic text-muted-foreground/70">
                      {s.detail}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
        ))}
        </AnimatePresence>
        <div ref={endRef} />
      </div>

      {/* Floating "jump to latest" affordance — only when user scrolled up */}
      <AnimatePresence>
        {showJumpButton && (
          <motion.button
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.15 }}
            onClick={() => {
              stickToBottom.current = true;
              endRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "end",
              });
            }}
            className="pointer-events-auto absolute bottom-3 right-3 inline-flex h-7 items-center gap-1 rounded-full border border-hairline bg-card/95 px-2.5 text-[11px] font-medium text-foreground shadow-md backdrop-blur transition-colors hover:bg-accent"
          >
            ↓ Jump to latest
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

function ActorChip({ actor }: { actor: "coasty" | "human" | "chaos" | "system" }) {
  const cfg = {
    coasty: { label: "AI", cls: "bg-brand/10 text-brand" },
    human: { label: "MD", cls: "bg-[#7aa2ff]/10 text-[#7aa2ff]" },
    chaos: { label: "!", cls: "bg-warning/10 text-warning" },
    system: { label: "SYS", cls: "bg-muted-foreground/10 text-muted-foreground" },
  }[actor];
  return (
    <span
      className={cn(
        "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded font-mono text-[8px] font-bold uppercase",
        cfg.cls,
      )}
    >
      {cfg.label}
    </span>
  );
}

// ---- Approval gate ----
function ApprovalGate({
  patient,
  isAwaiting,
  isComplete,
  formSnapshot,
  approvedBy,
  referenceNumber,
  onApprove,
}: {
  patient: ReturnType<typeof getPatient>;
  isAwaiting: boolean;
  isComplete: boolean;
  formSnapshot: Record<string, string> | null | undefined,
  approvedBy: string | null | undefined,
  referenceNumber: string | null | undefined,
  onApprove: () => void;
}) {
  const fields = useMemo(() => (patient ? portalFieldsFor(patient) : []), [patient]);

  if (isComplete) {
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-success/30 bg-linear-to-b from-success/10 via-success/5 to-transparent p-4">
          <div className="mb-3 flex items-center gap-2.5">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 300 }}
              className="flex size-10 items-center justify-center rounded-full bg-success shadow-sm"
            >
              <Check className="size-5 text-white" strokeWidth={3} />
            </motion.div>
            <div>
              <div className="text-[14px] font-semibold text-foreground">Submitted</div>
              <div className="text-[11px] text-muted-foreground">
                Prior auth filed with payer
              </div>
            </div>
          </div>
          <div className="space-y-1.5 rounded-lg border border-hairline bg-card p-3">
            <Row label="Reference number" value={referenceNumber ?? "—"} mono highlight />
            <Row label="Approved by" value={approvedBy ?? "—"} />
            <Row label="Payer" value={patient?.payer ?? "—"} />
            <Row label="Case ID" value={patient?.caseId ?? "—"} mono />
          </div>
          <Link
            href="/report/latest"
            className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-foreground text-[13px] font-medium text-background transition-all hover:opacity-90"
          >
            <FileCheck2 className="size-4" strokeWidth={1.75} />
            View full audit report
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div
        className={cn(
          "rounded-xl border p-4 transition-all",
          isAwaiting
            ? "border-success/40 bg-linear-to-b from-success/10 to-transparent gate-pulse"
            : "border-hairline bg-card opacity-70",
        )}
      >
        <div className="mb-3 flex items-center gap-2.5">
          <div
            className={cn(
              "flex size-9 items-center justify-center rounded-full transition-colors",
              isAwaiting ? "bg-success/15" : "bg-accent",
            )}
          >
            <ShieldCheck
              className={cn("size-5", isAwaiting ? "text-success" : "text-muted-foreground")}
              strokeWidth={1.75}
            />
          </div>
          <div>
            <div className="text-[14px] font-semibold text-foreground">
              {isAwaiting ? "Clinical review" : "Approval gate"}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {isAwaiting
                ? "Coasty paused before submit"
                : "Awaiting Coasty pause…"}
            </div>
          </div>
        </div>

        {/* Form summary */}
        {formSnapshot && (
          <div className="mb-3 max-h-64 space-y-1 overflow-y-auto rounded-lg border border-hairline bg-card p-2.5">
            {fields.map((f) => (
              <div key={f.key} className="flex items-start justify-between gap-2 border-b border-hairline pb-1 last:border-0 last:pb-0">
                <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted-foreground">
                  {f.label}
                </span>
                <span className="truncate text-right font-mono text-[11px] text-foreground" title={formSnapshot[f.key]}>
                  {formSnapshot[f.key] || "—"}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2">
          <button
            disabled={!isAwaiting}
            onClick={onApprove}
            className={cn(
              "flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg text-[13px] font-medium transition-all",
              isAwaiting
                ? "bg-success text-white shadow-sm hover:opacity-90 active:translate-y-px"
                : "cursor-not-allowed bg-accent text-muted-foreground",
            )}
          >
            <Check className="size-4" strokeWidth={2.5} />
            Approve &amp; Submit
          </button>
          <button
            disabled={!isAwaiting}
            className={cn(
              "flex h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-all",
              isAwaiting
                ? "border border-danger/40 text-danger hover:bg-danger/10"
                : "cursor-not-allowed border border-hairline text-muted-foreground",
            )}
          >
            <X className="size-4" strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Patient card */}
      <div className="rounded-xl border border-hairline bg-card p-3">
        <div className="mb-2 text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          Patient
        </div>
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-full bg-brand/10 font-semibold text-brand text-[13px]">
            {patient?.firstName?.[0]}{patient?.lastName?.[0]}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold text-foreground">
              {patient?.firstName} {patient?.lastName}
            </div>
            <div className="text-[10px] text-muted-foreground">
              {patient?.payer} · <span className="font-mono">{patient?.caseId}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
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
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span
        className={cn(
          "text-[12px]",
          mono && "font-mono",
          highlight ? "font-semibold text-success" : "text-foreground",
        )}
      >
        {value}
      </span>
    </div>
  );
}

// ---- Chaos feed (bottom strip) ----
function ChaosFeed({
  steps,
}: {
  steps: { id: string; actor: string; action: string }[];
}) {
  const chaosSteps = steps.filter((s) => s.actor === "chaos");
  return (
    <div className="border-t border-hairline bg-canvas-deep/40 px-6 py-2.5">
      <div className="flex items-center gap-3 overflow-x-auto">
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-warning/10 px-2.5 py-1 text-[10px] font-medium text-warning">
          <Bug className="size-3" strokeWidth={2} />
          Chaos feed
        </span>
        {chaosSteps.length === 0 && (
          <span className="text-[11px] text-muted-foreground">
            No chaos events yet — events fire as Coasty works
          </span>
        )}
        <div className="flex gap-1.5">
          {chaosSteps.map((s) => (
            <div
              key={s.id}
              className="flex shrink-0 items-center gap-1.5 rounded-md border border-warning/20 bg-warning/5 px-2 py-1 text-[10px] text-warning"
            >
              <span className="size-1 rounded-full bg-warning live-pulse" />
              {s.action.replace("Chaos event: ", "")}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---- Sim preview (sim mode only) ----
// In sim mode there is NO real Coasty agent running, so we have no real
// screenshots to show. We render the local /patient or /portal page in an
// iframe as a visual stand-in, labeled clearly as a preview, not a real
// Coasty browser capture.
function SimPreview({ screenshot }: { screenshot: string }) {
  const url = screenshot.replace(/^https?:\/\/[^/]+/, "");
  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center gap-1.5 border-b border-hairline bg-accent/70 px-2.5 py-1.5">
        <span className="size-2.5 rounded-full bg-danger/40" />
        <span className="size-2.5 rounded-full bg-warning/40" />
        <span className="size-2.5 rounded-full bg-success/40" />
        <div className="ml-2 flex-1 truncate rounded-sm bg-background px-2 py-0.5 text-center font-mono text-[10px] text-muted-foreground">
          {url}
        </div>
        <span className="ml-1 inline-flex items-center gap-1 rounded-sm bg-warning/15 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-warning">
          Sim preview
        </span>
      </div>
      <iframe
        src={screenshot}
        title="Sim browser preview"
        className="min-h-0 flex-1 border-0"
        sandbox="allow-same-origin allow-scripts allow-forms"
      />
    </div>
  );
}

// ---- Sim placeholder (sim mode, no preview URL yet) ----
function SimPlaceholder({ phase }: { phase: RunPhase }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-canvas-deep p-6 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-warning/15">
        <Monitor className="size-6 text-warning" strokeWidth={1.5} />
      </div>
      <div>
        <div className="text-[14px] font-semibold text-foreground">Sim mode — no live browser</div>
        <div className="mx-auto mt-1 max-w-sm text-[12px] text-muted-foreground">
          This is a choreographed demo. There is no real Coasty cloud desktop
          running, so there are no real screenshots to show.
        </div>
      </div>
      <div className="rounded-lg border border-warning/20 bg-warning/5 px-3 py-2 text-left font-mono text-[10px] text-warning">
        To see the real Coasty browser capture: set{" "}
        <span className="font-semibold">COASTY_API_KEY</span> in your
        environment, then re-launch.
      </div>
      {phase !== "idle" && (
        <div className="text-[11px] text-muted-foreground">
          Demo phase: <span className="font-medium">{phaseLabel(phase)}</span>
        </div>
      )}
    </div>
  );
}

// ---- Live placeholder (live mode, no screenshot yet) ----
function LivePlaceholder({ phase }: { phase: RunPhase }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-canvas-deep p-6 text-center">
      <div className="relative flex size-16 items-center justify-center">
        <div className="absolute inset-0 rounded-full border-2 border-success/20" />
        <motion.div
          className="absolute inset-0 rounded-full border-2 border-success border-t-transparent"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        />
        <Monitor className="size-6 text-success" strokeWidth={1.75} />
      </div>
      <div>
        <div className="text-[14px] font-semibold text-foreground">Waiting for Coasty screenshot…</div>
        <div className="mt-1 text-[12px] text-muted-foreground">
          Polling <span className="font-mono">GET /v1/runs/{`{id}`}/screenshots</span>.
          The first frame appears as soon as the cloud desktop completes provisioning.
        </div>
      </div>
      {phase !== "idle" && (
        <div className="text-[11px] text-muted-foreground">
          Current phase: <span className="font-medium text-foreground">{phaseLabel(phase)}</span>
        </div>
      )}
    </div>
  );
}

// ---- Invalid screenshot fallback ----
function InvalidScreenshot() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
      <div className="flex size-10 items-center justify-center rounded-full bg-warning/15">
        <Monitor className="size-5 text-warning" strokeWidth={1.5} />
      </div>
      <div className="text-[13px] font-semibold text-foreground">
        Unexpected screenshot format
      </div>
      <div className="max-w-xs text-[11px] text-muted-foreground">
        Received a URL instead of a base64 image from Coasty. The screenshot
        stream may be temporarily unavailable. See the action stream for details.
      </div>
    </div>
  );
}
