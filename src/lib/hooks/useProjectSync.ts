"use client";

import { useEffect, useRef } from "react";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import { saveCurrentProject } from "@/lib/persistence/sync";

/** Autosaves shortly after any change. Project loading is handled by the studio page. */
export function useProjectSync() {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const unsub = useWorkspaceStore.subscribe((state, prev) => {
      if (state.saveStatus === "unsaved" && prev.saveStatus !== "unsaved") {
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => saveCurrentProject(), 1500);
      }
    });

    return () => {
      unsub();
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
}
