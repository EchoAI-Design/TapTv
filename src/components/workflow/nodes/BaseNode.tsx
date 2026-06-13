"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { AnimatePresence } from "framer-motion";
import { Play, Copy, Trash2, Plus } from "lucide-react";
import type { WorkflowNodeData, WorkflowNodeType } from "@/types";
import { NODE_DEFS, HANDLE_COLORS } from "@/lib/workflow/nodeDefs";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useWorkflowStore } from "@/stores/useWorkflowStore";
import { cn } from "@/lib/utils";
import { ParamFields, ResultPreview, type NodeBodyProps } from "./NodeParts";
import { OutputNode } from "./OutputNode";
import { MediaCard } from "./MediaCard";
import { ComposerCard } from "./ComposerCard";
import { StageNode } from "./StageNode";
import { ConnectionMenu, useConnectionMenu } from "@/components/workflow/ConnectionMenu";

type Layout = "image-stage" | "video-stage" | "audio-stage" | "text-stage" | "media" | "composer" | "plain";

const TEXT_STAGE: WorkflowNodeType[] = ["text"];
const IMAGE_STAGE: WorkflowNodeType[] = [
  "image",
  "image-generate",
  "image-to-image",
  "character",
  "inpaint",
  "outpaint",
  "remove-bg",
  "stylize",
  "upscale",
  "output-image",
];
const VIDEO_STAGE: WorkflowNodeType[] = ["video", "text-to-video", "image-to-video", "output-video"];
const AUDIO_STAGE: WorkflowNodeType[] = ["audio", "audio-generate"];
const MEDIA: WorkflowNodeType[] = ["reference"];
const COMPOSER: WorkflowNodeType[] = ["prompt", "script", "storyboard", "shot"];

function layoutFor(type: WorkflowNodeType): Layout {
  if (TEXT_STAGE.includes(type)) return "text-stage";
  if (IMAGE_STAGE.includes(type)) return "image-stage";
  if (VIDEO_STAGE.includes(type)) return "video-stage";
  if (AUDIO_STAGE.includes(type)) return "audio-stage";
  if (MEDIA.includes(type)) return "media";
  if (COMPOSER.includes(type)) return "composer";
  return "plain";
}

const WIDTH: Record<"media" | "composer" | "plain", string> = {
  media: "w-[236px]",
  composer: "w-[272px]",
  plain: "w-[244px]",
};

function PlainBody({ id, data }: NodeBodyProps) {
  if (data.type === "publish" || data.type === "save-asset") {
    return <OutputNode id={id} data={data} />;
  }
  return (
    <>
      <ParamFields id={id} data={data} />
      <ResultPreview data={data} />
    </>
  );
}

function NodeHeader({ data }: NodeBodyProps) {
  const def = NODE_DEFS[data.type];
  const Icon = def.icon;
  return (
    <div className="flex items-center gap-2 border-b border-white/8 px-3 py-2">
      <span
        className="grid h-6 w-6 shrink-0 place-items-center rounded-lg"
        style={{ background: `color-mix(in srgb, ${def.accent} 22%, transparent)` }}
      >
        <Icon className="h-3.5 w-3.5" style={{ color: def.accent }} />
      </span>
      <span className="flex-1 truncate text-xs font-medium text-white/90">{data.label}</span>
      <StatusBadge status={data.status} showLabel={false} />
    </div>
  );
}

function BaseNodeComponent({ id, data, selected }: NodeProps) {
  const d = data as WorkflowNodeData;
  const def = NODE_DEFS[d.type];
  const runNode = useWorkflowStore((s) => s.runNode);
  const removeNode = useWorkflowStore((s) => s.removeNode);
  const duplicateNode = useWorkflowStore((s) => s.duplicateNode);
  const addConnectedNode = useWorkflowStore((s) => s.addConnectedNode);
  const layout = layoutFor(d.type);
  const { menuSide, options, toggleMenu, closeMenu, handleSelect } = useConnectionMenu(
    id,
    d.type,
    addConnectedNode,
  );
  const canRun = def.capability && def.capability !== "none" && def.capability !== "text";

  if (layout === "text-stage") {
    return <StageNode id={id} data={d} selected={!!selected} kind="text" />;
  }
  if (layout === "image-stage") {
    return <StageNode id={id} data={d} selected={!!selected} kind="image" />;
  }
  if (layout === "video-stage") {
    return <StageNode id={id} data={d} selected={!!selected} kind="video" />;
  }
  if (layout === "audio-stage") {
    return <StageNode id={id} data={d} selected={!!selected} kind="audio" />;
  }

  return (
    <div className="relative">
      <div
        className={cn(
          WIDTH[layout as "media" | "composer" | "plain"],
          "overflow-hidden rounded-2xl glass shadow-soft transition-shadow",
          selected ? "ring-2 ring-[var(--violet)]/70 glow-violet" : "ring-1 ring-white/10",
          d.status === "running" && "ring-1 ring-[var(--status-run)]/60",
        )}
      >
        {layout === "media" ? (
          <>
            <Handle
              type="target"
              position={Position.Left}
              id={def.inputs[0]?.id ?? "in"}
              className="!grid !h-6 !w-6 !place-items-center !border !border-white/20 !bg-[#1a1a1d] text-white/60 !cursor-pointer hover:!border-white/40"
              title="连接输入"
              onClick={() => toggleMenu("left")}
            >
              <Plus className="pointer-events-none h-3 w-3" />
            </Handle>
            <Handle
              type="source"
              position={Position.Right}
              id={def.outputs[0]?.id ?? "out"}
              className="!grid !h-6 !w-6 !place-items-center !border !border-white/20 !bg-[#1a1a1d] text-white/60 !cursor-pointer hover:!border-white/40"
              title="连接输出"
              onClick={() => toggleMenu("right")}
            >
              <Plus className="pointer-events-none h-3 w-3" />
            </Handle>
          </>
        ) : (
          <>
            {def.inputs.map((h, i) => (
              <Handle
                key={h.id}
                id={h.id}
                type="target"
                position={Position.Left}
                style={{ top: 54 + i * 22, background: HANDLE_COLORS[h.dataType] }}
                title={`${h.label} · ${h.dataType}`}
              />
            ))}
            {def.outputs.map((h, i) => (
              <Handle
                key={h.id}
                id={h.id}
                type="source"
                position={Position.Right}
                style={{ top: 54 + i * 22, background: HANDLE_COLORS[h.dataType] }}
                title={`${h.label} · ${h.dataType}`}
              />
            ))}
          </>
        )}

        {layout === "media" && <MediaCard id={id} data={d} />}

        {layout === "composer" && (
          <>
            <NodeHeader id={id} data={d} />
            <ComposerCard id={id} data={d} />
          </>
        )}

        {layout === "plain" && (
          <>
            <NodeHeader id={id} data={d} />
            <div className="space-y-1.5 p-3">
              <PlainBody id={id} data={d} />
            </div>
            <div className="flex items-center gap-1.5 border-t border-white/8 px-3 py-1.5">
              {canRun && (
                <button
                  onClick={() => runNode(id)}
                  disabled={d.status === "running"}
                  className="inline-flex items-center gap-1 rounded-md bg-white/8 px-2 py-1 text-[10px] text-white/80 transition-colors hover:bg-white/14 disabled:opacity-40"
                >
                  <Play className="h-3 w-3" /> Run
                </button>
              )}
              <span className="text-[10px] text-white/35">{d.estimatedCredits ?? 0} cr</span>
              <div className="ml-auto flex gap-0.5">
                <button onClick={() => duplicateNode(id)} title="Duplicate" className="grid h-6 w-6 place-items-center rounded-md text-white/45 hover:bg-white/10 hover:text-white">
                  <Copy className="h-3 w-3" />
                </button>
                <button onClick={() => removeNode(id)} title="Delete" className="grid h-6 w-6 place-items-center rounded-md text-white/45 hover:bg-[var(--status-error)]/20 hover:text-[var(--status-error)]">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <AnimatePresence>
        {menuSide && options.length > 0 && (
          <ConnectionMenu
            side={menuSide}
            options={options}
            onSelect={handleSelect}
            onClose={closeMenu}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export const BaseNode = memo(BaseNodeComponent);
