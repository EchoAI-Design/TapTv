import { create } from "zustand";
import type { Project } from "@/types";
import {
  listProjects,
  saveProject,
  deleteProject as delProject,
  loadProject,
} from "@/lib/persistence/projectStore";
import { uid } from "@/lib/utils";

interface ProjectMeta {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}

interface ProjectListState {
  projects: ProjectMeta[];
  loaded: boolean;
  load: () => Promise<void>;
  createProject: (name?: string) => Promise<string>;
  renameProject: (id: string, name: string) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
}

export const useProjectStore = create<ProjectListState>((set) => ({
  projects: [],
  loaded: false,

  load: async () => {
    const all = await listProjects();
    set({
      projects: all.map((p) => ({
        id: p.id,
        name: p.name,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      })),
      loaded: true,
    });
  },

  createProject: async (name) => {
    const now = Date.now();
    const project: Project = {
      id: uid("proj"),
      name: name || "Untitled Project",
      mode: "magic-canvas",
      canvasObjects: [],
      canvasTransform: { x: 0, y: 0, scale: 1 },
      nodes: [],
      edges: [],
      assets: [],
      messages: [],
      tasks: [],
      credits: 1200,
      createdAt: now,
      updatedAt: now,
    };
    await saveProject(project);
    set((s) => ({
      projects: [
        { id: project.id, name: project.name, createdAt: now, updatedAt: now },
        ...s.projects,
      ],
    }));
    return project.id;
  },

  renameProject: async (id, name) => {
    const project = await loadProject(id);
    if (!project) return;
    project.name = name;
    await saveProject(project);
    set((s) => ({
      projects: s.projects.map((p) => (p.id === id ? { ...p, name } : p)),
    }));
  },

  deleteProject: async (id) => {
    await delProject(id);
    set((s) => ({ projects: s.projects.filter((p) => p.id !== id) }));
  },
}));
