"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  hint?: string;
  actions?: ReactNode;
  className?: string;
  aurora?: boolean;
}

export function EmptyState({
  icon,
  title,
  description,
  hint,
  actions,
  className,
  aurora = true,
}: EmptyStateProps) {
  return (
    <div className={cn("pointer-events-none relative grid h-full w-full place-items-center", className)}>
      {aurora && <div className="aurora opacity-60" />}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="pointer-events-auto relative z-10 flex max-w-md flex-col items-center text-center"
      >
        {icon && (
          <div className="mb-5 grid h-16 w-16 place-items-center rounded-2xl glass shadow-soft">
            {icon}
          </div>
        )}
        <h3 className="text-lg font-semibold text-white/90">{title}</h3>
        {description && <p className="mt-2 text-sm text-white/50">{description}</p>}
        {hint && (
          <p className="mt-4 rounded-full glass-soft px-3 py-1 text-xs text-white/45">{hint}</p>
        )}
        {actions && <div className="mt-6 flex items-center gap-3">{actions}</div>}
      </motion.div>
    </div>
  );
}
