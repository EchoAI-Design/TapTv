"use client";

import { Download, CheckCircle2 } from "lucide-react";
import { ParamFields, ResultPreview, type NodeBodyProps } from "./NodeParts";
import { useAssetStore } from "@/stores/useAssetStore";

export function OutputNode({ id, data }: NodeBodyProps) {
  const addAsset = useAssetStore((s) => s.addAsset);
  const r = data.result;
  return (
    <>
      <ParamFields id={id} data={data} />
      <ResultPreview data={data} />
      {r?.src && (
        <button
          onClick={() =>
            addAsset({
              kind: r.kind === "video" ? "video" : "image",
              name: data.label,
              src: r.src,
              poster: r.src,
              duration: r.duration,
            })
          }
          className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-white/8 py-1.5 text-[10px] text-white/80 transition-colors hover:bg-white/14"
        >
          <Download className="h-3 w-3" /> Save output to Library
        </button>
      )}
      {data.status === "success" && !r?.src && (
        <div className="mt-1 flex items-center gap-1.5 rounded-lg bg-[var(--status-success)]/12 px-2 py-1.5 text-[10px] text-[var(--status-success)]">
          <CheckCircle2 className="h-3 w-3" /> Ready to export
        </div>
      )}
    </>
  );
}
