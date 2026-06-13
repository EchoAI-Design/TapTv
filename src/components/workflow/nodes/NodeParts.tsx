"use client";

import { Play, Loader2, AlertCircle } from "lucide-react";
import type { WorkflowNodeData } from "@/types";
import { NODE_DEFS, type NodeParamDef } from "@/lib/workflow/nodeDefs";
import { useWorkflowStore } from "@/stores/useWorkflowStore";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import { cn } from "@/lib/utils";

export interface NodeBodyProps {
  id: string;
  data: WorkflowNodeData;
}

function ParamField({ id, def, value }: { id: string; def: NodeParamDef; value: unknown }) {
  const update = useWorkflowStore((s) => s.updateNodeParam);
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  const base =
    "w-full rounded-lg bg-black/30 px-2 py-1.5 text-[11px] text-white/85 outline-none ring-1 ring-white/8 focus:ring-[var(--violet)]/40 placeholder:text-white/30 nodrag";

  if (def.type === "textarea") {
    return (
      <textarea
        value={(value as string) ?? ""}
        placeholder={def.placeholder}
        onChange={(e) => update(id, def.key, e.target.value)}
        onPointerDown={stop}
        className={cn(base, "min-h-[44px] resize-none")}
      />
    );
  }
  if (def.type === "select" || def.type === "aspect") {
    return (
      <select
        value={(value as string) ?? def.options?.[0]}
        onChange={(e) => update(id, def.key, e.target.value)}
        onPointerDown={stop}
        className={base}
      >
        {def.options?.map((o) => (
          <option key={o} value={o} className="bg-[var(--bg-2)]">
            {o}
          </option>
        ))}
      </select>
    );
  }
  if (def.type === "number") {
    return (
      <input
        type="number"
        value={(value as number) ?? 0}
        onChange={(e) => update(id, def.key, Number(e.target.value))}
        onPointerDown={stop}
        className={base}
      />
    );
  }
  return (
    <input
      value={(value as string) ?? ""}
      placeholder={def.placeholder}
      onChange={(e) => update(id, def.key, e.target.value)}
      onPointerDown={stop}
      className={base}
    />
  );
}

export function ParamFields({ id, data, only }: NodeBodyProps & { only?: string[] }) {
  const def = NODE_DEFS[data.type];
  const expertise = useWorkspaceStore((s) => s.expertise);
  let params = def.params;
  if (only) params = params.filter((p) => only.includes(p.key));
  else if (expertise === "simple") params = params.slice(0, 2);
  if (params.length === 0) return null;
  return (
    <div className="space-y-1.5">
      {params.map((p) => (
        <div key={p.key}>
          <label className="mb-0.5 block text-[9px] uppercase tracking-wider text-white/35">
            {p.label}
          </label>
          <ParamField id={id} def={p} value={data.params[p.key]} />
        </div>
      ))}
    </div>
  );
}

export function ResultPreview({ data }: { data: WorkflowNodeData }) {
  if (data.status === "running") {
    return (
      <div className="mt-2 overflow-hidden rounded-lg bg-black/30 p-2">
        <div className="flex items-center gap-1.5 text-[10px] text-white/60">
          <Loader2 className="h-3 w-3 animate-spin text-[var(--status-run)]" />
          Generating… {data.progress}%
        </div>
        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[var(--status-run)] transition-all"
            style={{ width: `${data.progress}%` }}
          />
        </div>
      </div>
    );
  }
  if (data.status === "error") {
    return (
      <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-[var(--status-error)]/12 px-2 py-1.5 text-[10px] text-[var(--status-error)]">
        <AlertCircle className="h-3 w-3" />
        {data.error ?? "Failed"}
      </div>
    );
  }
  if (!data.result) return null;
  const r = data.result;
  if ((r.kind === "image") && r.src) {
    return (
      <div className="mt-2 overflow-hidden rounded-lg ring-1 ring-white/10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={r.src} alt="result" className="h-24 w-full object-cover" />
      </div>
    );
  }
  if (r.kind === "video" && r.src) {
    return (
      <div className="relative mt-2 overflow-hidden rounded-lg ring-1 ring-white/10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={r.src} alt="result" className="h-24 w-full object-cover" />
        <div className="absolute inset-0 grid place-items-center">
          <Play className="h-6 w-6 fill-white/90 text-white/90" />
        </div>
        {r.duration && (
          <span className="absolute right-1.5 top-1.5 rounded bg-black/55 px-1 text-[9px] text-white/80">
            {r.duration}
          </span>
        )}
      </div>
    );
  }
  if (r.kind === "audio" && r.src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={r.src} alt="waveform" className="mt-2 h-10 w-full rounded-lg bg-black/30 object-contain p-1" />
    );
  }
  if (r.kind === "text" && r.text) {
    return (
      <div className="mt-2 line-clamp-4 rounded-lg bg-black/30 p-2 text-[10px] leading-relaxed text-white/65">
        {r.text}
      </div>
    );
  }
  return null;
}
