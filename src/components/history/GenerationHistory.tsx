"use client";

import { Trash2, Image as ImageIcon, Video, AudioLines, Type } from "lucide-react";
import { useAssetStore } from "@/stores/useAssetStore";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PanelHeader } from "@/components/assets/AssetLibrary";
import { formatRelativeTime, formatDuration } from "@/lib/utils";

const KIND_ICON = { image: ImageIcon, video: Video, audio: AudioLines, text: Type, prompt: Type };

export function GenerationHistory() {
  const tasks = useAssetStore((s) => s.tasks);
  const clear = useAssetStore((s) => s.clearHistory);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 py-3">
        <PanelHeader title="Generation History" subtitle={`${tasks.length}`} />
        {tasks.length > 0 && (
          <button onClick={clear} title="Clear history" className="grid h-7 w-7 place-items-center rounded-lg text-white/45 hover:bg-white/8 hover:text-white">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="flex-1 space-y-1.5 overflow-y-auto px-3 pb-4">
        {tasks.length === 0 ? (
          <div className="mt-16 text-center text-xs text-white/35">
            No runs yet.
            <br />
            Run a node or workflow to see history.
          </div>
        ) : (
          tasks.map((t) => {
            const Icon = KIND_ICON[t.kind];
            return (
              <div key={t.id} className="flex items-center gap-2.5 rounded-xl glass-soft p-2">
                <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-black/30">
                  {t.result?.src && t.kind !== "text" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={t.result.poster ?? t.result.src} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Icon className="h-4 w-4 text-white/40" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-xs text-white/85">{t.label}</span>
                    <StatusBadge status={t.status} showLabel={false} className="ml-auto" />
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-white/40">
                    <span>{t.model}</span>
                    <span>· {t.credits} cr</span>
                    {t.elapsedMs && <span>· {formatDuration(t.elapsedMs)}</span>}
                    <span className="ml-auto">{formatRelativeTime(t.createdAt)}</span>
                  </div>
                  {t.status === "running" && (
                    <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-[var(--status-run)] transition-all" style={{ width: `${t.progress}%` }} />
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
