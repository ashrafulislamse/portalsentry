"use client";

import { Shell } from "@/components/shell";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { CHAOS_EVENTS, patients } from "@/lib/data";
import { coastyModePublic } from "@/lib/coasty";
import { Zap, Bug, Building2, SlidersHorizontal, Check } from "lucide-react";

export default function SettingsPage() {
  return (
    <Shell>
      <div className="mx-auto max-w-4xl px-8 py-10">
        <h1 className="text-lg font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Configure payers, chaos events, the Coasty API, and workflow rules.
        </p>

        <Tabs defaultValue="payers" className="mt-6 w-full">
          <TabsList>
            <TabsTrigger value="payers">
              <Building2 className="size-4" strokeWidth={1.75} />
              Payers
            </TabsTrigger>
            <TabsTrigger value="chaos">
              <Bug className="size-4" strokeWidth={1.75} />
              Chaos Events
            </TabsTrigger>
            <TabsTrigger value="api">
              <Zap className="size-4" strokeWidth={1.75} />
              Coasty API
            </TabsTrigger>
            <TabsTrigger value="rules">
              <SlidersHorizontal className="size-4" strokeWidth={1.75} />
              Workflow Rules
            </TabsTrigger>
          </TabsList>

          {/* Payers */}
          <TabsContent value="payers" className="mt-4">
            <div className="overflow-hidden rounded-xl border border-hairline bg-card">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-hairline text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                    <th className="px-3 py-2.5 font-medium">Payer</th>
                    <th className="px-3 py-2.5 font-medium">Portal URL</th>
                    <th className="px-3 py-2.5 font-medium">Auth method</th>
                    <th className="px-3 py-2.5 font-medium">Active cases</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from(new Set(patients.map((p) => p.payer))).map((payer) => {
                    const n = patients.filter((p) => p.payer === payer).length;
                    return (
                      <tr key={payer} className="border-b border-hairline last:border-0">
                        <td className="px-3 py-3 font-medium text-foreground">{payer}</td>
                        <td className="px-3 py-3 font-mono text-[12px] text-muted-foreground">/portal?patient=…</td>
                        <td className="px-3 py-3 text-muted-foreground">Form-based</td>
                        <td className="px-3 py-3 font-mono text-[12px] text-foreground">{n}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Button variant="outline" size="sm" className="mt-3">
              + Add payer
            </Button>
          </TabsContent>

          {/* Chaos Events */}
          <TabsContent value="chaos" className="mt-4">
            <div className="space-y-2">
              {CHAOS_EVENTS.map((e, i) => (
                <div
                  key={e.type}
                  className="flex items-center justify-between rounded-lg border border-hairline bg-card px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[11px] text-warning">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <div className="text-[13px] font-medium text-foreground">{e.label}</div>
                      <div className="text-[11px] text-muted-foreground">{e.description}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-[11px] text-muted-foreground">
                      t+{e.triggerAt}s
                    </span>
                    <Switch defaultChecked />
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* Coasty API */}
          <TabsContent value="api" className="mt-4">
            <div className="space-y-4 rounded-xl border border-hairline bg-card p-5">
              <div className="flex items-center justify-between rounded-lg border border-hairline bg-accent/40 px-3 py-2">
                <span className="text-[12px] text-muted-foreground">Connection mode</span>
                <span
                  className={`flex items-center gap-1.5 text-[12px] font-medium ${
                    coastyModePublic === "live"
                      ? "text-success"
                      : coastyModePublic === "test" || coastyModePublic === "vps"
                        ? "text-brand"
                        : "text-warning"
                  }`}
                >
                  <span
                    className={`size-1.5 rounded-full ${
                      coastyModePublic === "live"
                        ? "bg-success"
                        : coastyModePublic === "test" || coastyModePublic === "vps"
                          ? "bg-brand"
                          : "bg-warning"
                    }`}
                  />
                  {coastyModePublic === "vps"
                    ? "VPS runner (self-hosted browser-use — $0 + LLM tokens)"
                    : coastyModePublic === "live"
                      ? "Live (API key set)"
                      : coastyModePublic === "test"
                        ? "Sandbox (test key — $0 billing)"
                        : "Sim mode (no key)"}
                </span>
              </div>

              <SettingField
                label="API key"
                value={
                  coastyModePublic === "vps"
                    ? "Not used — runner auth via X-Runner-Key"
                    : coastyModePublic === "live"
                      ? "•••••••••••• (live)"
                      : coastyModePublic === "test"
                        ? "•••••••••••• (sandbox)"
                        : "Not set — using sim mode"
                }
                mono
              />
              <SettingField
                label="Base URL"
                value={coastyModePublic === "vps" ? "Self-hosted runner (your VPS)" : "https://coasty.ai"}
                mono
              />
              <SettingField
                label={coastyModePublic === "vps" ? "Run cost" : "Credit balance"}
                value={coastyModePublic === "vps" ? "$0.00 per run — LLM tokens only" : "$100.00"}
                mono
              />

              <div>
                <div className="mb-1.5 text-[12px] font-medium text-foreground">Master prompt</div>
                <textarea
                  readOnly
                  className="h-32 w-full resize-none rounded-lg border border-hairline bg-accent/40 p-3 font-mono text-[11px] text-muted-foreground"
                  value={coastyModePublic === "vps" ? `You are PortalSentry's computer-use agent. You operate a real Chromium browser.

MISSION: Complete a prior-authorization workflow — read the patient record
from the EHR, fill the payer portal's prior-auth form, and submit it AFTER
a human approves.

STEP 1 — READ THE EHR (/patient/[id])
STEP 2 — FILL THE PRIOR-AUTH FORM (/portal?patient=[id]) — chaos-resilient:
  submit may move · labels may change · session-timeout modal · accordions
  · shuffled dropdowns · validation surprises. Match by meaning, never position.
STEP 3 — PAUSE PROTOCOL: when only Submit remains, emit "await human approval".
STEP 4 — AFTER RESUME: click Submit, read the reference (AC-…), end with
  "Reference number captured: <ref>" (NONE on failure).`
                    : `You are an automation agent using Coasty. Complete the following prior-authorization workflow:

1. Open the mock EHR at /patient/[id]
2. Read patient details (name, DOB, member ID, ICD-10, CPT, provider…)
3. Open the payer portal at /portal?patient=[id]
4. Fill every field. The portal may change — read the screen, adapt.
5. STOP before Submit — await human approval.
6. After approval, Submit and capture the reference number.`}
                />
              </div>

              <Button variant="outline" size="sm">
                <Check className="size-3.5" strokeWidth={2} />
                Test connection
              </Button>
            </div>
          </TabsContent>

          {/* Workflow Rules */}
          <TabsContent value="rules" className="mt-4">
            <div className="space-y-2">
              {[
                { label: "Require human approval before submit", desc: "Coasty pauses at Submit for clinical review.", on: true },
                { label: "Capture screenshot on every step", desc: "Stored in the audit trail for compliance.", on: true },
                { label: "Retry on navigation failure", desc: "Re-read screen up to 3 times before failing.", on: true },
                { label: "Auto-retry on chaos recovery", desc: "If a chaos event fires, re-read and continue automatically.", on: true },
                { label: "Allow submit without approval (demo only)", desc: "Skip the human checkpoint. Off for production.", on: false },
              ].map((r) => (
                <div
                  key={r.label}
                  className="flex items-center justify-between rounded-lg border border-hairline bg-card px-4 py-3"
                >
                  <div>
                    <div className="text-[13px] font-medium text-foreground">{r.label}</div>
                    <div className="text-[11px] text-muted-foreground">{r.desc}</div>
                  </div>
                  <Switch defaultChecked={r.on} />
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Shell>
  );
}

function SettingField({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <div className="mb-1.5 text-[12px] font-medium text-foreground">{label}</div>
      <Input readOnly value={value} className={mono ? "font-mono text-[12px]" : "text-[12px]"} />
    </div>
  );
}
