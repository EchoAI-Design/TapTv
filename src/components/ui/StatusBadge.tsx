import { cn } from "@/lib/utils";
import type { TaskStatus } from "@/types";
import { Check, CircleDashed, Loader2, X, Clock } from "lucide-react";

const CONFIG: Record<
  TaskStatus,
  { label: string; color: string; bg: string; icon: typeof Check; spin?: boolean }
> = {
  idle: { label: "Idle", color: "var(--status-idle)", bg: "rgba(255,255,255,0.06)", icon: CircleDashed },
  queued: { label: "Queued", color: "var(--status-warn)", bg: "rgba(255,196,107,0.12)", icon: Clock },
  running: { label: "Running", color: "var(--status-run)", bg: "rgba(91,140,255,0.14)", icon: Loader2, spin: true },
  success: { label: "Success", color: "var(--status-success)", bg: "rgba(67,217,163,0.14)", icon: Check },
  error: { label: "Failed", color: "var(--status-error)", bg: "rgba(255,107,129,0.14)", icon: X },
};

export function StatusBadge({
  status,
  showLabel = true,
  className,
}: {
  status: TaskStatus;
  showLabel?: boolean;
  className?: string;
}) {
  const c = CONFIG[status];
  const Icon = c.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium",
        className,
      )}
      style={{ color: c.color, background: c.bg }}
    >
      <Icon className={cn("h-3 w-3", c.spin && "animate-spin")} />
      {showLabel && c.label}
    </span>
  );
}
