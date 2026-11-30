import { cn } from "@/lib/utils";

// Shared actor chip used by the audit report (and reusable elsewhere).
// Mission Control has its own inline version with the same styling.

export function ActorChip({ actor }: { actor: "coasty" | "human" | "chaos" | "system" }) {
  const cfg = {
    coasty: { label: "Coasty", cls: "bg-brand/15 text-brand" },
    human: { label: "Human", cls: "bg-[#7aa2ff]/15 text-[#7aa2ff]" },
    chaos: { label: "Chaos", cls: "bg-warning/15 text-warning" },
    system: { label: "System", cls: "bg-muted-foreground/15 text-muted-foreground" },
  }[actor];
  return (
    <span
      className={cn(
        "inline-flex rounded px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase",
        cfg.cls,
      )}
    >
      {cfg.label}
    </span>
  );
}
