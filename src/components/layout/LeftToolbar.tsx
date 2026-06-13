"use client";

import { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  MousePointer2,
  Hand,
  Plus,
  Images,
  LayoutTemplate,
  History,
  HelpCircle,
  Settings,
  Type,
  Sparkles,
  Image as ImageIcon,
  Video,
  AudioLines,
  FileImage,
  Sun,
  Moon,
  Gauge,
} from "lucide-react";
import { FloatingButton } from "@/components/ui/FloatingButton";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { useWorkspaceStore, type LeftTool } from "@/stores/useWorkspaceStore";
import { useCanvasStore } from "@/stores/useCanvasStore";
import type { CanvasCardType } from "@/types";
import { cn } from "@/lib/utils";

const TOOLS: { id: LeftTool; icon: typeof MousePointer2; label: string }[] = [
  { id: "select", icon: MousePointer2, label: "Select (V)" },
  { id: "move", icon: Hand, label: "Pan (Space)" },
  { id: "assets", icon: Images, label: "Assets" },
  { id: "templates", icon: LayoutTemplate, label: "Templates" },
  { id: "history", icon: History, label: "History" },
];

const CARD_TYPES: { type: CanvasCardType; icon: typeof Type; label: string }[] = [
  { type: "text", icon: Type, label: "Text" },
  { type: "prompt", icon: Sparkles, label: "Prompt" },
  { type: "image", icon: ImageIcon, label: "Image" },
  { type: "video", icon: Video, label: "Video" },
  { type: "audio", icon: AudioLines, label: "Audio" },
  { type: "reference", icon: FileImage, label: "Reference" },
];

function nodeMenuAnchor(target: HTMLElement) {
  const rect = target.getBoundingClientRect();
  return {
    clientX: rect.left + rect.width / 2,
    clientY: rect.top + rect.height / 2,
    placement: "above",
  };
}

export function LeftToolbar() {
  const activeTool = useWorkspaceStore((s) => s.activeTool);
  const setActiveTool = useWorkspaceStore((s) => s.setActiveTool);
  const drawer = useWorkspaceStore((s) => s.drawer);
  const setDrawer = useWorkspaceStore((s) => s.setDrawer);
  const mode = useWorkspaceStore((s) => s.mode);
  const addObject = useCanvasStore((s) => s.addObject);

  const [popover, setPopover] = useState<"add" | "settings" | "help" | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setPopover(null);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const onTool = (id: LeftTool, target?: HTMLElement) => {
    if (id === "add") {
      if (mode === "workflow-nodes") {
        window.dispatchEvent(new CustomEvent("auralis:open-node-menu", target ? { detail: nodeMenuAnchor(target) } : undefined));
        return;
      }
      setPopover((p) => (p === "add" ? null : "add"));
      return;
    }
    if (id === "assets" || id === "templates" || id === "history") {
      setDrawer(id);
      return;
    }
    setActiveTool(id);
  };

  return (
    <div ref={ref} className="relative z-30 m-2 flex flex-col items-center gap-1 self-center rounded-2xl glass-strong px-1.5 py-2 shadow-float">
      <motion.button
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        onClick={(event) => onTool("add", event.currentTarget)}
        title="Add"
        className={cn(
          "mb-1 grid h-9 w-9 place-items-center rounded-xl transition-colors",
          popover === "add"
            ? "btn-accent"
            : "bg-white/90 text-black hover:bg-white",
        )}
      >
        <Plus className="h-[18px] w-[18px]" strokeWidth={2.5} />
      </motion.button>

      {TOOLS.map((t) => {
        const isActive =
          t.id === activeTool ||
          (["assets", "templates", "history"].includes(t.id) && drawer === t.id);
        return (
          <FloatingButton
            key={t.id}
            label={t.label}
            variant={isActive ? "active" : "ghost"}
            onClick={() => onTool(t.id)}
          >
            <t.icon className="h-[18px] w-[18px]" />
          </FloatingButton>
        );
      })}

      <div className="my-1 h-px w-6 bg-white/10" />

      <FloatingButton label="Help & shortcuts" variant={popover === "help" ? "active" : "ghost"} onClick={() => setPopover((p) => (p === "help" ? null : "help"))}>
        <HelpCircle className="h-[18px] w-[18px]" />
      </FloatingButton>
      <FloatingButton label="Settings" variant={popover === "settings" ? "active" : "ghost"} onClick={() => setPopover((p) => (p === "settings" ? null : "settings"))}>
        <Settings className="h-[18px] w-[18px]" />
      </FloatingButton>

      <AnimatePresence>
        {popover === "add" && (
          <Popover>
            <div className="mb-1 px-2 text-[10px] uppercase tracking-wider text-white/40">Add card</div>
            {CARD_TYPES.map((c) => (
              <button
                key={c.type}
                onClick={() => {
                  const count = useCanvasStore.getState().objects.length;
                  addObject({
                    type: c.type,
                    x: 160 + (count % 5) * 32,
                    y: 120 + (count % 4) * 28,
                  });
                  setPopover(null);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-white/80 transition-colors hover:bg-white/8"
              >
                <c.icon className="h-4 w-4 text-[var(--violet)]" />
                {c.label}
              </button>
            ))}
          </Popover>
        )}
        {popover === "settings" && <SettingsPopover />}
        {popover === "help" && <HelpPopover />}
      </AnimatePresence>
    </div>
  );
}

function Popover({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -8, scale: 0.98 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: -8, scale: 0.98 }}
      transition={{ duration: 0.15 }}
      className="absolute left-[60px] top-2 z-50"
    >
      <GlassPanel variant="strong" className="w-52 p-1.5 shadow-float">
        {children}
      </GlassPanel>
    </motion.div>
  );
}

function SettingsPopover() {
  const theme = useWorkspaceStore((s) => s.theme);
  const setTheme = useWorkspaceStore((s) => s.setTheme);
  const expertise = useWorkspaceStore((s) => s.expertise);
  const setExpertise = useWorkspaceStore((s) => s.setExpertise);
  return (
    <Popover>
      <div className="space-y-3 p-1.5">
        <div>
          <div className="mb-1.5 text-[10px] uppercase tracking-wider text-white/40">Theme</div>
          <div className="flex gap-1 rounded-lg bg-white/5 p-1">
            {(["dark", "light"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs capitalize transition-colors",
                  theme === t ? "bg-white/12 text-white" : "text-white/50",
                )}
              >
                {t === "dark" ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                {t}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1.5 flex items-center gap-1 text-[10px] uppercase tracking-wider text-white/40">
            <Gauge className="h-3 w-3" /> Complexity
          </div>
          <div className="flex gap-1 rounded-lg bg-white/5 p-1">
            {(["simple", "expert"] as const).map((e) => (
              <button
                key={e}
                onClick={() => setExpertise(e)}
                className={cn(
                  "flex-1 rounded-md py-1.5 text-xs capitalize transition-colors",
                  expertise === e ? "bg-white/12 text-white" : "text-white/50",
                )}
              >
                {e}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Popover>
  );
}

const SHORTCUTS = [
  ["C", "Open AI chat"],
  ["N", "Add node"],
  ["Space", "Pan canvas"],
  ["Del", "Delete selection"],
  ["⌘/Ctrl + Z", "Undo"],
  ["⌘/Ctrl + S", "Save"],
  ["1", "Magic Canvas"],
  ["2", "Workflow Nodes"],
];

function HelpPopover() {
  return (
    <Popover>
      <div className="mb-1 px-2 text-[10px] uppercase tracking-wider text-white/40">Shortcuts</div>
      <div className="space-y-0.5">
        {SHORTCUTS.map(([k, d]) => (
          <div key={k} className="flex items-center justify-between rounded-md px-2 py-1.5 text-xs">
            <span className="text-white/60">{d}</span>
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white/70">{k}</kbd>
          </div>
        ))}
      </div>
    </Popover>
  );
}
