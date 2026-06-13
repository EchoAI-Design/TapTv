"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown, Cpu, Check, Lock } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { allModels, getModel, getProvider } from "@/lib/ai/registry";
import type { ModelCapability } from "@/types";
import { cn } from "@/lib/utils";

interface ModelSelectorProps {
  value: string;
  onChange: (modelId: string) => void;
  capability?: ModelCapability;
  className?: string;
  compact?: boolean;
}

export function ModelSelector({
  value,
  onChange,
  capability,
  className,
  compact,
}: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = getModel(value);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const models = capability
    ? allModels.filter((m) => m.capabilities.includes(capability))
    : allModels;

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex w-full items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-left text-xs text-white/85 transition-colors hover:bg-white/8",
          compact && "py-1",
        )}
      >
        <Cpu className="h-3.5 w-3.5 text-[var(--violet)]" />
        <span className="flex-1 truncate">{current?.name ?? "Select model"}</span>
        {current?.badge && (
          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/60">
            {current.badge}
          </span>
        )}
        <ChevronDown className="h-3.5 w-3.5 text-white/40" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="glass-strong absolute z-50 mt-1.5 max-h-72 w-64 overflow-y-auto rounded-xl p-1.5 shadow-float"
          >
            {models.map((m) => {
              const provider = getProvider(m.provider);
              const selected = m.id === value;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={!provider.configured}
                  onClick={() => {
                    onChange(m.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
                    provider.configured ? "hover:bg-white/8" : "cursor-not-allowed opacity-45",
                    selected && "bg-white/10",
                  )}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5 text-white/90">
                      {m.name}
                      {m.badge && (
                        <span className="rounded bg-white/10 px-1 text-[9px] text-white/55">
                          {m.badge}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1 text-[10px] text-white/40">
                      {provider.name}
                      {!provider.configured && (
                        <span className="inline-flex items-center gap-0.5 text-[var(--status-warn)]">
                          <Lock className="h-2.5 w-2.5" /> not configured
                        </span>
                      )}
                      <span className="ml-auto text-white/35">{m.baseCost} cr</span>
                    </div>
                  </div>
                  {selected && <Check className="h-3.5 w-3.5 text-[var(--violet)]" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
