"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import { AssetLibrary } from "@/components/assets/AssetLibrary";
import { GenerationHistory } from "@/components/history/GenerationHistory";
import { TemplatesPanel } from "@/components/templates/TemplatesPanel";

export function LeftDrawer() {
  const drawer = useWorkspaceStore((s) => s.drawer);
  const setDrawer = useWorkspaceStore((s) => s.setDrawer);

  return (
    <AnimatePresence>
      {drawer && (
        <motion.div
          initial={{ x: -16, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -16, opacity: 0 }}
          transition={{ type: "spring", stiffness: 360, damping: 32 }}
          className="absolute left-2 top-2 bottom-2 z-30 w-[320px]"
        >
          <div className="relative flex h-full flex-col overflow-hidden rounded-2xl glass-strong shadow-float">
            <button
              onClick={() => setDrawer(null)}
              className="absolute right-3 top-3 z-10 grid h-7 w-7 place-items-center rounded-lg text-white/45 hover:bg-white/8 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            {drawer === "assets" && <AssetLibrary />}
            {drawer === "templates" && <TemplatesPanel />}
            {drawer === "history" && <GenerationHistory />}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
