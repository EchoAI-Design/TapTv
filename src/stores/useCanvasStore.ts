import { create } from "zustand";
import type { CanvasCardType, CanvasObject, CanvasTransform, PromptData } from "@/types";
import { uid } from "@/lib/utils";
import { useWorkspaceStore } from "./useWorkspaceStore";

const DEFAULT_PROMPT: PromptData = {
  positive: "",
  negative: "",
  styleTags: [],
  camera: "static",
  aspect: "16:9",
  model: "aura-image-1",
};

const DEFAULT_SIZE: Record<CanvasCardType, { w: number; h: number }> = {
  text: { w: 260, h: 150 },
  prompt: { w: 320, h: 280 },
  image: { w: 280, h: 280 },
  video: { w: 320, h: 200 },
  audio: { w: 300, h: 120 },
  reference: { w: 300, h: 240 },
  generated: { w: 280, h: 280 },
  moodboard: { w: 340, h: 260 },
};

interface CanvasState {
  objects: CanvasObject[];
  transform: CanvasTransform;
  selectedIds: string[];
  past: CanvasObject[][];
  future: CanvasObject[][];

  setTransform: (t: Partial<CanvasTransform>) => void;
  addObject: (partial: Partial<CanvasObject> & { type: CanvasCardType }) => CanvasObject;
  updateObject: (id: string, patch: Partial<CanvasObject>) => void;
  removeObjects: (ids: string[]) => void;
  duplicateObjects: (ids: string[]) => void;
  bringToFront: (id: string) => void;
  select: (ids: string[]) => void;
  toggleSelect: (id: string) => void;
  clearSelection: () => void;
  setObjects: (objects: CanvasObject[]) => void;
  commit: () => void;
  undo: () => void;
  redo: () => void;
}

function touch() {
  useWorkspaceStore.getState().markUnsaved();
}

export const useCanvasStore = create<CanvasState>((set, get) => ({
  objects: [],
  transform: { x: 0, y: 0, scale: 1 },
  selectedIds: [],
  past: [],
  future: [],

  setTransform: (t) => set((s) => ({ transform: { ...s.transform, ...t } })),

  addObject: (partial) => {
    get().commit();
    const size = DEFAULT_SIZE[partial.type];
    const maxZ = get().objects.reduce((m, o) => Math.max(m, o.z), 0);
    const obj: CanvasObject = {
      id: uid("obj"),
      type: partial.type,
      x: partial.x ?? 120,
      y: partial.y ?? 120,
      width: partial.width ?? size.w,
      height: partial.height ?? size.h,
      z: maxZ + 1,
      title: partial.title,
      text: partial.text,
      src: partial.src,
      poster: partial.poster,
      duration: partial.duration,
      prompt: partial.type === "prompt" ? { ...DEFAULT_PROMPT, ...partial.prompt } : partial.prompt,
      items: partial.items,
      status: partial.status,
      progress: partial.progress,
      createdAt: Date.now(),
    };
    set((s) => ({ objects: [...s.objects, obj], selectedIds: [obj.id] }));
    touch();
    return obj;
  },

  updateObject: (id, patch) => {
    set((s) => ({
      objects: s.objects.map((o) => (o.id === id ? { ...o, ...patch } : o)),
    }));
    touch();
  },

  removeObjects: (ids) => {
    if (ids.length === 0) return;
    get().commit();
    set((s) => ({
      objects: s.objects.filter((o) => !ids.includes(o.id)),
      selectedIds: s.selectedIds.filter((x) => !ids.includes(x)),
    }));
    touch();
  },

  duplicateObjects: (ids) => {
    get().commit();
    const clones = get()
      .objects.filter((o) => ids.includes(o.id))
      .map((o) => ({ ...o, id: uid("obj"), x: o.x + 28, y: o.y + 28, z: o.z + 1, createdAt: Date.now() }));
    set((s) => ({ objects: [...s.objects, ...clones], selectedIds: clones.map((c) => c.id) }));
    touch();
  },

  bringToFront: (id) => {
    const maxZ = get().objects.reduce((m, o) => Math.max(m, o.z), 0);
    get().updateObject(id, { z: maxZ + 1 });
  },

  select: (ids) => set({ selectedIds: ids }),
  toggleSelect: (id) =>
    set((s) => ({
      selectedIds: s.selectedIds.includes(id)
        ? s.selectedIds.filter((x) => x !== id)
        : [...s.selectedIds, id],
    })),
  clearSelection: () => set({ selectedIds: [] }),

  setObjects: (objects) => set({ objects, selectedIds: [], past: [], future: [] }),

  commit: () => set((s) => ({ past: [...s.past.slice(-49), s.objects], future: [] })),

  undo: () =>
    set((s) => {
      if (s.past.length === 0) return s;
      const previous = s.past[s.past.length - 1];
      touch();
      return {
        objects: previous,
        past: s.past.slice(0, -1),
        future: [s.objects, ...s.future].slice(0, 50),
        selectedIds: [],
      };
    }),

  redo: () =>
    set((s) => {
      if (s.future.length === 0) return s;
      const next = s.future[0];
      touch();
      return {
        objects: next,
        past: [...s.past, s.objects].slice(-50),
        future: s.future.slice(1),
        selectedIds: [],
      };
    }),
}));
