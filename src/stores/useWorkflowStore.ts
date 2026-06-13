import { create } from "zustand";
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
} from "@xyflow/react";
import type { TaskStatus, WorkflowNodeData, WorkflowNodeType } from "@/types";
import { defaultParams, NODE_DEFS, HANDLE_COLORS } from "@/lib/workflow/nodeDefs";
import { uid, sleep } from "@/lib/utils";
import { mockProvider } from "@/lib/ai/providers/mockProvider";
import { useWorkspaceStore } from "./useWorkspaceStore";
import { useAssetStore } from "./useAssetStore";

export type FlowNode = Node<WorkflowNodeData>;

interface WorkflowState {
  nodes: FlowNode[];
  edges: Edge[];
  selectedNodeId: string | null;
  panelNodeId: string | null;
  suppressNodePanel: boolean;
  running: boolean;
  past: { nodes: FlowNode[]; edges: Edge[] }[];
  future: { nodes: FlowNode[]; edges: Edge[] }[];

  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (conn: Connection) => void;
  addNode: (type: WorkflowNodeType, position: { x: number; y: number }) => FlowNode;
  updateNodeData: (id: string, patch: Partial<WorkflowNodeData>) => void;
  updateNodeParam: (id: string, key: string, value: unknown) => void;
  removeNode: (id: string) => void;
  duplicateNode: (id: string) => void;
  setSelectedNode: (id: string | null) => void;
  setSelectedNodes: (ids: string[]) => void;
  setPanelNode: (id: string | null) => void;
  setSuppressNodePanel: (hidden: boolean) => void;
  addConnectedNode: (
    sourceId: string,
    type: WorkflowNodeType,
    params?: Record<string, unknown>,
    position?: { x: number; y: number },
    direction?: "outgoing" | "incoming",
  ) => void;
  generateMedia: (id: string, prompt: string) => Promise<void>;
  setGraph: (nodes: FlowNode[], edges: Edge[]) => void;
  commit: () => void;
  undo: () => void;
  redo: () => void;
  runWorkflow: () => Promise<void>;
  runNode: (id: string) => Promise<void>;
  seedDefault: () => void;
}

function touch() {
  useWorkspaceStore.getState().markUnsaved();
}

export function buildNode(
  type: WorkflowNodeType,
  position: { x: number; y: number },
): FlowNode {
  const def = NODE_DEFS[type];
  return {
    id: uid("node"),
    type: "workflowNode",
    position,
    data: {
      type,
      label: def.label,
      status: "idle",
      progress: 0,
      params: defaultParams(type),
      estimatedCredits: mockProvider.estimateCost({
        capability: (def.capability ?? "prompt") === "none" ? "prompt" : (def.capability as never),
      }).credits,
    },
  };
}

export const useWorkflowStore = create<WorkflowState>((set, get) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,
  panelNodeId: null,
  suppressNodePanel: false,
  running: false,
  past: [],
  future: [],

  onNodesChange: (changes) => {
    set((s) => {
      const nodes = applyNodeChanges(changes, s.nodes) as FlowNode[];
      const hasSelectionChange = changes.some((c) => c.type === "select");
      const selectedIds = hasSelectionChange ? nodes.filter((node) => node.selected).map((node) => node.id) : null;

      return {
        nodes,
        ...(selectedIds
          ? { selectedNodeId: selectedIds.length === 1 ? selectedIds[0] : null }
          : {}),
        ...(s.panelNodeId && !nodes.some((node) => node.id === s.panelNodeId && node.selected)
          ? { panelNodeId: null }
          : {}),
      };
    });
    if (changes.some((c) => c.type === "position" || c.type === "remove")) touch();
  },
  onEdgesChange: (changes) => {
    set((s) => ({ edges: applyEdgeChanges(changes, s.edges) }));
    if (changes.some((c) => c.type === "remove")) touch();
  },
  onConnect: (conn) => {
    get().commit();
    const sourceNode = get().nodes.find((n) => n.id === conn.source);
    const targetNode = get().nodes.find((n) => n.id === conn.target);
    const def = sourceNode ? NODE_DEFS[sourceNode.data.type] : undefined;
    const handle = def?.outputs.find((o) => o.id === conn.sourceHandle) ?? def?.outputs[0];
    const color = handle ? HANDLE_COLORS[handle.dataType] : "rgba(255,255,255,0.25)";
    const videoEditPatch = buildVideoEditSyncPatch(sourceNode, targetNode, conn.targetHandle ?? undefined);
    set((s) => ({
      nodes: videoEditPatch
        ? s.nodes.map((node) =>
            node.id === conn.target
              ? {
                  ...node,
                  data: {
                    ...node.data,
                    params: { ...node.data.params, ...videoEditPatch },
                  },
                }
              : node,
          )
        : s.nodes,
      edges: addEdge(
        {
          ...conn,
          type: "dataFlow",
          animated: false,
          style: { stroke: color, strokeWidth: 1.8, opacity: 0.7 },
        },
        s.edges,
      ),
    }));
    touch();
  },

  addNode: (type, position) => {
    get().commit();
    const node: FlowNode = { ...buildNode(type, position), selected: true };
    set((s) => ({
      nodes: [...s.nodes.map((n) => ({ ...n, selected: false })), node],
      selectedNodeId: node.id,
    }));
    touch();
    return node;
  },

  updateNodeData: (id, patch) =>
    set((s) => ({
      nodes: s.nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, ...patch } } : n,
      ),
    })),

  updateNodeParam: (id, key, value) => {
    set((s) => ({
      nodes: s.nodes.map((n) =>
        n.id === id
          ? { ...n, data: { ...n.data, params: { ...n.data.params, [key]: value } } }
          : n,
      ),
    }));
    touch();
  },

  removeNode: (id) => {
    get().commit();
    set((s) => ({
      nodes: s.nodes.filter((n) => n.id !== id),
      edges: s.edges.filter((e) => e.source !== id && e.target !== id),
      selectedNodeId: s.selectedNodeId === id ? null : s.selectedNodeId,
      panelNodeId: s.panelNodeId === id ? null : s.panelNodeId,
    }));
    touch();
  },

  duplicateNode: (id) => {
    const node = get().nodes.find((n) => n.id === id);
    if (!node) return;
    get().commit();
    const clone: FlowNode = {
      ...node,
      id: uid("node"),
      position: { x: node.position.x + 40, y: node.position.y + 40 },
      data: { ...node.data, status: "idle", progress: 0, result: undefined },
      selected: true,
    };
    set((s) => ({
      nodes: [...s.nodes.map((n) => ({ ...n, selected: false })), clone],
      selectedNodeId: clone.id,
    }));
    touch();
  },

  setSelectedNode: (selectedNodeId) =>
    set((s) => ({
      selectedNodeId,
      panelNodeId: selectedNodeId === s.panelNodeId ? s.panelNodeId : null,
      nodes: s.nodes.map((node) => ({ ...node, selected: node.id === selectedNodeId })),
    })),

  setSelectedNodes: (ids) =>
    set((s) => {
      const nextIds = Array.from(new Set(ids));
      const selected = new Set(nextIds);
      const selectedNodeId = nextIds.length === 1 ? nextIds[0] : null;
      let changed = s.selectedNodeId !== selectedNodeId;
      const nodes = s.nodes.map((node) => {
        const isSelected = selected.has(node.id);
        if (node.selected !== isSelected) changed = true;
        return { ...node, selected: isSelected };
      });
      if (!changed) return s;
      return {
        selectedNodeId,
        panelNodeId: s.panelNodeId && selected.has(s.panelNodeId) ? s.panelNodeId : null,
        nodes,
      };
    }),

  setPanelNode: (panelNodeId) => set({ panelNodeId }),

  setSuppressNodePanel: (suppressNodePanel) => set({ suppressNodePanel }),

  addConnectedNode: (sourceId, type, params, position, direction = "outgoing") => {
    const src = get().nodes.find((n) => n.id === sourceId);
    if (!src) return;
    const node = get().addNode(
      type,
      position ?? {
        x: src.position.x + (direction === "incoming" ? -820 : 820),
        y: src.position.y,
      },
    );
    if (params) {
      Object.entries(params).forEach(([k, v]) => get().updateNodeParam(node.id, k, v));
    }
    const sourceNodeId = direction === "incoming" ? node.id : sourceId;
    const targetNodeId = direction === "incoming" ? sourceId : node.id;
    const srcDef = NODE_DEFS[direction === "incoming" ? type : src.data.type];
    const tgtDef = NODE_DEFS[direction === "incoming" ? src.data.type : type];
    const sourceHandle = srcDef.outputs[0];
    get().onConnect({
      source: sourceNodeId,
      target: targetNodeId,
      sourceHandle: sourceHandle?.id ?? "out",
      targetHandle:
        tgtDef.inputs.find((i) => i.dataType === sourceHandle?.dataType)?.id ??
        tgtDef.inputs.find((i) => i.dataType === "image")?.id ??
        tgtDef.inputs[0]?.id ??
        null,
    });
  },

  generateMedia: async (id, prompt) => {
    const node = get().nodes.find((n) => n.id === id);
    if (!node) return;
    const isVideo = ["video", "text-to-video", "image-to-video", "output-video"].includes(
      node.data.type,
    );
    const isAudio = ["audio", "audio-generate"].includes(node.data.type);
    const update = (patch: Partial<WorkflowNodeData>) =>
      set((s) => ({
        nodes: s.nodes.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...patch } } : n)),
      }));

    update({
      params: { ...node.data.params, prompt },
      status: "running",
      progress: 4,
      error: undefined,
    });
    const start = performance.now();
    try {
      const aspect = (node.data.params.aspect as never) || (isVideo ? "16:9" : "9:16");
      let result: WorkflowNodeData["result"];
      if (isAudio) {
        const r = await mockProvider.generateAudio(
          { prompt, duration: Number(node.data.params.duration) || 8 },
          (p) => update({ progress: p.progress }),
        );
        result = { kind: "audio", src: r.src, duration: r.duration };
      } else if (isVideo) {
        const r = await mockProvider.generateVideo(
          { prompt, duration: 5, camera: "orbit" },
          (p) => update({ progress: p.progress }),
        );
        result = { kind: "video", src: r.poster, duration: r.duration };
      } else {
        const r = await mockProvider.generateImage(
          { prompt, aspect, model: node.data.params.model as string },
          (p) => update({ progress: p.progress }),
        );
        result = { kind: "image", src: r.src };
      }
      const elapsedMs = performance.now() - start;
      update({ status: "success", progress: 100, result, elapsedMs });

      const credits = isAudio ? Math.max(25, node.data.estimatedCredits ?? 25) : node.data.estimatedCredits ?? 0;
      useWorkspaceStore.getState().spendCredits(credits);
      useAssetStore.getState().addTask({
        id: uid("task"),
        label: node.data.label,
        kind: result?.kind ?? "image",
        status: "success",
        progress: 100,
        provider: "mock",
        model: (node.data.params.model as string) || (isAudio ? "minimax-music-2.6" : "aura-mock"),
        credits,
        createdAt: Date.now(),
        completedAt: Date.now(),
        elapsedMs,
        result: { src: result?.src, duration: result?.duration },
      });
    } catch (err) {
      update({ status: "error", error: err instanceof Error ? err.message : "生成失败" });
    }
  },

  setGraph: (nodes, edges) => set({ nodes, edges, past: [], future: [] }),

  commit: () =>
    set((s) => ({
      past: [...s.past.slice(-29), { nodes: s.nodes, edges: s.edges }],
      future: [],
    })),

  undo: () =>
    set((s) => {
      if (s.past.length === 0) return s;
      const prev = s.past[s.past.length - 1];
      touch();
      return {
        nodes: prev.nodes,
        edges: prev.edges,
        past: s.past.slice(0, -1),
        future: [{ nodes: s.nodes, edges: s.edges }, ...s.future].slice(0, 30),
      };
    }),

  redo: () =>
    set((s) => {
      if (s.future.length === 0) return s;
      const next = s.future[0];
      touch();
      return {
        nodes: next.nodes,
        edges: next.edges,
        past: [...s.past, { nodes: s.nodes, edges: s.edges }].slice(-30),
        future: s.future.slice(1),
      };
    }),

  runNode: async (id) => {
    const node = get().nodes.find((n) => n.id === id);
    if (!node) return;
    await executeNode(get, set, node, collectInputs(get(), id));
  },

  runWorkflow: async () => {
    if (get().running) return;
    set({ running: true });
    // reset statuses
    set((s) => ({
      nodes: s.nodes.map((n) => ({
        ...n,
        data: { ...n.data, status: "idle" as TaskStatus, progress: 0, error: undefined },
      })),
    }));
    const order = topoOrder(get().nodes, get().edges);
    const outputs: Record<string, WorkflowNodeData["result"]> = {};
    try {
      for (const nodeId of order) {
        const node = get().nodes.find((n) => n.id === nodeId);
        if (!node) continue;
        const inputs = collectInputs(get(), nodeId, outputs);
        const result = await executeNode(get, set, node, inputs);
        if (result) outputs[nodeId] = result;
      }
    } finally {
      set({ running: false });
    }
  },

  seedDefault: () => {
    const promptNode = buildNode("prompt", { x: 40, y: 250 });
    promptNode.data.params.positive =
      "A sleek matte-black smart speaker on a marble pedestal, soft studio light";
    promptNode.data.params.aspect = "16:9";
    const genNode = buildNode("image-generate", { x: 440, y: 80 });
    genNode.data.params.prompt = "inherit from prompt";
    const i2vNode = buildNode("image-to-video", { x: 1260, y: 90 });
    i2vNode.data.params.camera = "orbit";
    const outNode = buildNode("output-video", { x: 2080, y: 180 });

    const edges: Edge[] = [
      { id: uid("e"), source: promptNode.id, target: genNode.id, sourceHandle: "out", targetHandle: "prompt", type: "dataFlow" },
      { id: uid("e"), source: genNode.id, target: i2vNode.id, sourceHandle: "out", targetHandle: "image", type: "dataFlow" },
      { id: uid("e"), source: i2vNode.id, target: outNode.id, sourceHandle: "out", targetHandle: "video", type: "dataFlow" },
    ];
    set({ nodes: [promptNode, genNode, i2vNode, outNode], edges, past: [], future: [] });
  },
}));

/* ----------------------- engine helpers ----------------------- */

function topoOrder(nodes: FlowNode[], edges: Edge[]): string[] {
  const indeg: Record<string, number> = {};
  const adj: Record<string, string[]> = {};
  nodes.forEach((n) => {
    indeg[n.id] = 0;
    adj[n.id] = [];
  });
  edges.forEach((e) => {
    if (adj[e.source] && indeg[e.target] !== undefined) {
      adj[e.source].push(e.target);
      indeg[e.target]++;
    }
  });
  const queue = nodes.filter((n) => indeg[n.id] === 0).map((n) => n.id);
  const order: string[] = [];
  while (queue.length) {
    const id = queue.shift()!;
    order.push(id);
    for (const next of adj[id]) {
      indeg[next]--;
      if (indeg[next] === 0) queue.push(next);
    }
  }
  // include any leftover (cycles) so they still attempt to run
  nodes.forEach((n) => {
    if (!order.includes(n.id)) order.push(n.id);
  });
  return order;
}

function numberParam(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function clampNumber(value: number, min: number, max: number) {
  if (max < min) return min;
  return Math.min(max, Math.max(min, value));
}

function formatSeconds(seconds: number) {
  const safeSeconds = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  return `${safeSeconds.toFixed(1)}s`;
}

interface CollectedInputs {
  text?: string;
  image?: string;
  video?: string;
  videos?: string[];
  audio?: string;
}

function collectInputs(
  state: WorkflowState,
  nodeId: string,
  outputs?: Record<string, WorkflowNodeData["result"]>,
): CollectedInputs {
  const incoming = state.edges.filter((e) => e.target === nodeId);
  const result: CollectedInputs = {};
  for (const edge of incoming) {
    const source = state.nodes.find((n) => n.id === edge.source);
    if (!source) continue;
    const res = outputs?.[edge.source] ?? source.data.result;
    const params = source.data.params;
    // text-like inputs
    const text =
      res?.text ??
      (params.positive as string) ??
      (params.text as string) ??
      (params.prompt as string) ??
      (params.idea as string) ??
      (params.desc as string);
    if (text) result.text = text;
    const src = res?.src ?? (params.src as string);
    if (src) {
      const fileType = typeof params.fileType === "string" ? params.fileType : "";
      if (
        res?.kind === "video" ||
        ["video", "text-to-video", "image-to-video", "output-video"].includes(source.data.type) ||
        fileType.startsWith("video/")
      ) {
        result.video ??= src;
        result.videos = [...(result.videos ?? []), src];
      }
      else if (res?.kind === "audio" || source.data.type === "audio" || fileType.startsWith("audio/")) result.audio = src;
      else result.image = src;
    }
  }
  return result;
}

function normalizeClipSources(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item, index) => {
    if (!item || typeof item !== "object") return [];
    const record = item as Record<string, unknown>;
    const src = typeof record.src === "string" && record.src ? record.src : "";
    if (!src) return [];
    return [
      {
        id: typeof record.id === "string" && record.id ? record.id : `clip-${index + 1}`,
        label: typeof record.label === "string" && record.label ? record.label : `Clip ${index + 1}`,
        src,
        duration: numberParam(record.duration),
        fileName: typeof record.fileName === "string" ? record.fileName : undefined,
        mediaKind: record.mediaKind === "image" ? "image" : "video",
        trimStart: numberParam(record.trimStart),
        trimEnd: numberParam(record.trimEnd),
      },
    ];
  });
}

function buildVideoEditSyncPatch(
  source?: FlowNode,
  target?: FlowNode,
  targetHandle?: string,
): Record<string, unknown> | undefined {
  if (!source || !target || target.data.type !== "image-to-video") return undefined;
  if (targetHandle && targetHandle !== "video") return undefined;

  const params = source.data.params;
  const result = source.data.result;
  const src = result?.src ?? (typeof params.src === "string" ? params.src : "");
  if (!src) return undefined;

  const fileType = typeof params.fileType === "string" ? params.fileType : "";
  const sourceLooksVideo =
    result?.kind === "video" ||
    ["video", "text-to-video", "image-to-video", "output-video"].includes(source.data.type) ||
    fileType.startsWith("video/");

  if (!sourceLooksVideo) return undefined;

  const duration = numberParam(params.duration);
  const clipEnd = numberParam(params.clipEnd);
  const nextDuration = duration ?? clipEnd;
  const fileName = typeof params.fileName === "string" ? params.fileName : undefined;
  const existingClips = normalizeClipSources(target.data.params.clipSources);
  const nextClip = {
    id: source.id,
    label: source.data.label,
    src,
    ...(nextDuration ? { duration: nextDuration } : {}),
    trimStart: 0,
    ...(nextDuration ? { trimEnd: nextDuration } : {}),
    ...(fileName ? { fileName } : {}),
    mediaKind: "video",
  };
  const clipSources = [
    ...existingClips.filter((clip) => clip.id !== source.id && clip.src !== src),
    nextClip,
  ];

  return {
    src,
    clipSources,
    fileType: fileType || (src.startsWith("data:video/") ? src.slice(5, src.indexOf(";") > -1 ? src.indexOf(";") : undefined) : "video/mock"),
    ...(fileName ? { fileName } : {}),
    ...(numberParam(params.fileSize) ? { fileSize: numberParam(params.fileSize) } : {}),
    ...(numberParam(params.mediaWidth) ? { mediaWidth: numberParam(params.mediaWidth) } : {}),
    ...(numberParam(params.mediaHeight) ? { mediaHeight: numberParam(params.mediaHeight) } : {}),
    ...(nextDuration ? { duration: nextDuration, clipEnd: nextDuration } : {}),
  };
}

async function executeNode(
  get: () => WorkflowState,
  set: (partial: Partial<WorkflowState> | ((s: WorkflowState) => Partial<WorkflowState>)) => void,
  node: FlowNode,
  inputs: CollectedInputs,
): Promise<WorkflowNodeData["result"] | undefined> {
  const def = NODE_DEFS[node.data.type];
  const update = (patch: Partial<WorkflowNodeData>) =>
    set((s) => ({
      nodes: s.nodes.map((n) =>
        n.id === node.id ? { ...n, data: { ...n.data, ...patch } } : n,
      ),
    }));

  const onProgress = (p: { progress: number }) => update({ progress: p.progress });

  // pure input / passthrough nodes resolve instantly
  if (def.capability === "none" || def.capability === "text") {
    await sleep(220);
    const params = node.data.params;
    const result =
      def.category === "input"
        ? buildInputResult(node.data.type, params, inputs)
        : passthroughResult(inputs);
    update({ status: "success", progress: 100, result });
    return result;
  }

  update({ status: "running", progress: 4, error: undefined });
  const start = performance.now();
  try {
    let result: WorkflowNodeData["result"];
    const params = node.data.params;
    const prompt = inputs.text || (params.prompt as string) || (params.positive as string) || "creative concept";

    switch (def.capability) {
      case "image": {
        const r = await mockProvider.generateImage(
          { prompt, aspect: (params.aspect as never) || "16:9", model: params.model as string },
          onProgress,
        );
        result = { kind: "image", src: r.src };
        break;
      }
      case "image-edit": {
        const r = await mockProvider.editImage(
          { src: inputs.image ?? "", instruction: prompt },
          onProgress,
        );
        result = { kind: "image", src: r.src };
        break;
      }
      case "video": {
        if (node.data.type === "image-to-video") {
          const storedClips = normalizeClipSources(params.clipSources);
          const sourceVideos = Array.from(
            new Set([
              ...(inputs.videos ?? []),
              ...storedClips.map((clip) => clip.src),
              ...(typeof params.src === "string" && params.src ? [params.src] : []),
            ]),
          );
          const sourceVideo = sourceVideos[0] || "";
          if (sourceVideo) {
            const maxDuration = Math.max(0.1, numberParam(params.duration) ?? numberParam(params.clipEnd) ?? 5);
            const start = clampNumber(numberParam(params.clipStart) ?? 0, 0, Math.max(0, maxDuration - 0.1));
            const end = clampNumber(numberParam(params.clipEnd) ?? maxDuration, start + 0.1, maxDuration);
            const clipDuration = Number(Math.max(0.1, end - start).toFixed(1));
            const mergedDuration = Number((clipDuration * Math.max(1, sourceVideos.length)).toFixed(1));
            for (const progress of [28, 54, 76, 92]) {
              await sleep(120);
              update({ progress });
            }
            update({
              params: {
                ...params,
                src: sourceVideo,
                clipStart: start,
                clipEnd: end,
                duration: mergedDuration,
                clipSources:
                  storedClips.length > 0
                    ? storedClips
                    : sourceVideos.map((video, index) => ({
                        id: `input-${index + 1}`,
                        label: `Clip ${index + 1}`,
                        src: video,
                        duration: clipDuration,
                      })),
              },
            });
            result = { kind: "video", src: sourceVideo, duration: formatSeconds(mergedDuration) };
            break;
          }
        }
        const r = await mockProvider.generateVideo(
          {
            prompt,
            image: inputs.image,
            duration: Number(params.duration) || 5,
            camera: params.camera as string,
          },
          onProgress,
        );
        result = { kind: "video", src: r.poster, duration: r.duration };
        break;
      }
      case "audio": {
        const r = await mockProvider.generateAudio(
          { prompt, duration: Number(params.duration) || 8 },
          onProgress,
        );
        result = { kind: "audio", src: r.src, duration: r.duration };
        break;
      }
      case "prompt": {
        const enhanced = await mockProvider.enhancePrompt({ prompt });
        result = { kind: "text", text: enhanced };
        break;
      }
      default:
        result = passthroughResult(inputs);
    }

    const elapsedMs = performance.now() - start;
    update({ status: "success", progress: 100, result, elapsedMs });

    // record to history + spend credits
    const credits = node.data.estimatedCredits ?? 0;
    useWorkspaceStore.getState().spendCredits(credits);
    useAssetStore.getState().addTask({
      id: uid("task"),
      label: def.label,
      kind: result?.kind ?? "text",
      status: "success",
      progress: 100,
      provider: "mock",
      model: (node.data.params.model as string) || "aura-mock",
      credits,
      createdAt: Date.now(),
      completedAt: Date.now(),
      elapsedMs,
      result: { src: result?.src, text: result?.text, duration: result?.duration },
    });
    return result;
  } catch (err) {
    update({
      status: "error",
      error: err instanceof Error ? err.message : "Generation failed",
    });
    return undefined;
  }
}

function buildInputResult(
  type: WorkflowNodeType,
  params: Record<string, unknown>,
  inputs: CollectedInputs,
): WorkflowNodeData["result"] {
  switch (type) {
    case "text":
      return { kind: "text", text: (params.text as string) || "" };
    case "prompt":
      return { kind: "text", text: (params.positive as string) || inputs.text || "" };
    case "image":
    case "reference":
      return { kind: "image", src: (params.src as string) || inputs.image };
    case "video":
      return { kind: "video", src: (params.src as string) || inputs.video };
    case "audio":
      return { kind: "audio", src: (params.src as string) || inputs.audio };
    default:
      return passthroughResult(inputs);
  }
}

function passthroughResult(inputs: CollectedInputs): WorkflowNodeData["result"] {
  if (inputs.video) return { kind: "video", src: inputs.video };
  if (inputs.image) return { kind: "image", src: inputs.image };
  if (inputs.audio) return { kind: "audio", src: inputs.audio };
  return { kind: "text", text: inputs.text ?? "" };
}
