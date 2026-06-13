import { create } from "zustand";
import type { Asset, AssetKind, GenerationTask } from "@/types";
import { uid } from "@/lib/utils";
import { useWorkspaceStore } from "./useWorkspaceStore";

interface AssetState {
  assets: Asset[];
  tasks: GenerationTask[];

  addAsset: (partial: Partial<Asset> & { kind: AssetKind }) => Asset;
  removeAsset: (id: string) => void;
  toggleFavorite: (id: string) => void;
  addTask: (task: GenerationTask) => void;
  updateTask: (id: string, patch: Partial<GenerationTask>) => void;
  clearHistory: () => void;
  setAssets: (assets: Asset[]) => void;
  setTasks: (tasks: GenerationTask[]) => void;
}

export const useAssetStore = create<AssetState>((set) => ({
  assets: [],
  tasks: [],

  addAsset: (partial) => {
    const asset: Asset = {
      id: uid("asset"),
      kind: partial.kind,
      name: partial.name ?? `${partial.kind} asset`,
      src: partial.src,
      poster: partial.poster,
      text: partial.text,
      duration: partial.duration,
      favorite: partial.favorite ?? false,
      tags: partial.tags ?? [],
      createdAt: Date.now(),
    };
    set((s) => ({ assets: [asset, ...s.assets] }));
    useWorkspaceStore.getState().markUnsaved();
    return asset;
  },

  removeAsset: (id) => set((s) => ({ assets: s.assets.filter((a) => a.id !== id) })),
  toggleFavorite: (id) =>
    set((s) => ({
      assets: s.assets.map((a) => (a.id === id ? { ...a, favorite: !a.favorite } : a)),
    })),

  addTask: (task) => set((s) => ({ tasks: [task, ...s.tasks].slice(0, 100) })),
  updateTask: (id, patch) =>
    set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
  clearHistory: () => set({ tasks: [] }),
  setAssets: (assets) => set({ assets }),
  setTasks: (tasks) => set({ tasks }),
}));
