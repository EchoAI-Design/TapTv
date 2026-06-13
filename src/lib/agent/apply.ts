import type { AgentSuggestion } from "@/types";
import { useCanvasStore } from "@/stores/useCanvasStore";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import { useWorkflowStore, buildNode, type FlowNode } from "@/stores/useWorkflowStore";
import { NODE_DEFS } from "@/lib/workflow/nodeDefs";
import { uid } from "@/lib/utils";
import type { Edge } from "@xyflow/react";
import { HANDLE_COLORS } from "@/lib/workflow/nodeDefs";

export function applyToCanvas(s: AgentSuggestion): void {
  const canvas = useCanvasStore.getState();
  const count = canvas.objects.length;
  const baseX = 160 + (count % 4) * 36;
  const baseY = 140 + (count % 3) * 32;

  canvas.addObject({
    type: "prompt",
    x: baseX,
    y: baseY,
    title: s.title,
    prompt: {
      positive: s.description,
      negative: "",
      styleTags: s.style ? s.style.split(",").map((t) => t.trim()).filter(Boolean) : [],
      camera: s.camera ?? "static",
      aspect: s.aspect ?? "16:9",
      model: "aura-image-1",
    },
  });
  useWorkspaceStore.getState().setMode("magic-canvas");
}

export function createWorkflow(s: AgentSuggestion): void {
  const types = s.nodes ?? ["prompt", "image-generate"];
  const startX = 60;
  const gapX = 300;
  const baseY = 180;

  const nodes: FlowNode[] = types.map((t, i) => {
    const node = buildNode(t, { x: startX + i * gapX, y: baseY + (i % 2) * 30 });
    if (t === "prompt") {
      node.data.params.positive = s.description;
      if (s.aspect) node.data.params.aspect = s.aspect;
    }
    if (t === "text-to-video" || t === "image-to-video") {
      if (s.camera) node.data.params.camera = s.camera;
    }
    if ((t === "image-generate" || t === "text-to-video") && s.aspect) {
      node.data.params.aspect = s.aspect;
    }
    return node;
  });

  const edges: Edge[] = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const sourceDef = NODE_DEFS[nodes[i].data.type];
    const targetDef = NODE_DEFS[nodes[i + 1].data.type];
    const out = sourceDef.outputs[0];
    const inp = targetDef.inputs[0];
    if (!out || !inp) continue;
    edges.push({
      id: uid("e"),
      source: nodes[i].id,
      target: nodes[i + 1].id,
      sourceHandle: out.id,
      targetHandle: inp.id,
      type: "smoothstep",
      style: { stroke: HANDLE_COLORS[out.dataType], strokeWidth: 1.8, opacity: 0.7 },
    });
  }

  useWorkflowStore.getState().setGraph(nodes, edges);
  useWorkspaceStore.getState().setMode("workflow-nodes");
}

export function applySuggestion(s: AgentSuggestion): void {
  if (s.action === "create-workflow") createWorkflow(s);
  else applyToCanvas(s);
}
