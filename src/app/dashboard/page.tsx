"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Shell } from "@/components/shell";
import { StatusPill, PriorityPill } from "@/components/domain";
import { useRunStore } from "@/lib/store";
import { patients, CHAOS_EVENTS } from "@/lib/data";
import { cn } from "@/lib/utils";
import {
  Zap,
  ArrowRight,
  ArrowUpRight,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Bug,
  Activity,
  TrendingDown,
  ListOrdered,
  ShieldCheck,
  CircleDot,
} from "lucide-react";

// Synthesized 7-day throughput (cases per day). Today = the 5 seeded cases.
const throughput = [
  { day: "Mon", count: 3 },
  { day: "Tue", count: 5 },
  { day: "Wed", count: 2 },
  { day: "Thu", count: 6 },
  { day: "Fri", count: 4 },
  { day: "Sat", count: 7 },
  { day: "Today", count: 5 },
];

// Seeded recent activity (the narrative: RPA broke yesterday, Coasty works today).
const recentActivity = [
  {
    icon: CheckCircle2,
    iconColor: "text-success",
    title: "Coasty submitted PA-2026-0798",
    sub: "Amelia Thompson · Echocardiogram · ref BCS-PA-992104",
    time: "2h ago",
  },
  {
    icon: AlertTriangle,
    iconColor: "text-danger",
    title: "RPA script failed on Acme portal",
    sub: "UI changed overnight — selectors stale, run aborted",
    time: "Yesterday",
  },
  {
    icon: Zap,
    iconColor: "text-brand",
    title: "PA-2026-0842 added to queue",
    sub: "John Doe · knee replacement · flagged urgent (surgery 48h)",
    time: "Today",
  },
  {
    icon: CheckCircle2,
    iconColor: "text-success",
    title: "Coasty submitted PA-2026-0813",
    sub: "Maria Garcia · EGD · in review with payer",
    time: "Today",
  },
];

export default function DashboardPage() {
  const run = useRunStore((s) => s.run);
  const [greeting, setGreeting] = useState("Good morning");
  const [now, setNow] = useState("");

  useEffect(() => {
    const h = new Date().getHours();
    setGreeting(h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening");
    setNow(
      new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      }),
    );
  }, []);

  // KPIs from seed data
  const pending = patients.filter((p) => p.status === "pending").length;
  const submitted = patients.filter((p) => p.status === "submitted").length;
  const inReview = patients.filter((p) => p.status === "in_review").length;
  const denied = patients.filter((p) => p.status === "denied").length;
  const urgent = patients.filter((p) => p.priority === "urgent");

  const statusBreakdown = [
    { label: "Pending", value: pending, color: "#b5851a" },
    { label: "In Review", value: inReview, color: "#5e6ad2" },
    { label: "Submitted", value: submitted, color: "#1a8a3c" },
    { label: "Denied", value: denied, color: "#d83a3a" },
  ];
  const total = patients.length;

  const chaosSurvived = run?.chaosEventsFired.length ?? 0;
  const runActive = run && run.phase !== "idle" && run.phase !== "complete" && run.phase !== "failed";

  return (
    <Shell>
      <div className="mx-auto max-w-6xl px-8 py-8">
        {/* Header */}
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {greeting}, Memorial Hospital
            </h1>
            <p className="mt-1 flex items-center gap-2 text-[13px] text-muted-foreground">
              <Clock className="size-3.5" strokeWidth={1.75} />
              {now} · Prior Authorization Operations
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/queue"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-4 text-[13px] font-medium text-foreground transition-all hover:bg-accent active:translate-y-px"
            >
              <ListOrdered className="size-4" strokeWidth={1.75} />
              View queue
            </Link>
            <Link
              href="/mission"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand px-4 text-[13px] font-medium text-white transition-all hover:opacity-90 active:translate-y-px"
            >
              <Zap className="size-4" strokeWidth={2} />
              Launch Coasty Rescue
            </Link>
          </div>
        </div>

        {/* Live run banner (if active) */}
        {runActive && (
          <Link
            href="/mission"
            className="mb-6 flex items-center justify-between rounded-xl border border-brand/30 bg-brand/5 px-5 py-3 transition-colors hover:bg-brand/10"
          >
            <div className="flex items-center gap-3">
              <span className="size-2 rounded-full bg-brand live-pulse" />
              <span className="text-[13px] font-medium text-foreground">
                A Coasty run is live — {run?.phase.replace(/_/g, " ")}
              </span>
            </div>
            <span className="flex items-center gap-1 text-[12px] font-medium text-brand">
              Watch in Mission Control <ArrowRight className="size-3.5" strokeWidth={2} />
            </span>
          </Link>
        )}

        {/* KPI cards */}
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label="Pending auths"
            value={pending}
            spark={[2, 3, 1, 4, 2, 3, pending]}
            icon={ListOrdered}
            accent="text-warning"
            delay={0}
          />
          <KpiCard
            label="Submitted today"
            value={submitted}
            spark={[1, 2, 3, 2, 4, 3, submitted]}
            icon={CheckCircle2}
            accent="text-success"
            delay={0.05}
          />
          <KpiCard
            label="SLA at risk"
            value={urgent.length}
            spark={[0, 1, 0, 2, 1, 0, urgent.length]}
            icon={AlertTriangle}
            accent="text-danger"
            delay={0.1}
            sub="Surgery in 48h"
          />
          <KpiCard
            label="Median time to submit"
            value="2m 14s"
            spark={[38, 32, 28, 22, 18, 14, 14]}
            icon={TrendingDown}
            accent="text-success"
            delay={0.15}
            sub="↓ 94% vs manual"
          />
        </div>

        {/* Charts row */}
        <div className="mb-6 grid gap-4 lg:grid-cols-3">
          {/* Throughput */}
          <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-[14px] font-medium text-foreground">Throughput</h2>
                <p className="text-[12px] text-muted-foreground">Prior auths processed · last 7 days</p>
              </div>
              <span className="font-mono text-[20px] font-semibold tracking-tight text-foreground">
                32
                <span className="ml-1 text-[12px] font-normal text-muted-foreground">cases</span>
              </span>
            </div>
            <ThroughputChart data={throughput} />
          </div>

          {/* Status donut */}
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-1 text-[14px] font-medium text-foreground">Status breakdown</h2>
            <p className="mb-4 text-[12px] text-muted-foreground">{total} active cases</p>
            <StatusDonut data={statusBreakdown} total={total} />
          </div>
        </div>

        {/* Activity + chaos row */}
        <div className="mb-6 grid gap-4 lg:grid-cols-2">
          {/* Recent activity */}
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[14px] font-medium text-foreground">Recent activity</h2>
              <Activity className="size-4 text-muted-foreground" strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              {recentActivity.map((a, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-accent/60"
                >
                  <a.icon className={cn("mt-0.5 size-4 shrink-0", a.iconColor)} strokeWidth={1.75} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium text-foreground">{a.title}</div>
                    <div className="truncate text-[12px] text-muted-foreground">{a.sub}</div>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted-foreground">{a.time}</span>
                </div>
              ))}
              {/* Live run steps */}
              {run && run.steps.length > 0 && (
                <div className="mt-2 border-t border-border pt-2">
                  {run.steps.slice(-2).map((s) => (
                    <div key={s.id} className="flex items-start gap-3 rounded-lg px-2 py-2">
                      <CircleDot className="mt-0.5 size-4 shrink-0 text-brand" strokeWidth={1.75} />
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-medium text-foreground">{s.action}</div>
                        <div className="truncate text-[12px] text-muted-foreground">{s.result}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Chaos survival */}
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[14px] font-medium text-foreground">Chaos survival</h2>
              <Bug className="size-4 text-warning" strokeWidth={1.75} />
            </div>
            <div className="mb-4 flex items-center gap-4">
              <ChaosGauge survived={chaosSurvived} total={8} />
              <div className="flex-1">
                <div className="font-mono text-2xl font-semibold tracking-tight text-foreground">
                  {chaosSurvived}<span className="text-muted-foreground">/8</span>
                </div>
                <div className="text-[12px] text-muted-foreground">
                  {chaosSurvived === 8
                    ? "All chaos events recovered — no selectors rebuilt"
                    : runActive
                      ? "Run in progress — recovering live"
                      : "Launch a run to test resilience"}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {CHAOS_EVENTS.map((e) => {
                const survived = run?.chaosEventsFired.includes(e.type);
                return (
                  <div
                    key={e.type}
                    className={cn(
                      "flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px]",
                      survived
                        ? "bg-success/10 text-success"
                        : "bg-accent text-muted-foreground",
                    )}
                  >
                    {survived ? (
                      <CheckCircle2 className="size-3 shrink-0" strokeWidth={2} />
                    ) : (
                      <CircleDot className="size-3 shrink-0 opacity-40" strokeWidth={2} />
                    )}
                    <span className="truncate">{e.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Urgent cases preview */}
        <div className="rounded-xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-danger" strokeWidth={1.75} />
              <h2 className="text-[14px] font-medium text-foreground">Needs attention</h2>
            </div>
            <Link
              href="/queue"
              className="flex items-center gap-1 text-[12px] font-medium text-brand hover:underline"
            >
              View all {patients.length} cases <ArrowUpRight className="size-3.5" strokeWidth={2} />
            </Link>
          </div>
          <div className="divide-y divide-border">
            {patients
              .filter((p) => p.priority === "urgent" || p.priority === "high")
              .slice(0, 3)
              .map((p) => (
                <Link
                  key={p.id}
                  href={`/patient/${p.id}`}
                  className="group flex items-center gap-4 px-5 py-3 transition-colors hover:bg-accent/60"
                >
                  <PriorityPill priority={p.priority} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium text-foreground">
                      {p.firstName} {p.lastName}
                    </div>
                    <div className="truncate text-[12px] text-muted-foreground">
                      <span className="font-mono">{p.order.cpt}</span> {p.order.cptDescription} · {p.payer}
                    </div>
                  </div>
                  <span className="hidden font-mono text-[12px] text-muted-foreground sm:block">
                    {p.caseId}
                  </span>
                  <StatusPill status={p.status} />
                  <ArrowUpRight
                    className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                    strokeWidth={1.75}
                  />
                </Link>
              ))}
          </div>
        </div>

        {/* Footer note */}
        <div className="mt-6 flex items-center gap-2 text-[11px] text-muted-foreground">
          <ShieldCheck className="size-3.5 text-success" strokeWidth={1.75} />
          Synthetic patient data — no real PHI. Coasty Rescue demo · Coasty Workflow Challenge.
        </div>
      </div>
    </Shell>
  );
}

// ---- KPI card with sparkline ----
function KpiCard({
  label,
  value,
  spark,
  icon: Icon,
  accent,
  sub,
  delay,
}: {
  label: string;
  value: string | number;
  spark: number[];
  icon: typeof Zap;
  accent: string;
  sub?: string;
  delay: number;
}) {
  const max = Math.max(...spark, 1);
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay }}
      className="rounded-xl border border-border bg-card p-5"
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[12px] text-muted-foreground">{label}</span>
        <Icon className={cn("size-4", accent)} strokeWidth={1.75} />
      </div>
      <div className="font-mono text-[26px] font-semibold leading-none tracking-tight text-foreground">
        {value}
      </div>
      {sub && <div className={cn("mt-1.5 text-[11px]", accent)}>{sub}</div>}
      <div className="mt-3 flex h-6 items-end gap-1">
        {spark.map((v, i) => (
          <div
            key={i}
            className={cn("flex-1 rounded-sm", i === spark.length - 1 ? accent.replace("text-", "bg-") : "bg-accent")}
            style={{ height: `${(v / max) * 100}%`, minHeight: 2 }}
          />
        ))}
      </div>
    </motion.div>
  );
}

// ---- Throughput bar chart ----
function ThroughputChart({ data }: { data: { day: string; count: number }[] }) {
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <div className="flex h-32 items-end gap-3">
      {data.map((d, i) => {
        const isToday = i === data.length - 1;
        return (
          <div key={d.day} className="flex flex-1 flex-col items-center gap-2">
            <div className="flex w-full flex-1 items-end">
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${(d.count / max) * 100}%` }}
                transition={{ duration: 0.5, delay: i * 0.05 }}
                className={cn(
                  "w-full rounded-t-md",
                  isToday ? "bg-brand" : "bg-accent",
                )}
                style={{ minHeight: 4 }}
              >
                <div className={cn("pt-1 text-center text-[10px] font-mono", isToday ? "text-white" : "text-muted-foreground")}>
                  {d.count}
                </div>
              </motion.div>
            </div>
            <span className={cn("text-[11px]", isToday ? "font-medium text-foreground" : "text-muted-foreground")}>
              {d.day}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ---- Status donut (conic-gradient) ----
function StatusDonut({
  data,
  total,
}: {
  data: { label: string; value: number; color: string }[];
  total: number;
}) {
  let acc = 0;
  const segments = data.map((d) => {
    const start = (acc / total) * 360;
    acc += d.value;
    const end = (acc / total) * 360;
    return { ...d, start, end };
  });
  const gradient = segments
    .map((s) => `${s.color} ${s.start}deg ${s.end}deg`)
    .join(", ");

  return (
    <div className="flex items-center gap-5">
      <div
        className="relative size-24 shrink-0 rounded-full"
        style={{ background: `conic-gradient(${gradient})` }}
      >
        <div className="absolute inset-[14px] flex flex-col items-center justify-center rounded-full bg-card">
          <span className="font-mono text-[18px] font-semibold text-foreground">{total}</span>
          <span className="text-[9px] uppercase tracking-wide text-muted-foreground">cases</span>
        </div>
      </div>
      <div className="space-y-1.5">
        {data.map((d) => (
          <div key={d.label} className="flex items-center gap-2 text-[12px]">
            <span className="size-2.5 rounded-sm" style={{ background: d.color }} />
            <span className="text-muted-foreground">{d.label}</span>
            <span className="ml-auto font-mono font-medium text-foreground">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---- Chaos survival gauge (ring) ----
function ChaosGauge({ survived, total }: { survived: number; total: number }) {
  const pct = (survived / total) * 360;
  const allDone = survived === total;
  return (
    <div
      className="relative flex size-16 shrink-0 items-center justify-center rounded-full"
      style={{
        background: `conic-gradient(${allDone ? "#1a8a3c" : "#5e6ad2"} 0deg ${pct}deg, var(--accent) ${pct}deg 360deg)`,
      }}
    >
      <div className="absolute inset-[8px] flex items-center justify-center rounded-full bg-card">
        <Bug className={cn("size-5", allDone ? "text-success" : "text-brand")} strokeWidth={1.75} />
      </div>
    </div>
  );
}
