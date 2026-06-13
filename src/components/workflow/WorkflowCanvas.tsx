"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  BackgroundVariant,
  MiniMap,
  SelectionMode,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { AnimatePresence, motion } from "framer-motion";
import {
  MousePointerClick,
  Video,
  ImagePlus,
  Sparkles,
  Music,
  LayoutTemplate,
} from "lucide-react";
import { useWorkflowStore } from "@/stores/useWorkflowStore";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import { useAssetStore } from "@/stores/useAssetStore";
import { BaseNode } from "./nodes/BaseNode";
import { DataFlowEdge } from "./edges/DataFlowEdge";
import { NodeMenu } from "./NodeMenu";
import { NodePalette, type UploadIntent } from "./NodePalette";
import type { WorkflowNodeType } from "@/types";

const nodeTypes = { workflowNode: BaseNode };
const edgeTypes = { dataFlow: DataFlowEdge };

const defaultEdgeOptions = {
  type: "dataFlow",
  style: { stroke: "rgba(139,125,255,0.55)", strokeWidth: 1.8 },
};

const NODE_MENU_WIDTH = 300;
const NODE_MENU_GAP = 12;
const NODE_MENU_PADDING = 12;
type NodeMenuPlacement = "above" | "below";

type OpenNodeMenuDetail = {
  clientX?: number;
  clientY?: number;
  placement?: NodeMenuPlacement;
};

function clamp(value: number, min: number, max: number) {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "gif", "webp", "avif", "bmp", "svg"]);
const VIDEO_EXTENSIONS = new Set(["mp4", "webm", "mov", "m4v", "avi", "mkv"]);
const AUDIO_EXTENSIONS = new Set(["mp3", "wav", "aac", "m4a", "ogg", "flac", "webm"]);
const TEXT_EXTENSIONS = new Set(["txt", "md", "markdown", "json", "csv", "tsv", "srt", "vtt"]);

function fileExtension(file: File) {
  return file.name.split(".").pop()?.toLowerCase() ?? "";
}

function uploadNodeTypeFor(file: File, intent: UploadIntent): WorkflowNodeType {
  const ext = fileExtension(file);
  if (intent === "image" || file.type.startsWith("image/") || IMAGE_EXTENSIONS.has(ext)) return "image";
  if (intent === "video" || file.type.startsWith("video/") || VIDEO_EXTENSIONS.has(ext)) return "video";
  if (intent === "audio" || file.type.startsWith("audio/") || AUDIO_EXTENSIONS.has(ext)) return "audio";
  return "text";
}

function isTextFile(file: File) {
  return file.type.startsWith("text/") || TEXT_EXTENSIONS.has(fileExtension(file));
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("File upload failed."));
    reader.readAsDataURL(file);
  });
}

function readFileAsText(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("File upload failed."));
    reader.readAsText(file);
  });
}

function inspectImage(src: string) {
  return new Promise<{ width: number; height: number }>((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error("Image upload failed."));
    image.src = src;
  });
}

function inspectVideo(src: string) {
  return new Promise<{ width: number; height: number; duration?: number }>((resolve, reject) => {
    const video = document.createElement("video");
    video.onloadedmetadata = () => {
      resolve({
        width: video.videoWidth || 2048,
        height: video.videoHeight || 1152,
        duration: Number.isFinite(video.duration) ? Number(video.duration.toFixed(1)) : undefined,
      });
    };
    video.onerror = () => reject(new Error("Video upload failed."));
    video.src = src;
  });
}

function inspectAudio(src: string) {
  return new Promise<{ duration?: number }>((resolve, reject) => {
    const audio = document.createElement("audio");
    audio.onloadedmetadata = () => {
      resolve({
        duration: Number.isFinite(audio.duration) ? Number(audio.duration.toFixed(1)) : undefined,
      });
    };
    audio.onerror = () => reject(new Error("Audio upload failed."));
    audio.src = src;
  });
}

function formatDurationLabel(duration?: number) {
  return duration ? `${duration.toFixed(1)}s` : undefined;
}

function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function Flow() {
  const nodes = useWorkflowStore((s) => s.nodes);
  const edges = useWorkflowStore((s) => s.edges);
  const onNodesChange = useWorkflowStore((s) => s.onNodesChange);
  const onEdgesChange = useWorkflowStore((s) => s.onEdgesChange);
  const onConnect = useWorkflowStore((s) => s.onConnect);
  const addNode = useWorkflowStore((s) => s.addNode);
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData);
  const setSelectedNode = useWorkflowStore((s) => s.setSelectedNode);
  const setPanelNode = useWorkflowStore((s) => s.setPanelNode);
  const setSuppressNodePanel = useWorkflowStore((s) => s.setSuppressNodePanel);
  const addAsset = useAssetStore((s) => s.addAsset);

  const activeTool = useWorkspaceStore((s) => s.activeTool);
  const showGrid = useWorkspaceStore((s) => s.showGrid);
  const showMinimap = useWorkspaceStore((s) => s.showMinimap);
  const setZoom = useWorkspaceStore((s) => s.setZoom);

  const rf = useReactFlow();
  const wrapper = useRef<HTMLDivElement>(null);
  const dragPanelNodeId = useRef<string | null>(null);
  const [menu, setMenu] = useState<{
    sx: number;
    sy: number;
    fx: number;
    fy: number;
    placement: NodeMenuPlacement;
  } | null>(null);
  const [palette, setPalette] = useState<{ sx: number; sy: number; fx: number; fy: number } | null>(null);
  const [space, setSpace] = useState(false);
  const flowEdges = useMemo(
    () => edges.map((edge) => (edge.type === "dataFlow" ? edge : { ...edge, type: "dataFlow" })),
    [edges],
  );
  const isPanTool = activeTool === "move" || space;

  const openMenuAt = useCallback(
    (
      clientX: number,
      clientY: number,
      options?: {
        nodeClientX?: number;
        nodeClientY?: number;
        placement?: NodeMenuPlacement;
      },
    ) => {
      const bounds = wrapper.current?.getBoundingClientRect();
      if (!bounds) return;
      const flow = rf.screenToFlowPosition({
        x: options?.nodeClientX ?? clientX,
        y: options?.nodeClientY ?? clientY,
      });
      const placement = options?.placement ?? "below";
      const sx = clamp(
        clientX - bounds.left,
        NODE_MENU_WIDTH / 2 + NODE_MENU_PADDING,
        bounds.width - NODE_MENU_WIDTH / 2 - NODE_MENU_PADDING,
      );
      const sy =
        placement === "above"
          ? clamp(clientY - bounds.top, NODE_MENU_PADDING + NODE_MENU_GAP, bounds.height - NODE_MENU_PADDING)
          : clamp(clientY - bounds.top, NODE_MENU_PADDING, bounds.height - NODE_MENU_PADDING - NODE_MENU_GAP);
      setMenu({ sx, sy, fx: flow.x, fy: flow.y, placement });
      setPalette(null);
    },
    [rf],
  );

  const openPaletteAt = useCallback(
    (clientX: number, clientY: number) => {
      const bounds = wrapper.current?.getBoundingClientRect();
      if (!bounds) return;
      const flow = rf.screenToFlowPosition({ x: clientX, y: clientY });
      setPalette({ sx: clientX - bounds.left, sy: clientY - bounds.top, fx: flow.x, fy: flow.y });
      setMenu(null);
    },
    [rf],
  );

  useEffect(() => {
    const onOpen = (event: Event) => {
      const b = wrapper.current?.getBoundingClientRect();
      if (!b) return;
      const detail = (event as CustomEvent<OpenNodeMenuDetail>).detail;
      const viewportCenter = {
        x: b.left + b.width / 2,
        y: b.top + b.height / 2,
      };
      if (detail?.clientX !== undefined && detail?.clientY !== undefined) {
        openMenuAt(detail.clientX, detail.clientY, {
          nodeClientX: viewportCenter.x,
          nodeClientY: viewportCenter.y,
          placement: detail.placement,
        });
        return;
      }
      openMenuAt(viewportCenter.x, viewportCenter.y);
    };
    const onIn = () => rf.zoomIn();
    const onOut = () => rf.zoomOut();
    const onReset = () => rf.zoomTo(1);
    const onFit = () => rf.fitView({ padding: 0.2, duration: 300 });
    window.addEventListener("auralis:open-node-menu", onOpen);
    window.addEventListener("auralis:zoom-in", onIn);
    window.addEventListener("auralis:zoom-out", onOut);
    window.addEventListener("auralis:zoom-reset", onReset);
    window.addEventListener("auralis:fit", onFit);
    return () => {
      window.removeEventListener("auralis:open-node-menu", onOpen);
      window.removeEventListener("auralis:zoom-in", onIn);
      window.removeEventListener("auralis:zoom-out", onOut);
      window.removeEventListener("auralis:zoom-reset", onReset);
      window.removeEventListener("auralis:fit", onFit);
    };
  }, [rf, openMenuAt]);

  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      !!target.closest("input, textarea, select, [contenteditable='true']");

    const down = (event: KeyboardEvent) => {
      if (event.code === "Space" && !isTypingTarget(event.target)) setSpace(true);
    };
    const up = (event: KeyboardEvent) => {
      if (event.code === "Space") setSpace(false);
    };

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const pickNode = (type: WorkflowNodeType) => {
    if (menu) addNode(type, { x: menu.fx, y: menu.fy });
    setMenu(null);
  };

  const pickPaletteNode = (type: WorkflowNodeType) => {
    if (palette) addNode(type, { x: palette.fx, y: palette.fy });
    setPalette(null);
  };

  const uploadPaletteFiles = useCallback(
    (files: FileList, intent: UploadIntent) => {
      const currentPalette = palette;
      if (!currentPalette) return;
      setPalette(null);

      Array.from(files).forEach((file, index) => {
        const nodeType = uploadNodeTypeFor(file, intent);
        const node = addNode(nodeType, {
          x: currentPalette.fx + index * 48,
          y: currentPalette.fy + index * 48,
        });
        updateNodeData(node.id, {
          label: file.name,
          status: "running",
          progress: 8,
          error: undefined,
        });

        void (async () => {
          try {
            if (nodeType === "image") {
              const src = await readFileAsDataUrl(file);
              const size = await inspectImage(src);
              updateNodeData(node.id, {
                status: "success",
                progress: 100,
                params: {
                  ...node.data.params,
                  src,
                  fileName: file.name,
                  fileType: file.type || `image/${fileExtension(file)}`,
                  mediaWidth: size.width,
                  mediaHeight: size.height,
                  fileSize: file.size,
                  uploadedAt: Date.now(),
                },
                result: { kind: "image", src },
              });
              addAsset({ kind: "image", name: file.name, src, tags: ["upload", "workflow"] });
              return;
            }

            if (nodeType === "video") {
              const src = await readFileAsDataUrl(file);
              const meta = await inspectVideo(src);
              updateNodeData(node.id, {
                status: "success",
                progress: 100,
                params: {
                  ...node.data.params,
                  src,
                  fileName: file.name,
                  fileType: file.type || `video/${fileExtension(file)}`,
                  mediaWidth: meta.width,
                  mediaHeight: meta.height,
                  duration: meta.duration,
                  fileSize: file.size,
                  uploadedAt: Date.now(),
                },
                result: { kind: "video", src, duration: formatDurationLabel(meta.duration) },
              });
              addAsset({ kind: "video", name: file.name, src, duration: formatDurationLabel(meta.duration), tags: ["upload", "workflow"] });
              return;
            }

            if (nodeType === "audio") {
              const src = await readFileAsDataUrl(file);
              const meta = await inspectAudio(src);
              updateNodeData(node.id, {
                status: "success",
                progress: 100,
                params: {
                  ...node.data.params,
                  src,
                  fileName: file.name,
                  fileType: file.type || `audio/${fileExtension(file)}`,
                  duration: meta.duration,
                  fileSize: file.size,
                  uploadedAt: Date.now(),
                },
                result: { kind: "audio", src, duration: formatDurationLabel(meta.duration) },
              });
              addAsset({ kind: "audio", name: file.name, src, duration: formatDurationLabel(meta.duration), tags: ["upload", "workflow"] });
              return;
            }

            const text = isTextFile(file)
              ? await readFileAsText(file)
              : `Imported file: ${file.name}\n\nThis file type is stored as a note for now. Preview support can be extended later.`;
            updateNodeData(node.id, {
              status: "success",
              progress: 100,
              params: {
                ...node.data.params,
                text,
                textHtml: escapeHtml(text).replace(/\n/g, "<br>"),
                fileName: file.name,
                fileType: file.type || "application/octet-stream",
                fileSize: file.size,
                uploadedAt: Date.now(),
              },
              result: { kind: "text", text },
            });
            addAsset({ kind: "text", name: file.name, text, tags: ["upload", "workflow"] });
          } catch (error) {
            updateNodeData(node.id, {
              status: "error",
              progress: 0,
              error: error instanceof Error ? error.message : "File upload failed.",
            });
          }
        })();
      });
    },
    [addAsset, addNode, palette, updateNodeData],
  );

  const onWrapperDoubleClick = (e: React.MouseEvent) => {
    const el = e.target as HTMLElement;
    const isInteractive = el.closest(
      [
        ".react-flow__node",
        ".react-flow__edge",
        ".react-flow__handle",
        ".react-flow__minimap",
        ".react-flow__controls",
        "[data-workflow-menu]",
        "button",
        "input",
        "textarea",
        "select",
        "a",
      ].join(","),
    );

    if (isInteractive) return;

    e.preventDefault();
    e.stopPropagation();
    openPaletteAt(e.clientX, e.clientY);
  };

  return (
    <div ref={wrapper} onDoubleClick={onWrapperDoubleClick} className="relative h-full w-full bg-[var(--bg-base)]">
      <ReactFlow
        nodes={nodes}
        edges={flowEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onInit={(inst) => setZoom(inst.getZoom())}
        onMove={(_, vp) => setZoom(vp.zoom)}
        nodeTypes={nodeTypes}
        defaultEdgeOptions={defaultEdgeOptions}
        onNodeClick={(event, node) => {
          if (event.button !== 0 || event.shiftKey || event.metaKey || event.ctrlKey) {
            setPanelNode(null);
            return;
          }
          setSelectedNode(node.id);
          setPanelNode(node.id);
          setSuppressNodePanel(false);
        }}
        onNodeDragStart={(_, node) => {
          const selectedCount = nodes.filter((item) => item.selected).length;
          const isGroupDrag = node.selected && selectedCount > 1;
          dragPanelNodeId.current = isGroupDrag ? null : node.id;

          if (isGroupDrag) {
            setPanelNode(null);
          } else {
            if (!node.selected) setSelectedNode(node.id);
            setPanelNode(node.id);
          }

          setSuppressNodePanel(true);
        }}
        onNodeDragStop={() => {
          setSuppressNodePanel(false);
          if (dragPanelNodeId.current) setPanelNode(dragPanelNodeId.current);
          dragPanelNodeId.current = null;
        }}
        onPaneClick={() => {
          setSelectedNode(null);
          setPanelNode(null);
          setSuppressNodePanel(false);
        }}
        onSelectionStart={() => {
          dragPanelNodeId.current = null;
          setPanelNode(null);
        }}
        edgeTypes={edgeTypes}
        onPaneContextMenu={(e) => {
          e.preventDefault();
          openPaletteAt(e.clientX, e.clientY);
        }}
        proOptions={{ hideAttribution: true }}
        minZoom={0.2}
        maxZoom={3}
        panOnDrag={isPanTool ? [0, 1] : [1]}
        selectionOnDrag={!isPanTool}
        selectNodesOnDrag={false}
        selectionMode={SelectionMode.Partial}
        selectionKeyCode={null}
        panActivationKeyCode="Space"
        zoomOnDoubleClick={false}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        deleteKeyCode={["Backspace", "Delete"]}
        multiSelectionKeyCode={["Shift"]}
        className="bg-transparent"
      >
        {showGrid && (
          <Background variant={BackgroundVariant.Dots} gap={22} size={1.4} color="rgba(255,255,255,0.08)" />
        )}
        {showMinimap && (
          <MiniMap
            pannable
            zoomable
            className="!bottom-20 !right-4 overflow-hidden rounded-xl"
            style={{ background: "rgba(10,11,16,0.85)", border: "1px solid rgba(255,255,255,0.1)" }}
            maskColor="rgba(0,0,0,0.55)"
            nodeColor="rgba(139,125,255,0.55)"
          />
        )}

      </ReactFlow>

      {nodes.length === 0 && !menu && !palette && <WorkflowEmptyState />}

      {menu && (
        <NodeMenu
          x={menu.sx}
          y={menu.sy}
          placement={menu.placement}
          gap={NODE_MENU_GAP}
          onPick={pickNode}
          onClose={() => setMenu(null)}
        />
      )}
      <AnimatePresence>
        {palette && (
          <NodePalette
            x={palette.sx}
            y={palette.sy}
            onAdd={pickPaletteNode}
            onUpload={uploadPaletteFiles}
            onClose={() => setPalette(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

const WORKFLOW_QUICK_ACTIONS: { key: string; icon: typeof Video; label: string; type: WorkflowNodeType }[] = [
  { key: "text-video", icon: Video, label: "文字生视频", type: "text-to-video" },
  { key: "img-bg", icon: ImagePlus, label: "图片换背景", type: "image-to-image" },
  { key: "first-frame", icon: Sparkles, label: "首帧生成视频", type: "image-to-video" },
  { key: "audio-video", icon: Music, label: "音频生视频", type: "audio-generate" },
  { key: "template", icon: LayoutTemplate, label: "模板", type: "storyboard" },
];

function WorkflowEmptyState() {
  const addNode = useWorkflowStore((s) => s.addNode);
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
      <div className="aurora opacity-[0.18]" />
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="pointer-events-auto relative z-10 flex flex-col items-center gap-5"
      >
        <div className="flex items-center gap-2.5 text-[14px] text-white/40">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-3 py-1.5 text-[12px] font-medium text-white/55">
            <MousePointerClick className="h-3.5 w-3.5 text-sky-400/70" />
            双击
          </span>
          <span>创建节点,或选择快捷模板</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {WORKFLOW_QUICK_ACTIONS.map((action) => (
            <button
              key={action.key}
              onClick={() => addNode(action.type, { x: 300, y: 200 })}
              className="group inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-[13px] text-white/50 transition-all hover:border-white/20 hover:bg-white/[0.08] hover:text-white/80"
            >
              <action.icon className="h-3.5 w-3.5 opacity-60 transition-opacity group-hover:opacity-100" />
              {action.label}
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

export function WorkflowCanvas() {
  return (
    <ReactFlowProvider>
      <Flow />
    </ReactFlowProvider>
  );
}
