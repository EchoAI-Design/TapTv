"use client";

import {
  ZoomIn,
  ZoomOut,
  Maximize,
  Undo2,
  Redo2,
  Grid3x3,
  Map as MapIcon,
  Layers,
  Workflow as WorkflowIcon,
  MousePointer2,
  Hand,
  Sparkles,
  Type,
  Image as ImageIcon,
  Video,
  AudioLines,
  FileImage,
  Plus,
  Play,
} from "lucide-react";
import { FloatingButton } from "@/components/ui/FloatingButton";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import { useCanvasStore } from "@/stores/useCanvasStore";
import { useWorkflowStore } from "@/stores/useWorkflowStore";
import type { CanvasCardType } from "@/types";
import { cn } from "@/lib/utils";

function emit(name: string, detail?: unknown) {
  window.dispatchEvent(new CustomEvent(name, detail ? { detail } : undefined));
}

function menuAnchor(target: HTMLElement) {
  const rect = target.getBoundingClientRect();
  const toolbar = target.closest("[data-workflow-bottom-toolbar]") as HTMLElement | null;
  const toolbarRect = toolbar?.getBoundingClientRect();
  return {
    clientX: rect.left + rect.width / 2,
    clientY: toolbarRect ? toolbarRect.top : rect.top,
    placement: "above",
  };
}

const MAGIC_ADD: { type: CanvasCardType; icon: typeof Type; label: string }[] = [
  { type: "prompt", icon: Sparkles, label: "Prompt card" },
  { type: "text", icon: Type, label: "Text" },
  { type: "image", icon: ImageIcon, label: "Image" },
  { type: "video", icon: Video, label: "Video" },
  { type: "audio", icon: AudioLines, label: "Audio" },
  { type: "reference", icon: FileImage, label: "Reference" },
];

export function BottomToolbar() {
  const mode = useWorkspaceStore((s) => s.mode);
  const setMode = useWorkspaceStore((s) => s.setMode);
  const zoom = useWorkspaceStore((s) => s.zoom);
  const showGrid = useWorkspaceStore((s) => s.showGrid);
  const toggleGrid = useWorkspaceStore((s) => s.toggleGrid);
  const showMinimap = useWorkspaceStore((s) => s.showMinimap);
  const toggleMinimap = useWorkspaceStore((s) => s.toggleMinimap);
  const activeTool = useWorkspaceStore((s) => s.activeTool);
  const setActiveTool = useWorkspaceStore((s) => s.setActiveTool);

  const canvasUndo = useCanvasStore((s) => s.undo);
  const canvasRedo = useCanvasStore((s) => s.redo);
  const canvasCanUndo = useCanvasStore((s) => s.past.length > 0);
  const canvasCanRedo = useCanvasStore((s) => s.future.length > 0);
  const wfUndo = useWorkflowStore((s) => s.undo);
  const wfRedo = useWorkflowStore((s) => s.redo);
  const wfCanUndo = useWorkflowStore((s) => s.past.length > 0);
  const wfCanRedo = useWorkflowStore((s) => s.future.length > 0);
  const runWorkflow = useWorkflowStore((s) => s.runWorkflow);
  const running = useWorkflowStore((s) => s.running);

  const isMagic = mode === "magic-canvas";
  const undo = isMagic ? canvasUndo : wfUndo;
  const redo = isMagic ? canvasRedo : wfRedo;
  const canUndo = isMagic ? canvasCanUndo : wfCanUndo;
  const canRedo = isMagic ? canvasCanRedo : wfCanRedo;

  return (
    <>
      {/* bottom-left dark control pill — Lovart / LibTV style */}
      <div className="pointer-events-none absolute bottom-4 left-4 z-30">
        <div
          className="pointer-events-auto flex items-center gap-0.5 rounded-xl px-1.5 py-1.5 shadow-float backdrop-blur-lg"
          style={{ backgroundColor: "color-mix(in srgb, #000 88%, transparent)", border: "0.5px solid rgba(255,255,255,0.1)" }}
        >
          <CtrlButton label="Toggle grid" active={showGrid} onClick={toggleGrid}>
            <Grid3x3 className="h-[15px] w-[15px]" />
          </CtrlButton>
          {!isMagic && (
            <CtrlButton label="Toggle minimap" active={showMinimap} onClick={toggleMinimap}>
              <MapIcon className="h-[15px] w-[15px]" />
            </CtrlButton>
          )}
          <span className="mx-1 h-4 w-px bg-white/12" />
          <CtrlButton label="Zoom out" onClick={() => emit("auralis:zoom-out")}>
            <ZoomOut className="h-[15px] w-[15px]" />
          </CtrlButton>
          <button
            onClick={() => emit("auralis:zoom-reset")}
            className="min-w-[44px] rounded-md px-1 py-1 text-center font-mono text-[11px] text-white/70 transition-colors hover:bg-white/10"
          >
            {Math.round(zoom * 100)}%
          </button>
          <CtrlButton label="Zoom in" onClick={() => emit("auralis:zoom-in")}>
            <ZoomIn className="h-[15px] w-[15px]" />
          </CtrlButton>
          <CtrlButton label="Fit to screen" onClick={() => emit("auralis:fit")}>
            <Maximize className="h-[15px] w-[15px]" />
          </CtrlButton>
        </div>
      </div>

      {/* center content dock */}
      <div className="pointer-events-none absolute inset-x-0 bottom-4 z-30 flex justify-center">
        <GlassPanel
          data-workflow-bottom-toolbar
          variant="strong"
          className="pointer-events-auto flex items-center gap-1 rounded-2xl px-2 py-1.5 shadow-float"
        >
          {isMagic ? (
            <>
              <button
                title="Select (V)"
                aria-label="Select (V)"
                onClick={() => setActiveTool("select")}
                className={cn(
                  "grid h-8 w-8 place-items-center rounded-xl transition-colors",
                  activeTool === "select"
                    ? "bg-white text-black hover:bg-white/90"
                    : "text-white/75 hover:bg-white/8",
                )}
              >
                <MousePointer2 className="h-4 w-4" />
              </button>
              <FloatingButton
                size="sm"
                label="Pan (Space)"
                variant={activeTool === "move" ? "active" : "ghost"}
                onClick={() => setActiveTool("move")}
              >
                <Hand className="h-4 w-4" />
              </FloatingButton>

              <Divider />

              {MAGIC_ADD.map((it) => (
                <FloatingButton
                  key={it.type}
                  size="sm"
                  label={it.label}
                  onClick={() => emit("auralis:add-card", { type: it.type })}
                >
                  <it.icon className="h-4 w-4" />
                </FloatingButton>
              ))}
            </>
          ) : (
            <>
              <FloatingButton
                size="sm"
                label="Add node (N)"
                onClick={(event) => emit("auralis:open-node-menu", menuAnchor(event.currentTarget))}
              >
                <Plus className="h-4 w-4" />
              </FloatingButton>
              <FloatingButton
                size="sm"
                label={running ? "Running…" : "Run workflow"}
                variant="accent"
                onClick={() => runWorkflow()}
                disabled={running}
                className={cn(running && "opacity-60")}
              >
                <Play className="h-4 w-4" />
              </FloatingButton>
            </>
          )}

          <Divider />

          <FloatingButton size="sm" label="Undo (Ctrl+Z)" onClick={undo} disabled={!canUndo} className={cn(!canUndo && "opacity-30")}>
            <Undo2 className="h-4 w-4" />
          </FloatingButton>
          <FloatingButton size="sm" label="Redo (Ctrl+Shift+Z)" onClick={redo} disabled={!canRedo} className={cn(!canRedo && "opacity-30")}>
            <Redo2 className="h-4 w-4" />
          </FloatingButton>

          <Divider />

          <div className="flex items-center gap-0.5 rounded-xl bg-white/5 p-0.5">
            <FloatingButton
              size="sm"
              label="Magic Canvas (1)"
              variant={isMagic ? "active" : "ghost"}
              onClick={() => setMode("magic-canvas")}
            >
              <Layers className="h-4 w-4" />
            </FloatingButton>
            <FloatingButton
              size="sm"
              label="Workflow Nodes (2)"
              variant={!isMagic ? "active" : "ghost"}
              onClick={() => setMode("workflow-nodes")}
            >
              <WorkflowIcon className="h-4 w-4" />
            </FloatingButton>
          </div>
        </GlassPanel>
      </div>
    </>
  );
}

function CtrlButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      title={label}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "grid h-7 w-7 place-items-center rounded-lg transition-colors",
        active ? "bg-white/15 text-white" : "text-white/65 hover:bg-white/10",
      )}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <div className="mx-1 h-5 w-px bg-white/10" />;
}
