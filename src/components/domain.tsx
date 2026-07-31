import { cn } from "@/lib/utils";
import type { AuthStatus, Priority, RunPhase, ChaosEventType } from "@/lib/types";
import { Check, Loader2, X, Zap, ShieldCheck, Bug, Eye, Clock } from "lucide-react";

const statusStyles: Record<AuthStatus, { label: string; cls: string; dot: string }> = {
  pending: { label: "Pending", cls: "text-warning bg-warning/10", dot: "bg-warning" },
  in_review: { label: "In Review", cls: "text-[#7aa2ff] bg-[#5e6ad2]/15", dot: "bg-[#7aa2ff]" },
  awaiting_human: { label: "Awaiting Human", cls: "text-brand bg-brand/15", dot: "bg-brand" },
  approved: { label: "Approved", cls: "text-success bg-success/10", dot: "bg-success" },
  submitted: { label: "Submitted", cls: "text-success bg-success/10", dot: "bg-success" },
  denied: { label: "Denied", cls: "text-danger bg-danger/10", dot: "bg-danger" },
};

export function StatusPill({
  status,
  className,
}: {
  status: AuthStatus;
  className?: string;
}) {
  const s = statusStyles[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium",
        s.cls,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", s.dot)} />
      {s.label}
    </span>
  );
}

const priorityStyles: Record<Priority, { label: string; cls: string }> = {
  urgent: { label: "Urgent", cls: "text-danger bg-danger/10" },
  high: { label: "High", cls: "text-warning bg-warning/10" },
  standard: { label: "Standard", cls: "text-muted-foreground bg-accent" },
  low: { label: "Low", cls: "text-muted-foreground bg-accent" },
};

export function PriorityPill({
  priority,
  className,
}: {
  priority: Priority;
  className?: string;
}) {
  const p = priorityStyles[priority];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide",
        p.cls,
        className,
      )}
    >
      {p.label}
    </span>
  );
}

const phaseConfig: Record<RunPhase, { label: string; cls: string; icon: typeof Zap }> = {
  idle: { label: "Idle", cls: "text-muted-foreground bg-accent", icon: Clock },
  initializing: { label: "Initializing", cls: "text-[#7aa2ff] bg-[#5e6ad2]/10", icon: Loader2 },
  reading_ehr: { label: "Reading EHR", cls: "text-[#7aa2ff] bg-[#5e6ad2]/10", icon: Eye },
  opening_portal: { label: "Opening Portal", cls: "text-[#7aa2ff] bg-[#5e6ad2]/10", icon: Bug },
  filling_form: { label: "Filling Form", cls: "text-[#7aa2ff] bg-[#5e6ad2]/10", icon: Zap },
  chaos_hit: { label: "Chaos Hit", cls: "text-warning bg-warning/10", icon: Bug },
  adapting: { label: "Adapting", cls: "text-warning bg-warning/10", icon: Loader2 },
  awaiting_approval: { label: "Awaiting Approval", cls: "text-brand bg-brand/10", icon: ShieldCheck },
  submitting: { label: "Submitting", cls: "text-[#7aa2ff] bg-[#5e6ad2]/10", icon: Loader2 },
  complete: { label: "Complete", cls: "text-success bg-success/10", icon: Check },
  failed: { label: "Failed", cls: "text-danger bg-danger/10", icon: X },
};

export function PhaseBadge({ phase, className }: { phase: RunPhase; className?: string }) {
  const p = phaseConfig[phase];
  const Icon = p.icon;
  const isActive = phase === "initializing" || phase === "reading_ehr" || phase === "opening_portal" || phase === "filling_form" || phase === "submitting" || phase === "adapting";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium",
        p.cls,
        className,
      )}
    >
      <Icon
        className={cn("size-3", isActive && "animate-spin")}
        strokeWidth={2.5}
      />
      {p.label}
    </span>
  );
}

export function phaseLabel(phase: RunPhase): string {
  return phaseConfig[phase].label;
}

export function ChaosBadge({
  type,
  className,
}: {
  type: ChaosEventType;
  className?: string;
}) {
  const labels: Record<ChaosEventType, string> = {
    move_submit: "Button moved",
    label_change: "Label changed",
    modal_interruption: "Modal popup",
    hide_field: "Field hidden",
    dropdown_shuffle: "Dropdown shuffled",
    validation_surprise: "Validation surprise",
    cookie_banner: "Cookie banner",
    slow_loading: "Slow loading",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md bg-warning/10 px-2 py-0.5 text-[11px] font-medium text-warning",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-warning" />
      {labels[type]}
    </span>
  );
}
