"use client";

import { useEffect } from "react";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import { useCanvasStore } from "@/stores/useCanvasStore";
import { useWorkflowStore } from "@/stores/useWorkflowStore";
import { saveCurrentProject } from "@/lib/persistence/sync";

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return (
    el.tagName === "INPUT" ||
    el.tagName === "TEXTAREA" ||
    el.tagName === "SELECT" ||
    el.isContentEditable
  );
}

export function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const ws = useWorkspaceStore.getState();

      // Save
      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveCurrentProject();
        return;
      }
      // Undo / redo
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        const isMagic = ws.mode === "magic-canvas";
        if (e.shiftKey) (isMagic ? useCanvasStore : useWorkflowStore).getState().redo();
        else (isMagic ? useCanvasStore : useWorkflowStore).getState().undo();
        return;
      }

      if (isTyping(e.target)) return;

      switch (e.key) {
        case "c":
        case "C":
          ws.toggleAgent();
          useWorkspaceStore.setState({ agentOpen: true });
          window.dispatchEvent(new CustomEvent("auralis:focus-agent"));
          break;
        case "n":
        case "N":
          if (ws.mode === "workflow-nodes") {
            window.dispatchEvent(new CustomEvent("auralis:open-node-menu"));
          } else {
            useCanvasStore.getState().addObject({ type: "prompt", x: 200, y: 160 });
          }
          break;
        case "Delete":
        case "Backspace":
          if (ws.mode === "magic-canvas") {
            const ids = useCanvasStore.getState().selectedIds;
            if (ids.length) useCanvasStore.getState().removeObjects(ids);
          }
          break;
        case "1":
          ws.setMode("magic-canvas");
          break;
        case "2":
          ws.setMode("workflow-nodes");
          break;
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
