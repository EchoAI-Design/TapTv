"use client";

import { useState } from "react";
import { Star, Search, Image as ImageIcon, Video, AudioLines, Type, Plus, Trash2 } from "lucide-react";
import { useAssetStore } from "@/stores/useAssetStore";
import { useCanvasStore } from "@/stores/useCanvasStore";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import type { AssetKind } from "@/types";
import { cn, formatRelativeTime } from "@/lib/utils";

const KIND_ICON = { image: ImageIcon, video: Video, audio: AudioLines, text: Type, prompt: Type };

const FILTERS: { id: AssetKind | "all" | "fav"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "fav", label: "Starred" },
  { id: "image", label: "Images" },
  { id: "video", label: "Videos" },
  { id: "audio", label: "Audio" },
];

function placementFromId(id: string) {
  const hash = [...id].reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return {
    x: 180 + (hash % 5) * 28,
    y: 140 + (hash % 4) * 24,
  };
}

export function AssetLibrary() {
  const assets = useAssetStore((s) => s.assets);
  const toggleFavorite = useAssetStore((s) => s.toggleFavorite);
  const removeAsset = useAssetStore((s) => s.removeAsset);
  const addObject = useCanvasStore((s) => s.addObject);
  const setMode = useWorkspaceStore((s) => s.setMode);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");

  const filtered = assets.filter((a) => {
    if (filter === "fav" && !a.favorite) return false;
    if (filter !== "all" && filter !== "fav" && a.kind !== filter) return false;
    if (query && !a.name.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  const sendToCanvas = (id: string) => {
    const a = assets.find((x) => x.id === id);
    if (!a) return;
    setMode("magic-canvas");
    const position = placementFromId(a.id);
    addObject({
      type: a.kind === "video" ? "video" : a.kind === "audio" ? "audio" : "image",
      x: position.x,
      y: position.y,
      title: a.name,
      src: a.src,
      poster: a.poster,
      duration: a.duration,
    });
  };

  return (
    <div className="flex h-full flex-col">
      <PanelHeader title="Asset Library" subtitle={`${assets.length} items`} />
      <div className="px-3 pb-2">
        <div className="flex items-center gap-2 rounded-lg bg-black/30 px-2.5 py-1.5 ring-1 ring-white/8">
          <Search className="h-3.5 w-3.5 text-white/40" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search assets…"
            className="w-full bg-transparent text-xs text-white/85 outline-none placeholder:text-white/30"
          />
        </div>
        <div className="mt-2 flex gap-1 overflow-x-auto no-scrollbar">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "shrink-0 rounded-lg px-2.5 py-1 text-[11px] transition-colors",
                filter === f.id ? "bg-white/12 text-white" : "text-white/50 hover:bg-white/6",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-4">
        {filtered.length === 0 ? (
          <div className="mt-16 text-center text-xs text-white/35">
            No assets yet.
            <br />
            Generate something to fill your library.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {filtered.map((a) => {
              const Icon = KIND_ICON[a.kind];
              return (
                <div key={a.id} className="group relative overflow-hidden rounded-xl glass-soft">
                  <div className="relative aspect-square bg-black/30">
                    {a.src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={a.poster ?? a.src} alt={a.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full place-items-center text-white/30">
                        <Icon className="h-6 w-6" />
                      </div>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/55 opacity-0 transition-opacity group-hover:opacity-100">
                      <button onClick={() => sendToCanvas(a.id)} title="Add to canvas" className="grid h-7 w-7 place-items-center rounded-lg bg-white/15 text-white hover:bg-white/25">
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => removeAsset(a.id)} title="Delete" className="grid h-7 w-7 place-items-center rounded-lg bg-white/15 text-white hover:bg-[var(--status-error)]/40">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      onClick={() => toggleFavorite(a.id)}
                      className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-md bg-black/45 backdrop-blur-sm"
                    >
                      <Star className={cn("h-3 w-3", a.favorite ? "fill-[var(--status-warn)] text-[var(--status-warn)]" : "text-white/60")} />
                    </button>
                  </div>
                  <div className="px-2 py-1.5">
                    <div className="truncate text-[11px] text-white/75">{a.name}</div>
                    <div className="text-[9px] text-white/35">{formatRelativeTime(a.createdAt)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function PanelHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="flex items-center justify-between px-4 py-3">
      <div className="text-sm font-semibold text-white/90">{title}</div>
      {subtitle && <div className="text-[10px] text-white/40">{subtitle}</div>}
    </div>
  );
}
