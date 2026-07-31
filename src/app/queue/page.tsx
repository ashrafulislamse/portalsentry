"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Shell } from "@/components/shell";
import { StatusPill, PriorityPill } from "@/components/domain";
import { Input } from "@/components/ui/input";
import { patients } from "@/lib/data";
import { Search, ArrowUpRight, AlertTriangle, Clock } from "lucide-react";
import type { AuthStatus } from "@/lib/types";

const statusCounts: { key: AuthStatus; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "in_review", label: "In Review" },
  { key: "submitted", label: "Submitted" },
  { key: "denied", label: "Denied" },
];

export default function QueuePage() {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
        p.caseId.toLowerCase().includes(q) ||
        p.payer.toLowerCase().includes(q),
    );
  }, [query]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of patients) c[p.status] = (c[p.status] ?? 0) + 1;
    return c;
  }, []);

  return (
    <Shell>
      <div className="flex min-h-[calc(100vh-3.5rem)]">
        {/* Left rail — payer filters */}
        <div className="hidden w-52 shrink-0 border-r border-hairline p-4 lg:block">
          <div className="mb-3 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            Payers
          </div>
          <div className="space-y-1">
            {Array.from(new Set(patients.map((p) => p.payer))).map((payer) => {
              const n = patients.filter((p) => p.payer === payer).length;
              return (
                <button
                  key={payer}
                  className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <span className="truncate">{payer}</span>
                  <span className="font-mono text-[11px] text-muted-foreground">{n}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 mb-3 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            Priority
          </div>
          <div className="space-y-1">
            {["urgent", "high", "standard"].map((pr) => {
              const n = patients.filter((p) => p.priority === pr).length;
              return (
                <button
                  key={pr}
                  className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] capitalize text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <span>{pr}</span>
                  <span className="font-mono text-[11px] text-muted-foreground">{n}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center — queue table */}
        <div className="min-w-0 flex-1 p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <h1 className="text-lg font-semibold tracking-tight">Prior Authorization Queue</h1>
              <p className="text-[13px] text-muted-foreground">
                {patients.length} cases · Memorial Hospital
              </p>
            </div>
            <div className="relative w-64">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.75}
              />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search patient, case ID, payer…"
                className="pl-8"
              />
            </div>
          </div>

          {/* Stat chips */}
          <div className="mb-4 flex flex-wrap gap-2">
            {statusCounts.map((s) => (
              <div
                key={s.key}
                className="flex items-center gap-2 rounded-lg border border-hairline bg-card px-3 py-1.5"
              >
                <span className="text-[11px] text-muted-foreground">{s.label}</span>
                <span className="font-mono text-[13px] font-medium tnum">
                  {counts[s.key] ?? 0}
                </span>
              </div>
            ))}
            <div className="ml-auto flex items-center gap-2 rounded-lg border border-hairline bg-card px-3 py-1.5">
              <span className="text-[11px] text-muted-foreground">Avg submit</span>
              <span className="font-mono text-[13px] font-medium tnum text-success">
                2m 14s
              </span>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-hidden rounded-xl border border-hairline bg-card">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-hairline text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2.5 font-medium">Case ID</th>
                  <th className="px-3 py-2.5 font-medium">Patient</th>
                  <th className="px-3 py-2.5 font-medium">DOB</th>
                  <th className="px-3 py-2.5 font-medium">Payer</th>
                  <th className="px-3 py-2.5 font-medium">Procedure</th>
                  <th className="px-3 py-2.5 font-medium">Priority</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="px-3 py-2.5 font-medium">Via</th>
                  <th className="px-3 py-2.5"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr
                    key={p.id}
                    className="group border-b border-hairline transition-colors last:border-0 hover:bg-accent/50"
                  >
                    <td className="px-3 py-3 font-mono text-[12px] text-muted-foreground">
                      {p.caseId}
                    </td>
                    <td className="px-3 py-3">
                      <Link
                        href={`/patient/${p.id}`}
                        className="font-medium text-foreground hover:text-brand-hover"
                      >
                        {p.firstName} {p.lastName}
                      </Link>
                    </td>
                    <td className="px-3 py-3 font-mono text-[12px] text-muted-foreground">
                      {p.dob}
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">{p.payer}</td>
                    <td className="px-3 py-3">
                      <span className="font-mono text-[12px] text-foreground">
                        {p.order.cpt}
                      </span>
                      <span className="ml-2 text-[12px] text-muted-foreground">
                        {p.order.cptDescription.length > 28
                          ? p.order.cptDescription.slice(0, 28) + "…"
                          : p.order.cptDescription}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <PriorityPill priority={p.priority} />
                    </td>
                    <td className="px-3 py-3">
                      <StatusPill status={p.status} />
                    </td>
                    <td className="px-3 py-3 text-[12px] text-muted-foreground">
                      {p.submittedVia ?? "—"}
                    </td>
                    <td className="px-3 py-3">
                      <Link
                        href={`/patient/${p.id}`}
                        className="inline-flex items-center text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                      >
                        <ArrowUpRight className="size-4" strokeWidth={1.75} />
                      </Link>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-3 py-10 text-center text-muted-foreground">
                      No cases match “{query}”.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right rail — Today summary */}
        <div className="hidden w-72 shrink-0 border-l border-hairline p-5 xl:block">
          <div className="mb-3 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            Today
          </div>
          <div className="space-y-3">
            <div className="rounded-xl border border-hairline bg-card p-4">
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-muted-foreground">Cases this week</span>
                <span className="font-mono text-[15px] font-medium tnum">
                  {patients.length}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-danger/30 bg-danger/5 p-4">
              <div className="mb-2 flex items-center gap-2">
                <AlertTriangle className="size-4 text-danger" strokeWidth={1.75} />
                <span className="text-[12px] font-medium text-danger">SLA at risk</span>
              </div>
              <div className="text-[13px] font-medium text-foreground">
                John Doe — surgery in 48h
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                Knee replacement (CPT 27447) prior auth pending. Submit today or surgery
                date slips.
              </p>
              <Link
                href="/patient/john-doe"
                className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-brand-hover"
              >
                Open case <ArrowUpRight className="size-3.5" strokeWidth={2} />
              </Link>
            </div>

            <div className="rounded-xl border border-hairline bg-card p-4">
              <div className="mb-2 flex items-center gap-2 text-muted-foreground">
                <Clock className="size-3.5" strokeWidth={1.75} />
                <span className="text-[12px]">Median time to submit</span>
              </div>
              <div className="font-mono text-[15px] font-medium tnum text-foreground">
                2m 14s
              </div>
              <div className="mt-1 text-[11px] text-success">↓ 94% vs manual (38m)</div>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
