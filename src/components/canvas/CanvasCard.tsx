"use client";

import { useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { motion } from "framer-motion";
import {
  Copy,
  Trash2,
  Pencil,
  Workflow as WorkflowIcon,
  ListPlus,
  Lock,
  Unlock,
  AudioLines,
  Loader2,
} from "lucide-react";
import type { CanvasObject, WorkflowNodeType } from "@/types";
import { useCanvasStore } from "@/stores/useCanvasStore";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import { useWorkflowStore, buildNode } from "@/stores/useWorkflowStore";
import { PromptCard } from "./PromptCard";
import { ImageCard } from "./ImageCard";
import { VideoCard } from "./VideoCard";
import { cn } from "@/lib/utils";

const CARD_TO_NODE: Partial<Record<CanvasObject["type"], WorkflowNodeType>> = {
  text: "text",
  prompt: "prompt",
  image: "image",
  video: "video",
  audio: "audio",
  reference: "reference",
  generated: "image",
};


export function CanvasCard({ object }: { object: CanvasObject }) {
  const selected = useCanvasStore((s) => s.selectedIds.includes(object.id));
  const select = useCanvasStore((s) => s.select);
  const toggleSelect = useCanvasStore((s) => s.toggleSelect);
  const update = useCanvasStore((s) => s.updateObject);
  const commit = useCanvasStore((s) => s.commit);
  const remove = useCanvasStore((s) => s.removeObjects);
  const duplicate = useCanvasStore((s) => s.duplicateObjects);
  const bringToFront = useCanvasStore((s) => s.bringToFront);
  const scaleRef = useRef(1);
  const [renaming, setRenaming] = useState(false);
  const drag = useRef<{ ox: number; oy: number; px: number; py: number } | null>(null);
  const resizing = useRef<{ ow: number; oh: number; px: number; py: number } | null>(null);

  const startDrag = (e: RPointerEvent) => {
    if (object.locked) return;
    scaleRef.current = useCanvasStore.getState().transform.scale;
    bringToFront(object.id);
    if (e.shiftKey) toggleSelect(object.id);
    else if (!selected) select([object.id]);
    commit();
    drag.current = { ox: object.x, oy: object.y, px: e.clientX, py: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    e.stopPropagation();
  };

  const onDragMove = (e: RPointerEvent) => {
    if (resizing.current) {
      const s = scaleRef.current;
      const w = Math.max(140, resizing.current.ow + (e.clientX - resizing.current.px) / s);
      const h = Math.max(90, resizing.current.oh + (e.clientY - resizing.current.py) / s);
      update(object.id, { width: w, height: h });
      return;
    }
    if (!drag.current) return;
    const s = scaleRef.current;
    update(object.id, {
      x: drag.current.ox + (e.clientX - drag.current.px) / s,
      y: drag.current.oy + (e.clientY - drag.current.py) / s,
    });
  };

  const endDrag = (e: RPointerEvent) => {
    drag.current = null;
    resizing.current = null;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
  };

  const startResize = (e: RPointerEvent) => {
    scaleRef.current = useCanvasStore.getState().transform.scale;
    commit();
    resizing.current = { ow: object.width, oh: object.height, px: e.clientX, py: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    e.stopPropagation();
  };

  const sendToWorkflow = () => {
    const nodeType = CARD_TO_NODE[object.type];
    if (!nodeType) return;
    const node = buildNode(nodeType, { x: 120, y: 120 });
    if (object.type === "prompt" && object.prompt) {
      node.data.params.positive = object.prompt.positive;
      node.data.params.aspect = object.prompt.aspect;
    }
    if (object.src) node.data.params.src = object.src;
    if (object.text) node.data.params.text = object.text;
    useWorkflowStore.setState((st) => ({ nodes: [...st.nodes, node] }));
    useWorkspaceStore.getState().setMode("workflow-nodes");
  };


  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      className="group/card absolute"
      style={{ left: object.x, top: object.y, width: object.width, zIndex: object.z }}
      onPointerDown={startDrag}
      onPointerMove={onDragMove}
      onPointerUp={endDrag}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      {/* hover toolbar */}
      <div
        className={cn(
          "absolute -top-9 left-1/2 z-20 flex -translate-x-1/2 items-center gap-0.5 rounded-xl glass-strong px-1 py-1 opacity-0 shadow-soft transition-opacity",
          (selected || object.locked) ? "opacity-100" : "group-hover/card:opacity-100",
        )}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <ToolBtn title="Rename" onClick={() => setRenaming(true)}>
          <Pencil className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn title="Duplicate" onClick={() => duplicate([object.id])}>
          <Copy className="h-3.5 w-3.5" />
        </ToolBtn>
        {CARD_TO_NODE[object.type] && (
          <ToolBtn title="Send to workflow" onClick={sendToWorkflow}>
            <WorkflowIcon className="h-3.5 w-3.5" />
          </ToolBtn>
        )}
        <ToolBtn title="Add to queue" onClick={() => useWorkspaceStore.getState().setDrawer("history")}>
          <ListPlus className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn title={object.locked ? "Unlock" : "Lock"} onClick={() => update(object.id, { locked: !object.locked })}>
          {object.locked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
        </ToolBtn>
        <ToolBtn title="Delete" danger onClick={() => remove([object.id])}>
          <Trash2 className="h-3.5 w-3.5" />
        </ToolBtn>
      </div>

      {/* renaming input */}
      {renaming && (
        <div className="absolute -top-16 left-1/2 z-30 -translate-x-1/2" onPointerDown={(e) => e.stopPropagation()}>
          <input
            autoFocus
            defaultValue={object.title ?? ""}
            onBlur={(e) => {
              update(object.id, { title: e.target.value });
              setRenaming(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                update(object.id, { title: (e.target as HTMLInputElement).value });
                setRenaming(false);
              }
            }}
            className="rounded-lg glass-strong px-2 py-1 text-xs text-white/80 outline-none ring-1 ring-white/20"
          />
        </div>
      )}

      {/* card body */}
      <div
        className={cn(
          "relative h-full overflow-hidden rounded-2xl glass shadow-soft transition-shadow",
          selected ? "ring-2 ring-[var(--violet)]/70 glow-violet" : "ring-1 ring-white/10",
          object.locked && "ring-[var(--status-warn)]/40",
        )}
        style={{ height: object.height }}
      >
        <CardContent object={object} />
      </div>

      {/* resize handle */}
      {selected && !object.locked && (
        <div
          onPointerDown={startResize}
          onPointerMove={onDragMove}
          onPointerUp={endDrag}
          className="absolute -bottom-1.5 -right-1.5 z-20 h-4 w-4 cursor-nwse-resize rounded-full bg-[var(--violet)] ring-2 ring-[var(--bg-base)]"
        />
      )}
    </motion.div>
  );
}

function ToolBtn({
  children,
  onClick,
  title,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
  danger?: boolean;
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={cn(
        "grid h-7 w-7 place-items-center rounded-lg text-white/65 transition-colors hover:bg-white/10 hover:text-white",
        danger && "hover:bg-[var(--status-error)]/20 hover:text-[var(--status-error)]",
      )}
    >
      {children}
    </button>
  );
}

function CardContent({ object }: { object: CanvasObject }) {
  switch (object.type) {
    case "prompt":
      return <PromptCard object={object} />;
    case "image":
    case "reference":
      return <ImageCard object={object} />;
    case "video":
      return <VideoCard object={object} />;
    case "generated":
      return <GeneratedContent object={object} />;
    case "audio":
      return <AudioContent object={object} />;
    case "moodboard":
      return <MoodboardContent object={object} />;
    case "text":
    default:
      return <TextContent object={object} />;
  }
}

function TextContent({ object }: { object: CanvasObject }) {
  const update = useCanvasStore((s) => s.updateObject);
  return (
    <div className="flex h-full flex-col p-3">
      <textarea
        defaultValue={object.text}
        onChange={(e) => update(object.id, { text: e.target.value })}
        onPointerDown={(e) => e.stopPropagation()}
        placeholder="Type something…"
        className="flex-1 resize-none bg-transparent text-sm text-white/80 outline-none placeholder:text-white/30"
      />
    </div>
  );
}

function GeneratedContent({ object }: { object: CanvasObject }) {
  if (object.status === "running") {
    return (
      <div className="relative grid h-full w-full place-items-center bg-black/40">
        <div className="aurora opacity-40" />
        <div className="relative z-10 flex flex-col items-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-[var(--violet)]" />
          <div className="text-[11px] text-white/60">Generating · {object.progress ?? 0}%</div>
          <div className="h-1 w-32 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-[var(--violet)] transition-all" style={{ width: `${object.progress ?? 0}%` }} />
          </div>
        </div>
      </div>
    );
  }
  if (object.status === "error") {
    return (
      <div className="grid h-full place-items-center p-3 text-center text-[11px] text-[var(--status-error)]">
        {object.text ?? "Generation failed"}
      </div>
    );
  }
  return <ImageCard object={object} />;
}

function AudioContent({ object }: { object: CanvasObject }) {
  return (
    <div className="flex h-full flex-col justify-center gap-2 p-3">
      <div className="flex items-center gap-1.5 text-[11px] text-white/60">
        <AudioLines className="h-3.5 w-3.5 text-[var(--h-audio)]" />
        {object.title || "Audio"}
        {object.duration && <span className="ml-auto text-white/40">{object.duration}</span>}
      </div>
      {object.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={object.src} alt="waveform" className="h-12 w-full object-contain" />
      ) : (
        <div className="h-12 w-full rounded-lg bg-white/5" />
      )}
    </div>
  );
}

function MoodboardContent({ object }: { object: CanvasObject }) {
  const items = object.items ?? [];
  return (
    <div className="flex h-full flex-col p-3">
      <div className="mb-2 text-[11px] text-white/55">{object.title || "Moodboard"}</div>
      <div className="grid flex-1 grid-cols-2 gap-1.5 overflow-hidden">
        {(items.length ? items : [0, 1, 2, 3]).map((it, i) => (
          <div key={i} className="overflow-hidden rounded-lg bg-white/5">
            {typeof it === "string" && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={it} alt="" className="h-full w-full object-cover" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
