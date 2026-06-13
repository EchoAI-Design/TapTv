"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  NODE_DEFS,
  type NodeCategory,
} from "@/lib/workflow/nodeDefs";
import type { WorkflowNodeType } from "@/types";
import { cn } from "@/lib/utils";

type NodeMenuPlacement = "above" | "below";

interface NodeMenuProps {
  x: number;
  y: number;
  placement?: NodeMenuPlacement;
  gap?: number;
  onPick: (type: WorkflowNodeType) => void;
  onClose: () => void;
}

export function NodeMenu({ x, y, placement = "below", gap = 12, onPick, onClose }: NodeMenuProps) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<NodeCategory>("generate");
  const isAbove = placement === "above";

  const defs = Object.values(NODE_DEFS).filter((definition) =>
    query
      ? definition.label.toLowerCase().includes(query.toLowerCase()) ||
        definition.description.toLowerCase().includes(query.toLowerCase())
      : definition.category === cat,
  );

  return (
    <>
      <div
        className="fixed inset-0 z-40"
        onClick={onClose}
        onContextMenu={(event) => {
          event.preventDefault();
          onClose();
        }}
      />
      <div
        data-workflow-menu
        className="absolute z-50"
        style={{
          left: x,
          top: y,
          transform: isAbove ? `translate(-50%, calc(-100% - ${gap}px))` : `translate(-50%, ${gap}px)`,
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: isAbove ? 8 : -8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.14, ease: "easeOut" }}
          className="glass-strong flex w-[300px] flex-col rounded-2xl p-2 shadow-float"
          style={{ transformOrigin: isAbove ? "bottom center" : "top center" }}
        >
          <div className="mb-2 flex items-center gap-2 rounded-lg bg-black/30 px-2.5 py-1.5 ring-1 ring-white/8">
            <Search className="h-3.5 w-3.5 text-white/40" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search nodes..."
              className="w-full bg-transparent text-xs text-white/85 outline-none placeholder:text-white/30"
            />
          </div>

          {!query && (
            <div className="mb-2 flex gap-1 overflow-x-auto no-scrollbar">
              {CATEGORY_ORDER.map((category) => (
                <button
                  key={category}
                  onClick={() => setCat(category)}
                  className={cn(
                    "shrink-0 rounded-lg px-2.5 py-1 text-[11px] transition-colors",
                    cat === category ? "bg-white/12 text-white" : "text-white/50 hover:bg-white/6",
                  )}
                >
                  {CATEGORY_LABELS[category]}
                </button>
              ))}
            </div>
          )}

          <div className="max-h-72 space-y-0.5 overflow-y-auto pr-0.5">
            {defs.map((definition) => (
              <button
                key={definition.type}
                onClick={() => onPick(definition.type)}
                className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/8"
              >
                <span
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-lg"
                  style={{ background: `color-mix(in srgb, ${definition.accent} 22%, transparent)` }}
                >
                  <definition.icon className="h-3.5 w-3.5" style={{ color: definition.accent }} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-medium text-white/90">{definition.label}</span>
                  <span className="block truncate text-[10px] text-white/40">{definition.description}</span>
                </span>
              </button>
            ))}
            {defs.length === 0 && (
              <div className="px-2 py-6 text-center text-xs text-white/40">No nodes found</div>
            )}
          </div>
        </motion.div>
      </div>
    </>
  );
}
