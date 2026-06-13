import type { Project, SerializedWorkflowNode, WorkflowEdge } from "@/types";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import { useCanvasStore } from "@/stores/useCanvasStore";
import { useWorkflowStore } from "@/stores/useWorkflowStore";
import { useAgentStore } from "@/stores/useAgentStore";
import { useAssetStore } from "@/stores/useAssetStore";
import { useProjectStore } from "@/stores/useProjectStore";
import { saveProject, loadProject, getActiveProjectId } from "./projectStore";

export function serializeProject(): Project {
  const ws = useWorkspaceStore.getState();
  const canvas = useCanvasStore.getState();
  const wf = useWorkflowStore.getState();
  const agent = useAgentStore.getState();
  const assets = useAssetStore.getState();

  return {
    id: ws.projectId,
    name: ws.projectName,
    mode: ws.mode,
    theme: ws.theme,
    language: ws.language,
    canvasObjects: canvas.objects,
    canvasTransform: canvas.transform,
    nodes: wf.nodes.map((n) => ({
      id: n.id,
      type: "workflowNode",
      position: n.position,
      data: n.data,
    })) as SerializedWorkflowNode[],
    edges: wf.edges as unknown as WorkflowEdge[],
    assets: assets.assets,
    messages: agent.messages,
    tasks: assets.tasks,
    credits: ws.credits,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export async function saveCurrentProject(): Promise<void> {
  const ws = useWorkspaceStore.getState();
  ws.setSaveStatus("saving");
  try {
    await saveProject(serializeProject());
    await useProjectStore.getState().load();
    ws.setSaveStatus("saved");
  } catch {
    ws.setSaveStatus("unsaved");
  }
}

export function applyProject(project: Project): void {
  useWorkspaceStore.setState({
    projectId: project.id,
    projectName: project.name,
    mode: project.mode,
    theme: project.theme ?? useWorkspaceStore.getState().theme,
    language: project.language ?? useWorkspaceStore.getState().language,
    credits: project.credits,
    saveStatus: "saved",
  });
  useCanvasStore.getState().setObjects(project.canvasObjects);
  useCanvasStore.getState().setTransform(project.canvasTransform);
  useWorkflowStore
    .getState()
    .setGraph(project.nodes as never, project.edges as never);
  useAgentStore.getState().setMessages(project.messages);
  useAssetStore.getState().setAssets(project.assets);
  useAssetStore.getState().setTasks(project.tasks);
}

export async function loadLastProject(): Promise<boolean> {
  const id = getActiveProjectId();
  if (!id) return false;
  const project = await loadProject(id);
  if (!project) return false;
  applyProject(project);
  return true;
}
