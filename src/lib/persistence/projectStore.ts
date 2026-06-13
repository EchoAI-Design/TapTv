import { get, set, del, keys } from "idb-keyval";
import type { Project } from "@/types";

const PREFIX = "auralis:project:";
const ACTIVE_KEY = "auralis:active-project";

export async function saveProject(project: Project): Promise<void> {
  if (typeof window === "undefined") return;
  await set(PREFIX + project.id, { ...project, updatedAt: Date.now() });
  localStorage.setItem(ACTIVE_KEY, project.id);
}

export async function loadProject(id: string): Promise<Project | undefined> {
  if (typeof window === "undefined") return undefined;
  return (await get<Project>(PREFIX + id)) ?? undefined;
}

export async function deleteProject(id: string): Promise<void> {
  if (typeof window === "undefined") return;
  await del(PREFIX + id);
}

export async function listProjects(): Promise<Project[]> {
  if (typeof window === "undefined") return [];
  const allKeys = (await keys()) as string[];
  const projectKeys = allKeys.filter(
    (k) => typeof k === "string" && k.startsWith(PREFIX),
  );
  const items = await Promise.all(projectKeys.map((k) => get<Project>(k)));
  return items
    .filter((p): p is Project => Boolean(p))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getActiveProjectId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACTIVE_KEY);
}
