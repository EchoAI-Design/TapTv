"use client";

import { AnimatePresence, motion } from "framer-motion";
import { TopBar } from "./TopBar";
import { LeftToolbar } from "./LeftToolbar";
import { BottomToolbar } from "./BottomToolbar";
import { LeftDrawer } from "./LeftDrawer";
import { MagicCanvas } from "@/components/canvas/MagicCanvas";
import { WorkflowCanvas } from "@/components/workflow/WorkflowCanvas";
import { AgentPanel } from "@/components/agent/AgentPanel";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import { useKeyboardShortcuts } from "@/lib/hooks/useKeyboardShortcuts";
import { useProjectSync } from "@/lib/hooks/useProjectSync";

export function AppShell() {
  const mode = useWorkspaceStore((s) => s.mode);
  const agentOpen = useWorkspaceStore((s) => s.agentOpen);

  useKeyboardShortcuts();
  useProjectSync();

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg-base)]">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <LeftToolbar />
        <main className="relative min-w-0 flex-1">
          <LeftDrawer />
          <div className="absolute inset-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, scale: 0.99 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.01 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="h-full w-full"
              >
                {mode === "magic-canvas" ? <MagicCanvas /> : <WorkflowCanvas />}
              </motion.div>
            </AnimatePresence>
          </div>
          <BottomToolbar />
        </main>

        <AnimatePresence initial={false}>
          {agentOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 348, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
              className="shrink-0 overflow-hidden"
            >
              <div className="h-full w-[348px]">
                <AgentPanel />
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
