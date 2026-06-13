"use client";

import { Copy, Trash2, Download } from "lucide-react";
import type { NodeBodyProps } from "./NodeParts";
import { useWorkflowStore } from "@/stores/useWorkflowStore";

/** Compact hover footer shared by media / composer cards. */
export function NodeActionRow({ id, data }: NodeBodyProps) {
  const removeNode = useWorkflowStore((s) => s.removeNode);
  const duplicateNode = useWorkflowStore((s) => s.duplicateNode);
  const hasMedia = data.result?.src;

  return (
    <div className="flex items-center gap-1.5 border-t border-white/8 px-2.5 py-1.5">
      <span className="text-[10px] text-white/30">{data.estimatedCredits ?? 0} cr</span>
      {data.elapsedMs ? (
        <span className="text-[10px] text-white/25">· {(data.elapsedMs / 1000).toFixed(1)}s</span>
      ) : null}
      <div className="ml-auto flex gap-0.5">
        {hasMedia && (
          <a
            href={data.result!.src}
            download
            onClick={(e) => e.stopPropagation()}
            className="grid h-6 w-6 place-items-center rounded-md text-white/45 hover:bg-white/10 hover:text-white"
            title="下载"
          >
            <Download className="h-3 w-3" />
          </a>
        )}
        <button
          onClick={() => duplicateNode(id)}
          title="复制"
          className="grid h-6 w-6 place-items-center rounded-md text-white/45 hover:bg-white/10 hover:text-white"
        >
          <Copy className="h-3 w-3" />
        </button>
        <button
          onClick={() => removeNode(id)}
          title="删除"
          className="grid h-6 w-6 place-items-center rounded-md text-white/45 hover:bg-[var(--status-error)]/20 hover:text-[var(--status-error)]"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
