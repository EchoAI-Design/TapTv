"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import { loadProject } from "@/lib/persistence/projectStore";
import { applyProject } from "@/lib/persistence/sync";
import { uid } from "@/lib/utils";
import { useCanvasStore } from "@/stores/useCanvasStore";
import { useAgentStore } from "@/stores/useAgentStore";
import type { WorkspaceMode } from "@/types";

function ProjectLoader() {
  const params = useSearchParams();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const projectId = params.get("id");
    const mode = params.get("mode") as WorkspaceMode | null;

    async function init() {
      if (projectId) {
        const project = await loadProject(projectId);
        if (project) {
          applyProject(project);
        } else {
          useWorkspaceStore.setState({
            projectId,
            projectName: "Untitled Project",
            saveStatus: "saved",
          });
          useCanvasStore.setState({
            objects: [],
            transform: { x: 0, y: 0, scale: 1 },
            selectedIds: [],
            past: [],
            future: [],
          });
          useAgentStore.getState().reset();
        }
      } else {
        useWorkspaceStore.setState({
          projectId: uid("proj"),
          projectName: "Untitled Project",
          saveStatus: "saved",
        });
        useCanvasStore.setState({
          objects: [],
          transform: { x: 0, y: 0, scale: 1 },
          selectedIds: [],
          past: [],
          future: [],
        });
        useAgentStore.getState().reset();
      }

      if (mode === "magic-canvas" || mode === "workflow-nodes") {
        useWorkspaceStore.getState().setMode(mode);
      }

      setReady(true);
    }

    init();
  }, [params]);

  if (!ready) return null;
  return <AppShell />;
}

export default function StudioPage() {
  return (
    <Suspense fallback={null}>
      <ProjectLoader />
    </Suspense>
  );
}
