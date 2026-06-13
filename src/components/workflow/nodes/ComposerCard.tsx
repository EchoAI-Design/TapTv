"use client";

import { useState } from "react";
import { Loader2, ArrowUp, Wand2, Play, Camera, Film, AlertCircle } from "lucide-react";
import type { NodeBodyProps } from "./NodeParts";
import { NODE_DEFS, type NodeParamDef } from "@/lib/workflow/nodeDefs";
import { useWorkflowStore } from "@/stores/useWorkflowStore";
import { mockProvider } from "@/lib/ai/providers/mockProvider";
import { aspectCss, aspectDimensions } from "@/lib/workflow/aspect";
import { NodeActionRow } from "./NodeActionRow";
import { cn } from "@/lib/utils";

const TABS = ["描述", "对话"] as const;

export function ComposerCard({ id, data }: NodeBodyProps) {
  const def = NODE_DEFS[data.type];
  const runNode = useWorkflowStore((s) => s.runNode);
  const updateParam = useWorkflowStore((s) => s.updateNodeParam);
  const [tab, setTab] = useState<(typeof TABS)[number]>("描述");
  const [enhancing, setEnhancing] = useState(false);

  const primary = def.params.find((p) => p.type === "textarea");
  const chips = def.params.filter((p) => p !== primary);
  const running = data.status === "running";

  const aspect = (data.params.aspect as string) ?? "9:16";
  const dims = aspectDimensions(aspect);
  const result = data.result;
  const showMedia = result && (result.kind === "image" || result.kind === "video") && result.src;
  const isVideoCap = def.capability === "video";

  const enhance = async () => {
    if (!primary) return;
    setEnhancing(true);
    const out = await mockProvider.enhancePrompt({ prompt: (data.params[primary.key] as string) || "" });
    updateParam(id, primary.key, out);
    setEnhancing(false);
  };

  return (
    <div className="w-full">
      {/* result preview */}
      {showMedia && (
        <div className="relative overflow-hidden border-b border-white/8" style={{ aspectRatio: aspectCss(aspect) }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={result!.src} alt={data.label} className="h-full w-full object-cover" />
          {result!.kind === "video" && (
            <div className="absolute inset-0 grid place-items-center">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-black/45 backdrop-blur-sm">
                <Play className="h-4 w-4 fill-white/90 text-white/90" />
              </span>
            </div>
          )}
          <span className="absolute right-2 top-2 rounded bg-black/55 px-1.5 py-0.5 font-mono text-[9px] text-white/70">
            {dims.label}
          </span>
        </div>
      )}

      {/* running / error states */}
      {running && (
        <div className="px-3 pt-2.5">
          <div className="flex items-center gap-1.5 text-[10px] text-white/60">
            <Loader2 className="h-3 w-3 animate-spin text-[var(--status-run)]" />
            生成中 {data.progress}%
          </div>
          <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-[var(--status-run)] transition-all" style={{ width: `${data.progress}%` }} />
          </div>
        </div>
      )}
      {data.status === "error" && (
        <div className="mx-3 mt-2.5 flex items-center gap-1.5 rounded-lg bg-[var(--status-error)]/12 px-2 py-1.5 text-[10px] text-[var(--status-error)]">
          <AlertCircle className="h-3 w-3" />
          {data.error ?? "生成失败"}
        </div>
      )}

      {/* tabs */}
      <div className="flex items-center gap-1 px-2.5 pt-2.5">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "rounded-lg px-2.5 py-1 text-[11px] transition-colors",
              tab === t ? "bg-white/12 text-white" : "text-white/45 hover:bg-white/6",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {/* primary prompt */}
      {primary && (
        <div className="px-2.5 pt-2">
          <textarea
            value={(data.params[primary.key] as string) ?? ""}
            placeholder={primary.placeholder ?? "描述你想生成的内容…"}
            onChange={(e) => updateParam(id, primary.key, e.target.value)}
            onPointerDown={(e) => e.stopPropagation()}
            className="nodrag max-h-32 min-h-[56px] w-full resize-none rounded-xl bg-black/30 px-2.5 py-2 text-[11px] leading-relaxed text-white/85 outline-none ring-1 ring-white/8 focus:ring-[var(--violet)]/40 placeholder:text-white/30"
          />
        </div>
      )}

      {/* config chips */}
      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 px-2.5 pt-2">
          {chips.map((p) => (
            <ConfigChip key={p.key} id={id} def={p} value={data.params[p.key]} />
          ))}
        </div>
      )}

      {/* action bar */}
      <div className="flex items-center gap-1.5 px-2.5 pb-2.5 pt-2.5">
        <span className="inline-flex items-center gap-1 rounded-lg bg-white/6 px-2 py-1 text-[10px] text-white/55">
          <Camera className="h-3 w-3" /> 摄像机
        </span>
        <span className="inline-flex items-center gap-1 rounded-lg bg-white/6 px-2 py-1 text-[10px] text-white/55">
          {isVideoCap ? <Film className="h-3 w-3" /> : null} 1张
        </span>
        <span className="ml-auto inline-flex items-center gap-0.5 text-[10px] text-white/50">
          ⚡ {data.estimatedCredits ?? 0}
        </span>
        {primary && (
          <button
            onClick={enhance}
            disabled={enhancing || running}
            title="增强提示词"
            className="grid h-7 w-7 place-items-center rounded-lg bg-white/8 text-white/70 transition-colors hover:bg-white/14 disabled:opacity-40"
          >
            <Wand2 className={cn("h-3.5 w-3.5", enhancing && "animate-pulse")} />
          </button>
        )}
        <button
          onClick={() => runNode(id)}
          disabled={running}
          title="生成"
          className="btn-accent grid h-7 w-7 place-items-center rounded-lg transition-transform active:scale-95 disabled:opacity-50"
        >
          {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowUp className="h-3.5 w-3.5" />}
        </button>
      </div>

      <NodeActionRow id={id} data={data} />
    </div>
  );
}

function ConfigChip({ id, def, value }: { id: string; def: NodeParamDef; value: unknown }) {
  const update = useWorkflowStore((s) => s.updateNodeParam);
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  const base =
    "nodrag rounded-lg bg-white/6 px-2 py-1 text-[10px] text-white/70 outline-none ring-1 ring-transparent focus:ring-[var(--violet)]/40 hover:bg-white/10";

  if (def.type === "select" || def.type === "aspect") {
    return (
      <select value={(value as string) ?? def.options?.[0]} onChange={(e) => update(id, def.key, e.target.value)} onPointerDown={stop} className={base} title={def.label}>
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
      <label className="inline-flex items-center gap-1 rounded-lg bg-white/6 px-2 py-1 text-[10px] text-white/55">
        {def.label}
        <input
          type="number"
          value={(value as number) ?? 0}
          onChange={(e) => update(id, def.key, Number(e.target.value))}
          onPointerDown={stop}
          className="nodrag w-10 bg-transparent text-white/85 outline-none"
        />
      </label>
    );
  }
  return (
    <input
      value={(value as string) ?? ""}
      placeholder={def.label}
      onChange={(e) => update(id, def.key, e.target.value)}
      onPointerDown={stop}
      className={cn(base, "w-24 placeholder:text-white/30")}
    />
  );
}
