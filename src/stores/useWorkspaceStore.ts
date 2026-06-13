import { create } from "zustand";
import type { ExpertiseMode, LanguageMode, ThemeMode, WorkspaceMode } from "@/types";
import { uid } from "@/lib/utils";

export type LeftTool =
  | "select"
  | "move"
  | "add"
  | "assets"
  | "templates"
  | "history"
  | "help"
  | "settings";

export type SaveStatus = "saved" | "saving" | "unsaved";

interface WorkspaceState {
  projectId: string;
  projectName: string;
  mode: WorkspaceMode;
  theme: ThemeMode;
  language: LanguageMode;
  expertise: ExpertiseMode;
  credits: number;
  saveStatus: SaveStatus;
  activeTool: LeftTool;
  /** which side drawer is open in the left toolbar (assets/templates/history/null) */
  drawer: "assets" | "templates" | "history" | null;
  agentOpen: boolean;
  showGrid: boolean;
  showMinimap: boolean;
  zoom: number;

  setMode: (mode: WorkspaceMode) => void;
  setTheme: (theme: ThemeMode) => void;
  setLanguage: (language: LanguageMode) => void;
  setExpertise: (e: ExpertiseMode) => void;
  setProjectName: (name: string) => void;
  setActiveTool: (t: LeftTool) => void;
  setDrawer: (d: WorkspaceState["drawer"]) => void;
  toggleAgent: () => void;
  setSaveStatus: (s: SaveStatus) => void;
  markUnsaved: () => void;
  spendCredits: (n: number) => void;
  toggleGrid: () => void;
  toggleMinimap: () => void;
  setZoom: (z: number) => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  projectId: uid("proj"),
  projectName: "Untitled Project",
  mode: "magic-canvas",
  theme: "dark",
  language: "zh",
  expertise: "simple",
  credits: 1200,
  saveStatus: "saved",
  activeTool: "select",
  drawer: null,
  agentOpen: true,
  showGrid: true,
  showMinimap: true,
  zoom: 1,

  setMode: (mode) => set({ mode }),
  setTheme: (theme) => set({ theme }),
  setLanguage: (language) => set({ language }),
  setExpertise: (expertise) => set({ expertise }),
  setProjectName: (projectName) => set({ projectName, saveStatus: "unsaved" }),
  setActiveTool: (activeTool) => set({ activeTool }),
  setDrawer: (drawer) => set((s) => ({ drawer: s.drawer === drawer ? null : drawer })),
  toggleAgent: () => set((s) => ({ agentOpen: !s.agentOpen })),
  setSaveStatus: (saveStatus) => set({ saveStatus }),
  markUnsaved: () => set({ saveStatus: "unsaved" }),
  spendCredits: (n) => set((s) => ({ credits: Math.max(0, s.credits - n) })),
  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
  toggleMinimap: () => set((s) => ({ showMinimap: !s.showMinimap })),
  setZoom: (zoom) => set({ zoom }),
}));
