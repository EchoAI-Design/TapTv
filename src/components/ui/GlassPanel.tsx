import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";

interface GlassPanelProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "soft" | "strong";
  inset?: boolean;
}

export function GlassPanel({
  variant = "default",
  inset = false,
  className,
  children,
  ...props
}: GlassPanelProps) {
  return (
    <div
      className={cn(
        variant === "soft" && "glass-soft",
        variant === "strong" && "glass-strong",
        variant === "default" && "glass",
        "rounded-2xl",
        inset && "shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
